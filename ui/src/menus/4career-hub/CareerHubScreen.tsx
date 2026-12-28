import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "../../i18n/useTranslation";
import { LaptopResponsive } from "../../components/LaptopResponsive";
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
  areAllLeaguePlayoffsComplete,
  rebuildBackgroundLeagueStandingsThroughDate,
  getLeaguePlayoffFixtures,
  getSeasonEndDate,
  getSeasonStartYear,
  simulateBackgroundLeagueMatchesForDate,
  simulateBackgroundLeaguePlayoffMatchesForDate,
  simulateContinentalPlayoffMatchesThroughDate,
  simulateLeaguePlayoffsThroughDate,
  ensureLeaguePlayoffsCompleteThroughDate,
  rebuildLeagueStandingsFromResults,
  recordFixtureResult,
  resetCareerMatchData,
  simulateOtherPlayoffMatchesForDate,
  simulateOtherMatchesForDate,
  normalizeFixtureClubName,
  PLAYOFF_FIXTURES_UPDATED_EVENT,
  CONTINENTAL_PLAYOFF_RESULTS_UPDATED_EVENT,
  type BackgroundLeagueRoster,
} from "./office/fixtures/fixturesData";
import { getLeagueStandings } from "./office/standings/standingsData";
import { simulateSkippedMatch } from "./office/fixtures/skipMatchSim";
import { HubNav } from "./HubNav";
import { MatchMenuScreen } from "../match_menu/MatchMenuScreen";
import type { CustomManagerProfile } from "../3custom-manager/CustomManagerScreen";
import {
  getEuropeanCompetitionId,
  getEuropeanPlayoffDrawDate,
  getEuropeanRoundOf16DrawDate,
  type EuropeanCompetitionId,
} from "../../competitionLogic/europe/europeanScheduleLogic";
import {
  CUP_DRAW_UPDATED_EVENT,
  getCupDrawCalendarEvents,
  getCupRoundParticipants,
  getStoredCupDraw,
  isCupDrawCompleted,
  settleCupMatchesBeforeDate,
  type CupDrawTeamRosterEntry,
  type CupScheduleSelection,
} from "./office/cup_draw/cupDrawLogic";
import type { CupCompetitionId } from "../../competitionLogic/england/rulesLogic";
import {
  CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
  getStoredContinentalPlayoffDraw,
  getStoredContinentalRoundOf16Draw,
} from "./office/standings/continentalPlayoffBracketLogic";
import {
  calculateSeasonMovements,
  type ClubMovementMetadata,
  type FinalLeagueStanding,
  type PlayoffTie,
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

const CAREER_HUB_POLISH = [
  "[&_.rounded-menu.bg-surface]:[background-image:linear-gradient(180deg,color-mix(in_oklab,var(--color-ink)_4%,transparent),transparent_72px)]",
  "[&_.rounded-menu.bg-surface]:[box-shadow:inset_0_1px_0_color-mix(in_oklab,var(--color-ink)_7%,transparent),0_10px_24px_-18px_rgb(0_0_0_/_0.8)]",
  "[&_section_h2]:flex [&_section_h2]:items-center [&_section_h2]:gap-2 [&_section_h2]:tracking-[-0.01em]",
  "[&_section_h4]:flex [&_section_h4]:items-center [&_section_h4]:gap-2 [&_section_h4]:tracking-[-0.01em]",
  "[&_section_h2::before]:content-[''] [&_section_h2::before]:h-[0.95em] [&_section_h2::before]:w-[3px] [&_section_h2::before]:shrink-0 [&_section_h2::before]:bg-accent [&_section_h2::before]:[transform:skewX(-14deg)]",
  "[&_section_h4::before]:content-[''] [&_section_h4::before]:h-[0.95em] [&_section_h4::before]:w-[3px] [&_section_h4::before]:shrink-0 [&_section_h4::before]:bg-accent [&_section_h4::before]:[transform:skewX(-14deg)]",
  "[&_.rounded-menu.bg-elevated]:transition-[border-color,background-color] [&_.rounded-menu.bg-elevated]:duration-150",
  "[&_section_div.rounded-menu.bg-elevated:hover]:border-[color-mix(in_oklab,var(--color-accent)_45%,transparent)]",
  "[&_button]:transition-[background-color,border-color,color,transform] [&_button]:duration-150 [&_button:not(:disabled):active]:translate-y-px",
  "[&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-2 [&_button:focus-visible]:outline-accent-bright",
  "[&_input:focus-visible]:outline-2 [&_input:focus-visible]:outline-offset-2 [&_input:focus-visible]:outline-accent-bright",
  "[&_[tabindex]:focus-visible]:outline-2 [&_[tabindex]:focus-visible]:outline-offset-2 [&_[tabindex]:focus-visible]:outline-accent-bright",
  "[&_.fixed.inset-0]:backdrop-blur-[6px] [&_.fixed.inset-0]:animate-hub-fade",
  "[&_.fixed.inset-0>:is(.rounded-panel,.rounded-menu)]:animate-hub-rise [&_.fixed.inset-0>:is(.rounded-panel,.rounded-menu)]:border-t-[3px] [&_.fixed.inset-0>:is(.rounded-panel,.rounded-menu)]:border-accent [&_.fixed.inset-0>:is(.rounded-panel,.rounded-menu)]:shadow-[0_30px_70px_-20px_rgb(0_0_0_/_0.85)] [&_.fixed.inset-0>:is(.rounded-panel,.rounded-menu)]:max-h-[90vh] [&_.fixed.inset-0>:is(.rounded-panel,.rounded-menu)]:overflow-y-auto",
  "[&_.fixed.bottom-5.right-5]:animate-[hub-rise_.2s_ease-out] [&_.fixed.bottom-5.right-5]:transition-[opacity,transform] [&_.fixed.bottom-5.right-5]:duration-200",
  "[&_.tabular]:[font-variant-numeric:tabular-nums]",
  "[&_.overflow-y-auto]:[scrollbar-width:thin] [&_.overflow-y-auto]:[scrollbar-color:var(--color-hairline)_transparent]",
  "[&_.overflow-x-auto]:[scrollbar-width:thin] [&_.overflow-x-auto]:[scrollbar-color:var(--color-hairline)_transparent]",
  "motion-reduce:[&_*]:animate-none motion-reduce:[&_*]:transition-none motion-reduce:[&_*::before]:animate-none motion-reduce:[&_*::before]:transition-none",
].join(" ");

function formatDate(iso: string, withYear = true): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    ...(withYear ? { weekday: "short", year: "numeric" } : {}),
  });
}

function findCareerClub(teams: TeamOption[], clubId: string) {
  const normalizedClubId = String(clubId).trim().toLowerCase();
  return (
    teams.find(
      (candidate) =>
        String(candidate.id).trim().toLowerCase() === normalizedClubId
    ) ??
    teams.find(
      (candidate) =>
        candidate.is_selected_club === true ||
        candidate.is_selected_club === 1
    )
  );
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
  const [careerTeamsLoading, setCareerTeamsLoading] = useState(true);
  const [careerTeamsError, setCareerTeamsError] = useState<string | null>(null);
  const [leagueTeams, setLeagueTeams] = useState<string[]>([]);
  const [cupTeamRoster, setCupTeamRoster] = useState<
    CupDrawTeamRosterEntry[]
  >([]);
  const [europeanTeamRoster, setEuropeanTeamRoster] = useState<
    CupDrawTeamRosterEntry[]
  >([]);
  const [drawRevision, setDrawRevision] = useState(0);
  const [standingsRevision, setStandingsRevision] = useState(0);
  const [seasonTransitionError, setSeasonTransitionError] = useState<string | null>(null);
  const [seasonTransitioning, setSeasonTransitioning] = useState(false);
  const seasonTransitionInProgress = useRef(false);
  const [cupDrawTarget, setCupDrawTarget] = useState<{
    competitionId: CupCompetitionId;
    roundNumber: number;
    cupName?: string;
  } | null>(null);
  const [cupScheduleTarget, setCupScheduleTarget] =
    useState<CupScheduleSelection | null>(null);
  const [europeanDrawTarget, setEuropeanDrawTarget] =
    useState<EuropeanCompetitionId | null>(null);
  const [europeanDrawTargetStage, setEuropeanDrawTargetStage] = useState<
    "playoff" | "round_of_16"
  >("playoff");
  const [dismissedEuropeanDraws, setDismissedEuropeanDraws] = useState<
    Set<string>
  >(() => new Set());
  useEffect(() => {
    const refreshPlayoffs = () =>
      setStandingsRevision((revision) => revision + 1);
    window.addEventListener(PLAYOFF_FIXTURES_UPDATED_EVENT, refreshPlayoffs);
    return () => {
      window.removeEventListener(
        PLAYOFF_FIXTURES_UPDATED_EVENT,
        refreshPlayoffs
      );
    };
  }, []);
  useEffect(() => {
    let active = true;
    const api = window.matchdayApi;
    setCareerTeams([]);
    setCareerTeamsLoading(true);
    setCareerTeamsError(null);
    if (!api?.getCareerTeams) {
      const message =
        "Could not load career clubs: the database bridge is unavailable.";
      console.error(message);
      setCareerTeamsError(message);
      setCareerTeamsLoading(false);
      return () => {
        active = false;
      };
    }

    api
      .getCareerTeams(saveId)
      .then((rows) => {
        if (!active) return;
        setCareerTeams(rows);
        const selectedTeam = findCareerClub(rows, team.id);
        if (!selectedTeam) {
          throw new Error(
            `Club ${team.club_name} is missing from career ${saveId}'s database roster.`
          );
        }
        setCareerTeam(selectedTeam);
        setCupTeamRoster(
          rows
            .filter(
              (row) =>
                row.country === selectedTeam.country &&
                Boolean(row.league) &&
                Boolean(row.club_name)
            )
            .map(({ country, league, tier, club_name, ovr, based_city, region, target_tier7_pool, region_override }) => ({
              country,
              league,
              tier,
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
          setCareerTeamsError(
            error instanceof Error
              ? error.message
              : "Could not load career league clubs."
          );
        }
      })
      .finally(() => {
        if (active) setCareerTeamsLoading(false);
      });

    if (api.getTeams) {
      api.getTeams()
        .then((rows) => {
          if (!active) return;
          setEuropeanTeamRoster(
            rows
              .filter(
                (row) =>
                  Boolean(row.country) &&
                  Boolean(row.league) &&
                  Boolean(row.club_name)
              )
              .map((row) => ({
                country: row.country,
                league: row.league,
                club_name: row.club_name,
                ovr: row.ovr,
                tier: row.tier,
                based_city: row.based_city,
                ucl: row.ucl,
                uel: row.uel,
                uecl: row.uecl,
              }))
          );
        })
        .catch((error: unknown) => {
          console.error("Could not load European qualification roster.", error);
        });
    }

    return () => {
      active = false;
    };
  }, [saveId, team.id, team.club_name]);

  const currentLeagueTeams =
    leagueTeams.length > 0 ? leagueTeams : undefined;
  const backgroundLeagueRosters = useMemo<BackgroundLeagueRoster[]>(() => {
    const divisions = new Map<string, Set<string>>();
    for (const club of careerTeams) {
      if (
        club.country !== "England" ||
        !club.league ||
        !club.club_name
      ) {
        continue;
      }
      const teams = divisions.get(club.league) ?? new Set<string>();
      teams.add(club.club_name);
      divisions.set(club.league, teams);
    }
    return Array.from(divisions, ([leagueName, teams]) => ({
      leagueName,
      teams: Array.from(teams),
    }));
  }, [careerTeams]);
  const seasonYear = getSeasonStartYear(currentDate);
  const isSecondSeason =
    seasonYear > getSeasonStartYear(startDate);
  const seasonFixtures = useMemo(
    () =>
      generateLeagueFixtures(
        careerTeam.club_name,
        careerTeam.league,
        careerTeam.cup_competitions,
        careerTeam.stadium_name,
        currentLeagueTeams,
        seasonYear,
        {
          ucl: careerTeam.ucl,
          uel: careerTeam.uel,
          uecl: careerTeam.uecl,
        },
        europeanTeamRoster
      ),
    [
      careerTeam.club_name,
      careerTeam.league,
      careerTeam.cup_competitions,
      careerTeam.stadium_name,
      currentLeagueTeams,
      seasonYear,
      careerTeam.ucl,
      careerTeam.uel,
      careerTeam.uecl,
      europeanTeamRoster,
      drawRevision,
      standingsRevision,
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
    rebuildBackgroundLeagueStandingsThroughDate(
      currentDate,
      seasonYear,
      backgroundLeagueRosters,
      careerTeam.league
    );
    setStandingsRevision((revision) => revision + 1);
  }, [
    leagueTeams,
    careerTeam.club_name,
    currentDate,
    seasonYear,
  ]);

  useEffect(() => {
    if (leagueTeams.length < 2 || !currentLeagueTeams) return;
    let settledAny = false;
    const overdueFixtures = seasonFixtures.filter(
      (fixture) =>
        fixture.comp !== "playoff" &&
        fixture.date < currentDate &&
        fixture.status !== "played"
    );
    for (const fixture of overdueFixtures) {
      const result = simulateSkippedMatch(fixture, {
        saveSeed: `${saveId}-${seasonYear}`,
        myRating: careerTeam.ovr,
        oppRating: 75,
        requiresWinner:
          fixture.comp !== "league" &&
          !(fixture.cupId === "domestic_cup") &&
          !(fixture.cupId === "efl_cup" && fixture.cupRoundNumber === 6),
      });
      recordFixtureResult(
        fixture.id,
        result.homeScore,
        result.awayScore,
        fixture.isHome,
        result.penalties,
        {
          comp: fixture.comp,
          homeClub: fixture.homeTeam,
          awayClub: fixture.awayTeam,
          cupId: fixture.cupId,
          continentalCompetition:
            fixture.comp === "continental" && !fixture.cupId
              ? getEuropeanCompetitionId(fixture.compName)
              : undefined,
          europeanPlayoffTieId: fixture.europeanPlayoffTieId,
          europeanKnockoutRound: fixture.europeanKnockoutRound,
          europeanKnockoutTieId: fixture.europeanKnockoutTieId,
        }
      );
      if (fixture.comp === "league") {
        simulateOtherMatchesForDate(
          fixture.date,
          careerTeam.club_name,
          fixture.opponent,
          fixture.leagueTeams
        );
      }
      settledAny = true;
    }

    for (
      let date = `${seasonYear + 1}-06-04`;
      date < currentDate;
    ) {
      const userPlayoffFixtures = getLeaguePlayoffFixtures(
        careerTeam.league,
        leagueTeams,
        seasonYear,
        careerTeam.club_name
      ).filter(
        (fixture) => fixture.date === date && fixture.status !== "played"
      );
      for (const fixture of userPlayoffFixtures) {
        const result = simulateSkippedMatch(fixture, {
          saveSeed: `${saveId}-${seasonYear}`,
          myRating: careerTeam.ovr,
          oppRating: 75,
          requiresWinner: true,
        });
        recordFixtureResult(
          fixture.id,
          result.homeScore,
          result.awayScore,
          fixture.isHome,
          result.penalties,
          {
            comp: "playoff",
            homeClub: fixture.homeTeam,
            awayClub: fixture.awayTeam,
          }
        );
        settledAny = true;
      }
      simulateOtherPlayoffMatchesForDate(
        date,
        careerTeam.league,
        leagueTeams,
        careerTeam.club_name
      );
      simulateBackgroundLeaguePlayoffMatchesForDate(
        date,
        seasonYear,
        backgroundLeagueRosters,
        careerTeam.league
      );
      const [year, month, day] = date.split("-").map(Number);
      const next = new Date(year, month - 1, day + 1);
      date = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`;
    }

    for (let round = 0; round < 4; round += 1) {
      settledAny =
        simulateLeaguePlayoffsThroughDate(
          currentDate,
          seasonYear,
          backgroundLeagueRosters,
          careerTeam.league,
          careerTeam.club_name
        ) > 0 || settledAny;
      const overdueUserPlayoffs = getLeaguePlayoffFixtures(
        careerTeam.league,
        leagueTeams,
        seasonYear,
        careerTeam.club_name
      ).filter(
        (fixture) =>
          fixture.date < currentDate && fixture.status !== "played"
      );
      if (overdueUserPlayoffs.length === 0) break;
      for (const fixture of overdueUserPlayoffs) {
        const result = simulateSkippedMatch(fixture, {
          saveSeed: `${saveId}-${seasonYear}`,
          myRating: careerTeam.ovr,
          oppRating: 75,
          requiresWinner: true,
        });
        recordFixtureResult(
          fixture.id,
          result.homeScore,
          result.awayScore,
          fixture.isHome,
          result.penalties,
          {
            comp: "playoff",
            homeClub: fixture.homeTeam,
            awayClub: fixture.awayTeam,
          }
        );
        settledAny = true;
      }
    }
    settledAny =
      ensureLeaguePlayoffsCompleteThroughDate(
        currentDate,
        seasonYear,
        backgroundLeagueRosters,
        careerTeam.league,
        careerTeam.club_name
      ) > 0 || settledAny;

    if (settledAny) {
      setStandingsRevision((revision) => revision + 1);
    }
  }, [
    careerTeam,
    currentDate,
    currentLeagueTeams,
    backgroundLeagueRosters,
    leagueTeams,
    saveId,
    seasonFixtures,
    seasonYear,
  ]);

  const endOfSeasonDate = getSeasonEndDate(seasonYear);
  const isUclQualificationParticipant =
    europeanTeamRoster.length > 0 &&
    getCupRoundParticipants(
      "ucl_qualifying",
      1,
      europeanTeamRoster
    ).includes(careerTeam.club_name);
  const cupDrawEvents = useMemo(
    () =>
      getCupDrawCalendarEvents(
        careerTeam.cup_competitions ?? "FA Cup, Carabao Cup",
        getSeasonStartYear(currentDate),
        cupTeamRoster.length,
        isSecondSeason && isUclQualificationParticipant,
        seasonFixtures
          .filter((fixture) => fixture.comp === "continental")
          .map((fixture) => fixture.date)
      ),
      [
        careerTeam.cup_competitions,
        careerTeam.ucl,
        isSecondSeason,
        isUclQualificationParticipant,
        currentDate,
        cupTeamRoster.length,
        seasonFixtures,
      ]
  );

  const todayFixture = seasonFixtures.find((f) => f.date === currentDate);
  const isMatchday = Boolean(todayFixture);
  const todayCupDraw = useMemo(
    () =>
      currentDate < endOfSeasonDate
        ? cupDrawEvents.find(
            (event) =>
              event.date <= currentDate && !isCupDrawCompleted(event)
          ) ?? null
        : null,
    [cupDrawEvents, currentDate, drawRevision, endOfSeasonDate]
  );
  const todayEuropeanDraw = useMemo(() => {
    if (currentDate >= endOfSeasonDate) return null;
    const rosterEntry = europeanTeamRoster.find(
      (entry) =>
        normalizeFixtureClubName(entry.club_name) ===
        normalizeFixtureClubName(careerTeam.club_name)
    );
    const seasonStartYear = getSeasonStartYear(currentDate);
    const competitions: EuropeanCompetitionId[] = ["ucl", "uel", "uecl"];
    return (
      competitions.find((competition) => {
        const participates =
          careerTeam[competition] === true ||
          rosterEntry?.[competition] === true;
        const drawDate = getEuropeanPlayoffDrawDate(
          competition,
          seasonStartYear
        );
        const drawKey = `${saveId}-${seasonStartYear}-${competition}`;
        return (
          participates &&
          drawDate !== undefined &&
          drawDate <= currentDate &&
          !getStoredContinentalPlayoffDraw(competition, seasonStartYear) &&
          !dismissedEuropeanDraws.has(drawKey)
        );
      }) ?? null
    );
  }, [
    careerTeam,
    currentDate,
    dismissedEuropeanDraws,
    drawRevision,
    endOfSeasonDate,
    europeanTeamRoster,
    saveId,
  ]);
  const todayEuropeanRoundOf16Draw = useMemo(() => {
    if (currentDate >= endOfSeasonDate) return null;
    const rosterEntry = europeanTeamRoster.find(
      (entry) =>
        normalizeFixtureClubName(entry.club_name) ===
        normalizeFixtureClubName(careerTeam.club_name)
    );
    const seasonStartYear = getSeasonStartYear(currentDate);
    const competitions: EuropeanCompetitionId[] = ["ucl", "uel", "uecl"];
    return (
      competitions.find((competition) => {
        const participates =
          careerTeam[competition] === true ||
          rosterEntry?.[competition] === true;
        const playoffDraw = getStoredContinentalPlayoffDraw(
          competition,
          seasonStartYear
        );
        if (!participates || !playoffDraw) return false;
        const drawDate = getEuropeanRoundOf16DrawDate(
          competition,
          seasonStartYear,
          playoffDraw.ties.map((tie) => ({
            homeClub: tie.unseededTeam.club,
            awayClub: tie.seededTeam.club,
          }))
        );
        const drawKey = `${saveId}-${seasonStartYear}-${competition}-round-of-16`;
        const drawIsOpen =
          europeanDrawTarget === competition &&
          europeanDrawTargetStage === "round_of_16";
        const drawWasConducted = Boolean(
          getStoredContinentalRoundOf16Draw(competition, seasonStartYear)
        );
        return (
          drawDate !== undefined &&
          drawDate <= currentDate &&
          !dismissedEuropeanDraws.has(drawKey) &&
          (!drawWasConducted || drawIsOpen)
        );
      }) ?? null
    );
  }, [
    careerTeam,
    currentDate,
    dismissedEuropeanDraws,
    drawRevision,
    endOfSeasonDate,
    europeanDrawTarget,
    europeanDrawTargetStage,
    europeanTeamRoster,
    saveId,
  ]);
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
  const isActiveEuropeanDrawPage =
    todayEuropeanDraw !== null &&
    activeTab === "office" &&
    europeanDrawTarget === todayEuropeanDraw &&
    europeanDrawTargetStage === "playoff" &&
    !getStoredContinentalPlayoffDraw(
      todayEuropeanDraw,
      getSeasonStartYear(currentDate)
    );
  const isActiveEuropeanRoundOf16DrawPage =
    todayEuropeanRoundOf16Draw !== null &&
    activeTab === "office" &&
    europeanDrawTarget === todayEuropeanRoundOf16Draw &&
    europeanDrawTargetStage === "round_of_16" &&
    !getStoredContinentalRoundOf16Draw(
      todayEuropeanRoundOf16Draw,
      getSeasonStartYear(currentDate)
    );
  const completedEuropeanDrawCompetition =
    todayEuropeanDraw &&
    europeanDrawTargetStage === "playoff" &&
    getStoredContinentalPlayoffDraw(
      todayEuropeanDraw,
      getSeasonStartYear(currentDate)
    )
      ? todayEuropeanDraw
      : europeanDrawTarget &&
          (europeanDrawTargetStage === "round_of_16"
            ? getStoredContinentalRoundOf16Draw(
                europeanDrawTarget,
                getSeasonStartYear(currentDate)
              )
            : getStoredContinentalPlayoffDraw(
                europeanDrawTarget,
                getSeasonStartYear(currentDate)
              ))
        ? europeanDrawTarget
        : null;
  const completedEuropeanDrawStage =
    todayEuropeanDraw && europeanDrawTargetStage === "playoff"
      ? "playoff"
      : europeanDrawTarget
        ? europeanDrawTargetStage
        : null;
  const isCompletedEuropeanDrawPage =
    completedEuropeanDrawCompetition !== null;
  const [inMatch, setInMatch] = useState(false);
  const isPlayoffComplete = areAllLeaguePlayoffsComplete(
    backgroundLeagueRosters,
    seasonYear,
    careerTeam.league
  );
  const hasUnplayedSeasonFixtures = seasonFixtures.some(
    (fixture) =>
      fixture.date <= endOfSeasonDate && fixture.status !== "played"
  );
  const isEndSeasonAvailable =
    currentDate >= endOfSeasonDate &&
    !todayCupDraw &&
    !todayEuropeanDraw &&
    !todayEuropeanRoundOf16Draw &&
    !hasUnplayedSeasonFixtures &&
    isPlayoffComplete &&
    (!todayFixture || todayFixture.status === "played");
  if (currentDate >= endOfSeasonDate) {
    console.log("End season readiness", {
      currentDate,
      endOfSeasonDate,
      todayCupDraw: Boolean(todayCupDraw),
      todayEuropeanDraw: Boolean(todayEuropeanDraw),
      hasUnplayedSeasonFixtures,
      isPlayoffComplete,
      todayFixture: todayFixture?.status,
      unplayedCount: seasonFixtures.filter(
        (fixture) =>
          fixture.date <= endOfSeasonDate && fixture.status !== "played"
      ).length,
      isEndSeasonAvailable,
    });
  }

  const nextFixture = seasonFixtures
    .filter((f) => f.date >= currentDate && f.status !== "played")
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const seasonWeek = Math.max(
    1,
    Math.floor((Date.parse(currentDate) - Date.parse(`${seasonYear}-07-01`)) / 604_800_000) + 1
  );

  const handleContinue = () => {
    simulateContinentalPlayoffMatchesThroughDate(currentDate);
    simulateOtherPlayoffMatchesForDate(
      currentDate,
      careerTeam.league,
      leagueTeams,
      careerTeam.club_name
    );
    simulateBackgroundLeagueMatchesForDate(
      currentDate,
      seasonYear,
      backgroundLeagueRosters,
      careerTeam.league
    );
    simulateBackgroundLeaguePlayoffMatchesForDate(
      currentDate,
      seasonYear,
      backgroundLeagueRosters,
      careerTeam.league
    );
    if (isCompletedCupDrawPage || isCompletedEuropeanDrawPage) {
      setCupDrawTarget(null);
      setCupScheduleTarget(null);
      if (isCompletedEuropeanDrawPage && completedEuropeanDrawCompetition) {
        const drawKey =
          completedEuropeanDrawStage === "round_of_16"
            ? `${saveId}-${getSeasonStartYear(currentDate)}-${completedEuropeanDrawCompetition}-round-of-16`
            : `${saveId}-${getSeasonStartYear(currentDate)}-${completedEuropeanDrawCompetition}`;
        setDismissedEuropeanDraws((dismissed) => {
          const next = new Set(dismissed);
          next.add(drawKey);
          return next;
        });
      }
      setEuropeanDrawTarget(null);
      setEuropeanDrawTargetStage("playoff");
      setActiveTab("home");
    }
    if (currentDate >= endOfSeasonDate) return;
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
    setEuropeanDrawTarget(null);
    setEuropeanDrawTargetStage("playoff");
    setCupDrawTarget({
      competitionId: todayCupDraw.competitionId,
      roundNumber: todayCupDraw.roundNumber,
      cupName: todayCupDraw.cupName,
    });
    setActiveTab("office");
  };
  const handleEuropeanDraw = () => {
    if (!todayEuropeanDraw) return;
    setCupDrawTarget(null);
    setCupScheduleTarget(null);
    setEuropeanDrawTarget(todayEuropeanDraw);
    setEuropeanDrawTargetStage("playoff");
    setActiveTab("office");
  };
  const handleEuropeanRoundOf16Draw = () => {
    if (!todayEuropeanRoundOf16Draw) return;
    setCupDrawTarget(null);
    setCupScheduleTarget(null);
    setEuropeanDrawTarget(todayEuropeanRoundOf16Draw);
    setEuropeanDrawTargetStage("round_of_16");
    setActiveTab("office");
  };
  const handleCloseEuropeanDraw = () => {
    setEuropeanDrawTarget(null);
    setEuropeanDrawTargetStage("playoff");
  };
  const handleOpenCupSchedule = (selection: CupScheduleSelection) => {
    setCupDrawTarget(null);
    setEuropeanDrawTarget(null);
    setEuropeanDrawTargetStage("playoff");
    setCupScheduleTarget(selection);
    setActiveTab("office");
  };
  const handleCloseCupDraw = () => setCupDrawTarget(null);
  const [players, setPlayers] = useState<PlayerRow[]>([]);

  useEffect(() => {
    const refreshDrawStatus = () =>
      setDrawRevision((revision) => revision + 1);
    window.addEventListener(CUP_DRAW_UPDATED_EVENT, refreshDrawStatus);
    window.addEventListener(
      CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
      refreshDrawStatus
    );
    window.addEventListener(
      CONTINENTAL_PLAYOFF_RESULTS_UPDATED_EVENT,
      refreshDrawStatus
    );
    return () =>
      {
        window.removeEventListener(CUP_DRAW_UPDATED_EVENT, refreshDrawStatus);
        window.removeEventListener(
          CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
          refreshDrawStatus
        );
        window.removeEventListener(
          CONTINENTAL_PLAYOFF_RESULTS_UPDATED_EVENT,
          refreshDrawStatus
        );
      };
  }, []);

  useEffect(() => {
    settleCupMatchesBeforeDate(
      currentDate,
      getSeasonStartYear(currentDate),
      cupTeamRoster.length,
      careerTeam.cup_competitions
        ?.split(/[|,]/)
        .find((cup) => !/champions|europa|conference|continental|ucl|uel/i.test(cup))?.trim() ??
        "Domestic Cup"
    );
  }, [currentDate, drawRevision]);

  const handleEndSeason = async () => {
    if (
      !isEndSeasonAvailable ||
      careerTeams.length === 0 ||
      seasonTransitionInProgress.current
    ) {
      console.warn("End season blocked at handler entry", {
        isEndSeasonAvailable,
        careerTeams: careerTeams.length,
        transitionInProgress: seasonTransitionInProgress.current,
      });
      return;
    }
    console.log("End season clicked", { seasonYear, currentDate });
    seasonTransitionInProgress.current = true;
    setSeasonTransitioning(true);
    setSeasonTransitionError(null);
    try {
      const rules = Object.values(PROMOTION_RELEGATION_RULES);
      const finalTables = {} as Record<EnglandLeagueId, FinalLeagueStanding[]>;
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

        const expectedMatches = (rule.teamCount - 1) * 2;
        const actualRows = getLeagueStandings(
          divisionTeams.map((club) => club.club_name),
          rule.name
        );
        if (
          actualRows.length !== rule.teamCount ||
          actualRows.some((row) => row.played < expectedMatches)
        ) {
          throw new Error(
            `${rule.name} has incomplete standings. Season transition was not applied.`
          );
        }
        const finalTable = actualRows.map((row) => {
          const club = divisionTeams.find(
            (divisionTeam) => divisionTeam.club_name === row.club
          );
          if (!club) {
            throw new Error(
              `Could not map ${row.club} to its career team record.`
            );
          }
          return {
            teamId: club.id,
            club: row.club,
            position: row.pos,
            played: row.played,
            won: row.won,
            drawn: row.drawn,
            lost: row.lost,
            goalsFor: row.gf,
            goalsAgainst: row.ga,
            points: row.pts,
          };
        });
        finalTables[rule.id] = finalTable;
        standingsPayload.push({ league: rule.id, rows: finalTable });
      }

      const activePlayoffRule = rules.find(
        (rule) => rule.name === careerTeam.league
      );
      const recordedPlayoffTies: Partial<
        Record<EnglandLeagueId, PlayoffTie[]>
      > = {};
      if (activePlayoffRule) {
        recordedPlayoffTies[activePlayoffRule.id] =
          getLeaguePlayoffFixtures(
            careerTeam.league,
            leagueTeams,
            seasonYear
          )
            .filter(
              (fixture) =>
                fixture.playoffRound && fixture.playoffWinner
            )
            .map((fixture) => {
              const home = careerTeams.find(
                (club) => club.club_name === fixture.homeTeam
              );
              const away = careerTeams.find(
                (club) => club.club_name === fixture.awayTeam
              );
              const winner = careerTeams.find(
                (club) => club.club_name === fixture.playoffWinner
              );
              if (!home || !away || !winner || !fixture.playoffRound) {
                throw new Error(
                  `Could not map playoff result ${fixture.id} to career teams.`
                );
              }
              return {
                league: activePlayoffRule.id,
                stage: fixture.playoffRound,
                homeTeamId: home.id,
                awayTeamId: away.id,
                winnerTeamId: winner.id,
              };
            });
      }
      const movementResult = calculateSeasonMovements(
        finalTables,
        metadataByTeamId,
        ratingsByTeamId,
        `${saveId}-${seasonYear}`,
        recordedPlayoffTies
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
      console.log("End season backend applied", result);
      const updatedTeams = await api.getCareerTeams(saveId);
      const selectedTeam = findCareerClub(updatedTeams, careerTeam.id);
      if (!selectedTeam) {
        throw new Error(
          `Club ${careerTeam.club_name} is missing after season transition.`
        );
      }
      resetCareerMatchData();
      setCareerTeams(updatedTeams);
      setCareerTeam(selectedTeam);
      setCupTeamRoster(
        updatedTeams
          .filter(
            (club) =>
              club.country === selectedTeam.country &&
              Boolean(club.league) &&
              Boolean(club.club_name)
          )
          .map(({
            country,
            league,
            tier,
            club_name,
            ovr,
            based_city,
            region,
            target_tier7_pool,
            region_override,
          }) => ({
            country,
            league,
            tier,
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
      setDrawRevision((revision) => revision + 1);
      if (result.alreadyApplied) {
        console.info(`Season ${seasonYear} was already transitioned; career roster reloaded.`);
      }
      console.log("End season UI advanced", {
        nextDate: `${seasonYear + 1}-07-01`,
        club: selectedTeam.club_name,
      });
    } catch (error) {
      console.error("End season failed", error);
      setSeasonTransitionError(
        error instanceof Error ? error.message : "Season transition failed."
      );
    } finally {
      seasonTransitionInProgress.current = false;
      setSeasonTransitioning(false);
    }
  };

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
    <LaptopResponsive className={`flex h-full w-full flex-col overflow-hidden bg-canvas text-ink md:flex-row ${CAREER_HUB_POLISH}`}>
      <HubNav
        items={navItems}
        active={activeTab}
        onSelect={setActiveTab}
        club={{ shortname: careerTeam.shortname, name: careerTeam.club_name, league: careerTeam.league }}
        settingsLabel={t.settings}
        mainMenuLabel={t.mainMenu}
        moreLabel={dict.more ?? "More"}
        onOpenPreferences={onOpenPreferences}
        onExitToMenu={onExitToMenu}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="laptop-compact-topbar grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-b border-hairline bg-surface px-4 py-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:px-6">
          <div className="min-w-0">
            <span className="tabular block truncate text-base font-extrabold text-ink">
              {formatDate(currentDate)}
            </span>
            <span className="block truncate text-[11px] text-ink-muted">
              <span className="md:hidden">{careerTeam.shortname} · </span>
              {seasonYear}/{String(seasonYear + 1).slice(-2)} · Week {seasonWeek}
            </span>
          </div>

          <div className="order-last col-span-2 flex min-w-0 items-center gap-2 rounded-xl border border-hairline bg-elevated px-3 py-2 text-xs lg:order-none lg:col-span-1">
            <span className="shrink-0 text-ink-muted">{t.nextFixtureLabel}</span>
            {nextFixture ? (
              <>
                <span className="min-w-0 flex-1 truncate font-bold text-ink">
                  {nextFixture.isHome ? "vs" : "@"} {nextFixture.opponent}
                </span>
                <span className="tabular shrink-0 text-ink-muted">
                  {formatDate(nextFixture.date, false)}
                </span>
              </>
            ) : (
              <span className="font-bold text-ink">—</span>
            )}
          </div>

          <button
            type="button"
            disabled={
              isActiveCupDrawPage ||
              isActiveEuropeanDrawPage ||
              isActiveEuropeanRoundOf16DrawPage ||
              seasonTransitioning ||
              (isEndSeasonAvailable && careerTeams.length === 0)
            }
            onClick={
              isEndSeasonAvailable
                ? handleEndSeason
                : todayCupDraw
                ? handleCupDraw
                : isCompletedEuropeanDrawPage
                  ? handleContinue
                  : todayEuropeanDraw
                  ? handleEuropeanDraw
                    : todayEuropeanRoundOf16Draw
                      ? handleEuropeanRoundOf16Draw
                  : isCompletedCupDrawPage
                  ? handleContinue
                  : isMatchday
                    ? () => setInMatch(true)
                    : handleContinue
            }
            className={`h-11 cursor-pointer whitespace-nowrap rounded-xl px-4 text-xs font-extrabold uppercase tracking-wide transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright disabled:cursor-not-allowed disabled:opacity-50 sm:px-7 sm:text-sm ${
              isEndSeasonAvailable
                ? "bg-amber-600 text-white hover:bg-amber-500"
                : todayCupDraw
                ? "bg-cyan-600 text-white hover:bg-cyan-500"
                : isCompletedEuropeanDrawPage
                ? "bg-accent text-canvas hover:bg-accent-bright"
                : todayEuropeanDraw
                ? "bg-sky-600 text-white hover:bg-sky-500"
                : todayEuropeanRoundOf16Draw
                ? "bg-sky-600 text-white hover:bg-sky-500"
                : isMatchday &&
                  !isCompletedCupDrawPage &&
                  !isCompletedEuropeanDrawPage
                ? "bg-emerald-600 text-white hover:bg-emerald-500"
                : "bg-accent text-canvas hover:bg-accent-bright"
            }`}
          >
            {isEndSeasonAvailable
              ? dict.endSeasonButton ?? "End Season"
              : todayCupDraw
              ? dict.drawCup ?? "Conduct Draw"
              : isCompletedEuropeanDrawPage || isCompletedCupDrawPage
                ? t.continue
                : todayEuropeanDraw
                  ? dict.drawCup ?? "Conduct Draw"
                  : todayEuropeanRoundOf16Draw
                    ? dict.drawCup ?? "Conduct Draw"
                : isMatchday
                  ? dict.toMatch ?? "To Match"
                  : t.continue}{" "}
            &raquo;
          </button>
        </header>

        <main
          className={`laptop-compact-page min-h-0 flex-1 p-3 sm:p-4 lg:p-6 ${
            activeTab === "office" && (cupDrawTarget || europeanDrawTarget)
              ? "overflow-hidden"
              : "overflow-y-auto"
          }`}
        >
          {/* batasi lebar agar konten tidak melar di monitor besar */}
          <div className={`mx-auto w-full max-w-[1400px] ${activeTab === "office" || activeTab === "home" ? "h-full min-h-0" : ""}`}>
          {seasonTransitionError && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-menu border border-red-500/50 bg-red-950/30 px-4 py-3 text-sm text-red-200">
              <span>{seasonTransitionError}</span>
              <button
                type="button"
                onClick={handleEndSeason}
                className="rounded-menu border border-red-400/60 px-3 py-1.5 font-semibold hover:bg-red-900/40"
              >
                Retry End Season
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
              europeanTeams={europeanTeamRoster}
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
              saveId={saveId}
              careerTeams={careerTeams}
              careerTeamsLoading={careerTeamsLoading}
              careerTeamsError={careerTeamsError}
              team={careerTeam}
              leagueTeams={currentLeagueTeams}
              backgroundLeagueRosters={backgroundLeagueRosters}
              cupTeamRoster={cupTeamRoster}
              europeanTeamRoster={europeanTeamRoster}
              isSecondSeason={isSecondSeason}
              currentDate={currentDate}
              endOfSeasonDate={endOfSeasonDate}
              onDateChange={setCurrentDate}
              cupDrawTarget={cupDrawTarget}
              europeanDrawTarget={europeanDrawTarget}
              europeanDrawTargetStage={europeanDrawTargetStage}
              cupScheduleTarget={cupScheduleTarget}
              onOpenCupSchedule={handleOpenCupSchedule}
              onCloseCupDraw={handleCloseCupDraw}
              onCloseEuropeanDraw={handleCloseEuropeanDraw}
            />
          )}
          {activeTab === "profile" && <ProfileTab manager={manager} />}
          </div>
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
                  continentalCompetition:
                    todayFixture.comp === "continental" && !todayFixture.cupId
                      ? getEuropeanCompetitionId(todayFixture.compName)
                      : undefined,
                  europeanPlayoffTieId: todayFixture.europeanPlayoffTieId,
                  europeanKnockoutRound:
                    todayFixture.europeanKnockoutRound,
                  europeanKnockoutTieId:
                    todayFixture.europeanKnockoutTieId,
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
    </LaptopResponsive>
  );
}