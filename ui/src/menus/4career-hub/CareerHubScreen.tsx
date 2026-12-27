import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "../../i18n/useTranslation";
import type { TeamOption } from "../2team-picker/TeamPickerScreen";
import { HomeTab, type PlayerRow } from "./home/HomeTab";
import { SquadTab } from "./squad/SquadTab";
import { TransfersTab } from "./transfers/TransfersTab";
import { ProfileTab } from "./profile/ProfileTab";
import { NotificationTab } from "./notification/NotificationTab";
import { ScoutingTab } from "./scouting/ScoutingTab";
import { AcademyTab } from "./academy/AcademyTab";
import { OfficeTab } from "./office/OfficeTab";
import {
  generateLeagueFixtures,
  getSeasonStartYear,
  rebuildLeagueStandingsFromResults,
  recordFixtureResult,
  resetCareerMatchData,
  simulateOtherMatchesForDate,
} from "./office/fixtures/fixturesData";
import { MatchMenuScreen } from "../match_menu/MatchMenuScreen";
import type { CustomManagerProfile } from "../3custom-manager/CustomManagerScreen";
import {
  CUP_DRAW_UPDATED_EVENT,
  getCupDrawCalendarEvents,
  getStoredCupDraw,
  isCupDrawCompleted,
  settleCupMatchesBeforeDate,
  type CupDrawTeamRosterEntry,
  type CupScheduleSelection,
} from "./office/cup_draw/cupDrawLogic";
import type { EnglandCupId } from "../../competitionLogic/england/rulesLogic";
import {
  calculateSeasonMovements,
  simulateDivisionFinalTable,
  type ClubMovementMetadata,
  type FinalLeagueStanding,
} from "../../competitionLogic/england/promotionRelegationLogic";
import {
  PROMOTION_RELEGATION_RULES,
  type EnglandLeagueId,
} from "../../competitionLogic/england/promotionRelegationRules";

interface CareerHubScreenProps {
  team: TeamOption;
  startDate: string;
  saveId: string;
  manager?: CustomManagerProfile;
  onOpenPreferences?: () => void;
  onExitToMenu: () => void;
}

type HubTab =
  | "home"
  | "notification"
  | "squad"
  | "scouting"
  | "academy"
  | "transfers"
  | "office"
  | "profile";

function formatBudget(amount: number): string {
  if (amount >= 1_000_000) {
    return `€${(amount / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  return `€${amount.toLocaleString()}`;
}

export function CareerHubScreen({
  team,
  startDate,
  saveId,
  manager,
  onOpenPreferences,
  onExitToMenu,
}: CareerHubScreenProps) {
  const t = useTranslation("career-hub");
  const [careerTeam, setCareerTeam] = useState(team);
  const [activeTab, setActiveTab] = useState<HubTab>("home");
  const [currentDate, setCurrentDate] = useState(startDate || "2026-07-01");
  const [careerTeams, setCareerTeams] = useState<TeamOption[]>([]);
  const [leagueTeams, setLeagueTeams] = useState<string[]>([]);
  const [cupTeamRoster, setCupTeamRoster] = useState<
    CupDrawTeamRosterEntry[]
  >([]);
  const [drawRevision, setDrawRevision] = useState(0);
  const [seasonTransitionError, setSeasonTransitionError] = useState<string | null>(null);
  const [seasonTransitionRetry, setSeasonTransitionRetry] = useState(0);
  const [seasonTransitioning, setSeasonTransitioning] = useState(false);
  const attemptedSeasonTransition = useRef<number | null>(null);
  const [cupDrawTarget, setCupDrawTarget] = useState<{
    competitionId: EnglandCupId;
    roundNumber: number;
  } | null>(null);
  const [cupScheduleTarget, setCupScheduleTarget] =
    useState<CupScheduleSelection | null>(null);
  useEffect(() => {
    let active = true;
    const api = window.matchdayApi;
    if (!api?.getCareerTeams) {
      console.error("Could not load career clubs: the database bridge is unavailable.");
      return;
    }

    api
      .getCareerTeams(saveId)
      .then((rows) => {
        if (!active) return;
        const selectedTeam = rows.find((row) => row.id === team.id);
        if (!selectedTeam) {
          throw new Error(`Club ${team.club_name} is missing from career ${saveId}.`);
        }
        setCareerTeams(rows);
        setCareerTeam(selectedTeam);
        setCupTeamRoster(
          rows
            .filter(
              (row) =>
                row.country === "England" &&
                Boolean(row.league) &&
                Boolean(row.club_name)
            )
            .map(({ country, league, club_name, ovr, based_city, region, target_tier7_pool, region_override }) => ({
              country,
              league,
              club_name,
              ovr,
              based_city,
              region,
              targetTier7Pool: target_tier7_pool,
              regionOverride: region_override,
            }))
        );
        const clubs = rows
          .filter(
            (row) =>
              row.country === selectedTeam.country &&
              row.league === selectedTeam.league &&
              Boolean(row.club_name)
          )
          .map((row) => row.club_name);
        if (clubs.length < 2) {
          throw new Error(`No league teams found for ${selectedTeam.league}.`);
        }
        setLeagueTeams(clubs);
      })
      .catch((error: unknown) => {
        if (active) {
          console.error("Could not load career league clubs.", error);
        }
      });

    return () => {
      active = false;
    };
  }, [saveId, team.id, team.club_name]);

  const currentLeagueTeams =
    leagueTeams.length > 0 ? leagueTeams : undefined;
  const seasonFixtures = useMemo(
    () =>
      generateLeagueFixtures(
        careerTeam.club_name,
        careerTeam.league,
        careerTeam.cup_competitions,
        careerTeam.stadium_name,
        currentLeagueTeams,
        getSeasonStartYear(currentDate)
      ),
    [
      careerTeam.club_name,
      careerTeam.league,
      careerTeam.cup_competitions,
      careerTeam.stadium_name,
      currentLeagueTeams,
      currentDate,
      drawRevision,
    ]
  );

  useEffect(() => {
    if (leagueTeams.length < 2) return;
    rebuildLeagueStandingsFromResults(
      seasonFixtures,
      careerTeam.club_name,
      currentDate,
      leagueTeams
    );
  }, [leagueTeams]);

  const cupDrawEvents = useMemo(
    () =>
      getCupDrawCalendarEvents(
        careerTeam.cup_competitions ?? "FA Cup, Carabao Cup",
        getSeasonStartYear(currentDate)
      ),
      [careerTeam.cup_competitions, currentDate]
  );

  const todayFixture = seasonFixtures.find((f) => f.date === currentDate);
  const isMatchday = Boolean(todayFixture);
  const todayCupDraw = useMemo(
    () =>
      cupDrawEvents.find(
        (event) =>
          event.date <= currentDate && !isCupDrawCompleted(event)
      ) ?? null,
    [cupDrawEvents, currentDate, drawRevision]
  );
  const isActiveCupDrawPage =
    Boolean(todayCupDraw) &&
    activeTab === "office" &&
    cupDrawTarget?.competitionId === todayCupDraw?.competitionId &&
    cupDrawTarget?.roundNumber === todayCupDraw?.roundNumber;
  const isCompletedCupDrawPage =
    cupDrawTarget !== null &&
    activeTab === "office" &&
    !todayCupDraw &&
    getStoredCupDraw(
      cupDrawTarget.competitionId,
      cupDrawTarget.roundNumber
    ).length > 0;
  const [inMatch, setInMatch] = useState(false);

  const handleContinue = () => {
    if (isCompletedCupDrawPage) {
      setCupDrawTarget(null);
      setCupScheduleTarget(null);
      setActiveTab("home");
    }
    const [y, m, d] = currentDate.split("-").map(Number);
    const next = new Date(y, (m || 1) - 1, (d || 1) + 1);
    const yyyy = next.getFullYear();
    const mm = String(next.getMonth() + 1).padStart(2, "0");
    const dd = String(next.getDate()).padStart(2, "0");
    setCurrentDate(`${yyyy}-${mm}-${dd}`);
  };
  const handleCupDraw = () => {
    if (!todayCupDraw) return;
    setCupScheduleTarget(null);
    setCupDrawTarget({
      competitionId: todayCupDraw.competitionId,
      roundNumber: todayCupDraw.roundNumber,
    });
    setActiveTab("office");
  };
  const handleOpenCupSchedule = (selection: CupScheduleSelection) => {
    setCupDrawTarget(null);
    setCupScheduleTarget(selection);
    setActiveTab("office");
  };
  const handleCloseCupDraw = () => setCupDrawTarget(null);
  const [players, setPlayers] = useState<PlayerRow[]>([]);

  useEffect(() => {
    const refreshDrawStatus = () =>
      setDrawRevision((revision) => revision + 1);
    window.addEventListener(CUP_DRAW_UPDATED_EVENT, refreshDrawStatus);
    return () =>
      window.removeEventListener(CUP_DRAW_UPDATED_EVENT, refreshDrawStatus);
  }, []);

  useEffect(() => {
    settleCupMatchesBeforeDate(currentDate, getSeasonStartYear(currentDate));
  }, [currentDate, drawRevision]);

  useEffect(() => {
    const seasonYear = getSeasonStartYear(currentDate);
    if (
      currentDate < `${seasonYear + 1}-06-01` ||
      careerTeams.length === 0 ||
      attemptedSeasonTransition.current === seasonYear
    ) {
      return;
    }

    attemptedSeasonTransition.current = seasonYear;
    let active = true;
    const applyTransition = async () => {
      setSeasonTransitioning(true);
      setSeasonTransitionError(null);
      try {
        const rules = Object.values(PROMOTION_RELEGATION_RULES);
        const finalTables = {} as Record<EnglandLeagueId, ReturnType<typeof simulateDivisionFinalTable>>;
        const ratingsByTeamId = new Map<string, number>();
        const metadataByTeamId = new Map<string, ClubMovementMetadata>();
        const standingsPayload: {
          league: EnglandLeagueId;
          rows: FinalLeagueStanding[];
        }[] = [];

        for (const rule of rules) {
          const divisionTeams = careerTeams.filter(
            (club) =>
              club.country === "England" &&
              club.league === rule.name &&
              Boolean(club.club_name)
          );
          if (divisionTeams.length !== rule.teamCount) {
            throw new Error(
              `${rule.name} has ${divisionTeams.length} clubs; expected ${rule.teamCount}. Season transition was not applied.`
            );
          }
          for (const club of divisionTeams) {
            ratingsByTeamId.set(club.id, club.ovr);
            metadataByTeamId.set(club.id, {
              region: club.region,
              regionOverride: club.region_override,
              targetTier7Pool: club.target_tier7_pool,
              basedCity: club.based_city,
            });
          }

          const simulatedTable = simulateDivisionFinalTable(
            divisionTeams.map((club) => ({
              teamId: club.id,
              club: club.club_name,
              rating: club.ovr,
            })),
            `${saveId}-${seasonYear}-${rule.id}`
          );
          finalTables[rule.id] = simulatedTable;
          standingsPayload.push({ league: rule.id, rows: simulatedTable });
        }

        const movementResult = calculateSeasonMovements(
          finalTables,
          metadataByTeamId,
          ratingsByTeamId,
          `${saveId}-${seasonYear}`
        );
        const api = window.matchdayApi;
        if (!api?.applySeasonTransition || !api.getCareerTeams) {
          throw new Error("Career season transition API is unavailable.");
        }
        const result = await api.applySeasonTransition({
          saveId,
          seasonYear,
          seed: `${saveId}-${seasonYear}`,
          standings: standingsPayload,
          playoffTies: movementResult.playoffTies,
          movements: movementResult.movements,
        });
        const updatedTeams = await api.getCareerTeams(saveId);
        const selectedTeam = updatedTeams.find((club) => club.id === careerTeam.id);
        if (!selectedTeam) {
          throw new Error(`Club ${careerTeam.club_name} is missing after season transition.`);
        }
        if (!active) return;
        resetCareerMatchData();
        setCareerTeams(updatedTeams);
        setCareerTeam(selectedTeam);
        setCupTeamRoster(
          updatedTeams
            .filter(
              (club) =>
                club.country === "England" &&
                Boolean(club.league) &&
                Boolean(club.club_name)
            )
            .map(({
              country,
              league,
              club_name,
              ovr,
              based_city,
              region,
              target_tier7_pool,
              region_override,
            }) => ({
              country,
              league,
              club_name,
              ovr,
              based_city,
              region,
              targetTier7Pool: target_tier7_pool,
              regionOverride: region_override,
            }))
        );
        setLeagueTeams(
          updatedTeams
            .filter(
              (club) =>
                club.country === selectedTeam.country &&
                club.league === selectedTeam.league
            )
            .map((club) => club.club_name)
        );
        setCurrentDate(`${seasonYear + 1}-07-01`);
        attemptedSeasonTransition.current = null;
        setDrawRevision((revision) => revision + 1);
        if (result.alreadyApplied) {
          console.info(`Season ${seasonYear} was already transitioned; career roster reloaded.`);
        }
      } catch (error) {
        if (active) {
          setSeasonTransitionError(
            error instanceof Error
              ? error.message
              : "Season transition failed."
          );
        }
      } finally {
        if (active) setSeasonTransitioning(false);
      }
    };
    void applyTransition();
    return () => {
      active = false;
    };
  }, [
    careerTeam,
    careerTeams,
    currentDate,
    saveId,
    seasonTransitionRetry,
  ]);

  useEffect(() => {
    return () => {
      resetCareerMatchData();
    };
  }, []);

  useEffect(() => {
    let active = true;
    window.matchdayApi
      ?.getPlayersByClub(careerTeam.id)
      .then((rows) => {
        if (active) setPlayers(rows as PlayerRow[]);
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, [careerTeam.id]);

  const dict = t as unknown as Record<string, string>;
  const navItems: { key: HubTab; label: string; path: string }[] = [
    { key: "home", label: t.home, path: "M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9.5z" },
    { key: "notification", label: dict.notifications ?? "Notifications", path: "M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1" },
    { key: "squad", label: t.squad, path: "M16 11a4 4 0 10-8 0 4 4 0 008 0zm-11 9a7 7 0 0114 0H5z" },
    { key: "scouting", label: dict.scouting ?? "Scouting", path: "M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" },
    { key: "academy", label: dict.academy ?? "Academy", path: "M12 14l9-5-9-5-9 5 9 5zm0 0v6m-4-3l4 3 4-3" },
    { key: "transfers", label: t.transfers, path: "M7 7h11l-3-3m3 3l-3 3M17 17H6l3 3m-3-3l3-3" },
    { key: "office", label: dict.office ?? "Office", path: "M3 21h18M5 21V7l7-4 7 4v14M9 21v-4h6v4" },
    { key: "profile", label: t.profile, path: "M12 12a4 4 0 100-8 4 4 0 000 8zm-7 8a7 7 0 0114 0H5z" },
  ];

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-canvas text-ink lg:flex-row">
      <aside className="flex w-full shrink-0 flex-col justify-between border-b border-hairline bg-surface p-4 lg:w-60 lg:border-r lg:border-b-0">
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-menu border border-hairline bg-elevated text-xs font-extrabold text-accent-bright">
              {careerTeam.shortname}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold text-ink">
                {careerTeam.club_name}
              </h1>
              <span className="block truncate text-[11px] text-ink-muted">
                {careerTeam.league}
              </span>
            </div>
          </div>

          <nav className="flex flex-wrap gap-1.5 lg:flex-col">
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-menu border px-3.5 py-2 text-left text-xs font-semibold transition ${active
                    ? "border-accent bg-accent text-[#07120d]"
                    : "border-transparent text-ink-muted hover:border-hairline hover:bg-elevated hover:text-ink"
                    }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  >
                    <path d={item.path} />
                  </svg>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-4 flex flex-col gap-1.5 lg:mt-0">
          <button
            type="button"
            onClick={onOpenPreferences}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-accent"
          >
            {t.settings}
          </button>
          <button
            type="button"
            onClick={onExitToMenu}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-4 py-2.5 text-sm font-semibold text-ink-muted transition hover:border-accent hover:text-ink"
          >
            {t.mainMenu}
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-surface/60 px-6 py-3.5">
          <div className="flex flex-wrap items-center gap-5 text-xs">
            <div>
              <span className="font-bold text-accent-bright">{t.seasonWeek}</span>
            </div>
            <div>
              <span className="text-ink-muted">{t.currentDate}: </span>
              <span className="tabular font-bold text-ink">{currentDate}</span>
            </div>
            <div>
              <span className="text-ink-muted">{t.nextFixtureLabel} </span>
              <span className="tabular font-bold text-ink">{t.nextFixtureValue}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={isActiveCupDrawPage || seasonTransitioning}
            onClick={
              todayCupDraw
                ? handleCupDraw
                : isCompletedCupDrawPage
                  ? handleContinue
                  : isMatchday
                    ? () => setInMatch(true)
                    : handleContinue
            }
            className={`cursor-pointer rounded-menu border px-7 py-2.5 text-sm font-extrabold uppercase tracking-wide text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
              todayCupDraw
                ? "border-cyan-500 bg-cyan-600 hover:border-cyan-400 hover:bg-cyan-500"
                : isMatchday && !isCompletedCupDrawPage
                ? "border-emerald-500 bg-emerald-600 hover:border-emerald-400 hover:bg-emerald-500"
                : "border-accent bg-accent hover:border-accent-bright hover:bg-accent-bright"
            }`}
          >
            {todayCupDraw
              ? dict.drawCup ?? "Conduct Draw"
              : isCompletedCupDrawPage
                ? t.continue
                : isMatchday
                  ? dict.toMatch ?? "To Match"
                  : t.continue}{" "}
            &raquo;
          </button>
        </header>

        <main
          className={`min-h-0 flex-1 p-6 ${
            activeTab === "office" && cupDrawTarget
              ? "overflow-hidden"
              : "overflow-y-auto"
          }`}
        >
          {seasonTransitionError && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-menu border border-red-500/50 bg-red-950/30 px-4 py-3 text-sm text-red-200">
              <span>{seasonTransitionError}</span>
              <button
                type="button"
                onClick={() => {
                  attemptedSeasonTransition.current = null;
                  setSeasonTransitionRetry((retry) => retry + 1);
                }}
                className="rounded-menu border border-red-400/60 px-3 py-1.5 font-semibold hover:bg-red-900/40"
              >
                Retry season transition
              </button>
            </div>
          )}
          {seasonTransitioning && (
            <div className="mb-4 rounded-menu border border-accent/50 bg-surface px-4 py-3 text-sm text-ink-muted">
              Completing season and applying promotion/relegation...
            </div>
          )}
          {activeTab === "home" && (
            <HomeTab
              team={careerTeam}
              players={players}
              currentDate={currentDate}
              leagueTeams={currentLeagueTeams}
            />
          )}
          {activeTab === "squad" && (
            <SquadTab
              players={players}
              defaultFormation={manager?.formation}
              clubName={careerTeam.club_name}
            />
          )}
          {activeTab === "notification" && <NotificationTab />}
          {activeTab === "scouting" && <ScoutingTab />}
          {activeTab === "academy" && <AcademyTab />}
          {activeTab === "transfers" && <TransfersTab />}
          {activeTab === "office" && (
            <OfficeTab
              careerTeams={careerTeams}
              team={careerTeam}
              leagueTeams={currentLeagueTeams}
              cupTeamRoster={cupTeamRoster}
              currentDate={currentDate}
              onDateChange={setCurrentDate}
              cupDrawTarget={cupDrawTarget}
              cupScheduleTarget={cupScheduleTarget}
              onOpenCupSchedule={handleOpenCupSchedule}
              onCloseCupDraw={handleCloseCupDraw}
            />
          )}
          {activeTab === "profile" && <ProfileTab manager={manager} />}
        </main>
      </div>

      {inMatch && todayFixture && (
        <MatchMenuScreen
          team={careerTeam}
          players={players}
          fixture={todayFixture}
          userFormation={manager?.formation}
          onExit={(result) => {
            if (result && todayFixture) {
              recordFixtureResult(
                todayFixture.id,
                result.homeScore,
                result.awayScore,
                todayFixture.isHome,
                undefined,
                {
                  comp: todayFixture.comp,
                  homeClub: todayFixture.isHome ? careerTeam.club_name : todayFixture.opponent,
                  awayClub: todayFixture.isHome ? todayFixture.opponent : careerTeam.club_name,
                  cupId: todayFixture.cupId,
                }
              );
              if (todayFixture.comp === "league") {
                simulateOtherMatchesForDate(
                  todayFixture.date,
                  careerTeam.club_name,
                  todayFixture.opponent,
                  todayFixture.leagueTeams
                );
              }
            }
            setInMatch(false);
            handleContinue();
          }}
        />
      )}
    </div>
  );
}
