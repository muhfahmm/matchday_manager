import { useEffect, useMemo, useState } from "react";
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
  type CupScheduleSelection,
} from "./office/cup_draw/cupDrawLogic";
import type { EnglandCupId } from "../../competitionLogic/england/rulesLogic";

interface CareerHubScreenProps {
  team: TeamOption;
  startDate: string;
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
  manager,
  onOpenPreferences,
  onExitToMenu,
}: CareerHubScreenProps) {
  const t = useTranslation("career-hub");
  const [activeTab, setActiveTab] = useState<HubTab>("home");
  const [currentDate, setCurrentDate] = useState(startDate || "2026-07-01");
  const [drawRevision, setDrawRevision] = useState(0);
  const [cupDrawTarget, setCupDrawTarget] = useState<{
    competitionId: EnglandCupId;
    roundNumber: number;
  } | null>(null);
  const [cupScheduleTarget, setCupScheduleTarget] =
    useState<CupScheduleSelection | null>(null);
  const cupDrawEvents = useMemo(
    () =>
      getCupDrawCalendarEvents(
        team.cup_competitions ?? "FA Cup, Carabao Cup"
      ),
    [team.cup_competitions]
  );

  const todayFixture = generateLeagueFixtures(
    team.club_name,
    team.league,
    team.cup_competitions,
    team.stadium_name
  ).find((f) => f.date === currentDate);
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
    return () => {
      resetCareerMatchData();
    };
  }, []);

  useEffect(() => {
    let active = true;
    window.matchdayApi
      ?.getPlayersByClub(team.id)
      .then((rows) => {
        if (active) setPlayers(rows as PlayerRow[]);
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, [team.id]);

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
              {team.shortname}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold text-ink">
                {team.club_name}
              </h1>
              <span className="block truncate text-[11px] text-ink-muted">
                {team.league}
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
            disabled={isActiveCupDrawPage}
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
          {activeTab === "home" && (
            <HomeTab team={team} players={players} currentDate={currentDate} />
          )}
          {activeTab === "squad" && (
            <SquadTab
              players={players}
              defaultFormation={manager?.formation}
              clubName={team.club_name}
            />
          )}
          {activeTab === "notification" && <NotificationTab />}
          {activeTab === "scouting" && <ScoutingTab />}
          {activeTab === "academy" && <AcademyTab />}
          {activeTab === "transfers" && <TransfersTab />}
          {activeTab === "office" && (
            <OfficeTab
              team={team}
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
          team={team}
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
                  homeClub: todayFixture.isHome ? team.club_name : todayFixture.opponent,
                  awayClub: todayFixture.isHome ? todayFixture.opponent : team.club_name,
                }
              );
              if (todayFixture.comp === "league") {
                simulateOtherMatchesForDate(
                  todayFixture.date,
                  team.club_name,
                  todayFixture.opponent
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
