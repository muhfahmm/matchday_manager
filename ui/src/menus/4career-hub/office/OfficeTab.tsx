import { useEffect, useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import type { EnglandCupId } from "../../../competitionLogic/england/rulesLogic";
import type {
  CupDrawTeamRosterEntry,
  CupScheduleSelection,
} from "./cup_draw/cupDrawLogic";
import { ObjectivesView } from "./objectives/ObjectivesView";
import { StandingsTab } from "./standings/StandingsTab";
import { FixturesTab } from "./fixtures/FixturesTab";
import { CupDrawPage } from "./cup_draw/CupDrawPage";
import { BudgetOverviewView } from "./budget_overview/BudgetOverviewView";
import { MyCareerView } from "./my_career/MyCareerView";
import { ManagerMarketView } from "./manager_market/ManagerMarketView";
import { PlayerStatsView } from "./player_stats/PlayerStatsView";

type OfficeSection =
  | "hub"
  | "objectives"
  | "standings"
  | "calendar"
  | "budget"
  | "career"
  | "market"
  | "stats"
  | "cup-draw";

interface OfficeTabProps {
  careerTeams: {
    country: string;
    league: string;
    tier: number;
    club_name: string;
  }[];
  team?: {
    club_name?: string;
    league?: string;
    cup_competitions?: string;
    stadium_name?: string;
  } | null;
  leagueTeams?: string[];
  cupTeamRoster: CupDrawTeamRosterEntry[];
  currentDate?: string;
  onDateChange?: (date: string) => void;
  cupDrawTarget?: { competitionId: EnglandCupId; roundNumber: number } | null;
  cupScheduleTarget?: CupScheduleSelection | null;
  onOpenCupSchedule?: (selection: CupScheduleSelection) => void;
  onCloseCupDraw?: () => void;
}

export function OfficeTab({
  careerTeams,
  team,
  leagueTeams,
  cupTeamRoster,
  currentDate,
  onDateChange,
  cupDrawTarget,
  cupScheduleTarget,
  onOpenCupSchedule,
  onCloseCupDraw,
}: OfficeTabProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [section, setSection] = useState<OfficeSection>(
    cupDrawTarget ? "cup-draw" : "hub"
  );

  useEffect(() => {
    if (cupDrawTarget) setSection("cup-draw");
    else if (cupScheduleTarget) setSection("calendar");
  }, [cupDrawTarget, cupScheduleTarget]);

  if (section !== "hub") {
    return (
      <div
        className={`flex flex-col gap-3 ${
          section === "cup-draw" ? "h-full min-h-0" : ""
        }`}
      >
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => {
              setSection("hub");
              if (section === "cup-draw") onCloseCupDraw?.();
            }}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            ← {t.office ?? "Office"}
          </button>
        </div>
        {section === "objectives" && <ObjectivesView />}
        {section === "standings" && (
          <StandingsTab
            careerTeams={careerTeams}
            team={team}
            currentDate={currentDate}
          />
        )}
        {section === "budget" && <BudgetOverviewView />}
        {section === "career" && <MyCareerView />}
        {section === "market" && <ManagerMarketView />}
        {section === "stats" && <PlayerStatsView />}
        {section === "cup-draw" && cupDrawTarget && (
          <CupDrawPage
            key={`${cupDrawTarget.competitionId}-${cupDrawTarget.roundNumber}`}
            initialCupId={cupDrawTarget.competitionId}
            initialRoundNumber={cupDrawTarget.roundNumber}
            userClubName={team?.club_name}
            teamRoster={cupTeamRoster}
            onSelectMatch={onOpenCupSchedule}
          />
        )}
        {section === "calendar" && (
          <FixturesTab
            key={cupScheduleTarget?.matchId ?? "calendar"}
            team={team}
            leagueTeams={leagueTeams}
            cupTeamRoster={cupTeamRoster}
            currentDate={currentDate}
            onDateChange={onDateChange}
            cupScheduleTarget={cupScheduleTarget}
          />
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      <button
        type="button"
        onClick={() => setSection("objectives")}
        className="flex cursor-pointer flex-col justify-between rounded-panel border border-hairline bg-surface p-6 text-left transition hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.offObjectives ?? "Objectives"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-emerald-400">
            {team?.club_name ?? "Club"}
          </p>
        </div>
        <div className="my-6 text-center">
          <div className="tabular text-3xl font-extrabold text-ink">0 / 3</div>
          <div className="mt-1 text-xs text-ink-muted">Short Term</div>
        </div>
        <div className="text-center text-xs font-bold text-accent-bright">
          Open Objectives →
        </div>
      </button>

      <button
        type="button"
        onClick={() => setSection("standings")}
        className="flex cursor-pointer flex-col justify-between rounded-panel border border-hairline bg-surface p-6 text-left transition hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.offStandings ?? "Standings"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-emerald-400">
            {team?.league ?? "Premier League"}
          </p>
        </div>
        <div className="my-6 text-center text-xs text-ink-muted">
          League, Continental &amp; Cup Brackets
        </div>
        <div className="text-center text-xs font-bold text-accent-bright">
          Open Standings →
        </div>
      </button>

      <button
        type="button"
        onClick={() => setSection("calendar")}
        className="flex cursor-pointer flex-col justify-between rounded-panel border border-hairline bg-surface p-6 text-left transition hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.offCalendar ?? "Calendar"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-emerald-400">
            Schedule
          </p>
        </div>
        <div className="my-6 text-center text-xs text-ink-muted">
          View your team&apos;s upcoming schedule.
        </div>
        <div className="text-center text-xs font-bold text-accent-bright">
          Open Calendar →
        </div>
      </button>

      <button
        type="button"
        onClick={() => setSection("budget")}
        className="flex cursor-pointer flex-col justify-between rounded-panel border border-hairline bg-surface p-6 text-left transition hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.offBudget ?? "Budget Overview"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-emerald-400">
            Finances
          </p>
        </div>
        <div className="my-6 text-center text-xs text-ink-muted">
          Current Budget &amp; Seasonal Spending
        </div>
        <div className="text-center text-xs font-bold text-accent-bright">
          Open Budget →
        </div>
      </button>

      <button
        type="button"
        onClick={() => setSection("career")}
        className="flex cursor-pointer flex-col justify-between rounded-panel border border-hairline bg-surface p-6 text-left transition hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.offCareer ?? "My Career"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-emerald-400">
            Trophies &amp; Records
          </p>
        </div>
        <div className="my-6 text-center text-xs text-ink-muted">
          Look back at what you&apos;ve achieved so far.
        </div>
        <div className="text-center text-xs font-bold text-accent-bright">
          Open My Career →
        </div>
      </button>

      <button
        type="button"
        onClick={() => setSection("market")}
        className="flex cursor-pointer flex-col justify-between rounded-panel border border-hairline bg-surface p-6 text-left transition hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.offMarket ?? "Manager Market"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-emerald-400">
            Available Jobs
          </p>
        </div>
        <div className="my-6 text-center text-xs text-ink-muted">
          Europe · Asia · N. America · S. America
        </div>
        <div className="text-center text-xs font-bold text-accent-bright">
          Open Market →
        </div>
      </button>

      <button
        type="button"
        onClick={() => setSection("stats")}
        className="flex cursor-pointer flex-col justify-between rounded-panel border border-hairline bg-surface p-6 text-left transition hover:border-accent hover:bg-elevated/40"
      >
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-ink">
            {t.offStats ?? "Player Stats"}
          </h3>
          <p className="mt-1 text-xs font-semibold text-emerald-400">
            No Stats Available
          </p>
        </div>
        <div className="my-6 text-center text-xs text-ink-muted">
          Statistics aren&apos;t available yet as no tournament has started.
        </div>
        <div className="text-center text-xs font-bold text-accent-bright">
          Open Player Stats →
        </div>
      </button>
    </div>
  );
}
