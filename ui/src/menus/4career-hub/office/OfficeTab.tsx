import { useEffect, useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import type { CupCompetitionId } from "../../../competitionLogic/england/rulesLogic";
import type { EuropeanCompetitionId } from "../../../competitionLogic/europe/europeanScheduleLogic";
import type {
  CupDrawTeamRosterEntry,
  CupScheduleSelection,
} from "./cup_draw/cupDrawLogic";
import type { BackgroundLeagueRoster } from "./fixtures/fixturesData";
import { BackButton, HubGrid } from "../shared/HubCards";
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
  saveId: string;
  careerTeams: {
    country: string;
    league: string;
    tier: number;
    club_name: string;
  }[];
  careerTeamsLoading: boolean;
  careerTeamsError: string | null;
  team?: {
    country?: string;
    club_name?: string;
    league?: string;
    cup_competitions?: string;
    stadium_name?: string;
    ucl?: boolean;
    uel?: boolean;
    uecl?: boolean;
  } | null;
  leagueTeams?: string[];
  backgroundLeagueRosters: BackgroundLeagueRoster[];
  cupTeamRoster: CupDrawTeamRosterEntry[];
  europeanTeamRoster: CupDrawTeamRosterEntry[];
  isSecondSeason: boolean;
  currentDate?: string;
  endOfSeasonDate?: string;
  onDateChange?: (date: string) => void;
  cupDrawTarget?: {
    competitionId: CupCompetitionId;
    roundNumber: number;
    cupName?: string;
  } | null;
  europeanDrawTarget?: EuropeanCompetitionId | null;
  europeanDrawTargetStage?:
    | "playoff"
    | "round_of_16"
    | "quarter_final"
    | "semi_final";
  cupScheduleTarget?: CupScheduleSelection | null;
  onOpenCupSchedule?: (selection: CupScheduleSelection) => void;
  onCloseCupDraw?: () => void;
  onCloseEuropeanDraw?: () => void;
}

export function OfficeTab({
  saveId,
  careerTeams,
  careerTeamsLoading,
  careerTeamsError,
  team,
  leagueTeams,
  backgroundLeagueRosters,
  cupTeamRoster,
  europeanTeamRoster,
  isSecondSeason,
  currentDate,
  endOfSeasonDate,
  onDateChange,
  cupDrawTarget,
  europeanDrawTarget,
  europeanDrawTargetStage = "playoff",
  cupScheduleTarget,
  onOpenCupSchedule,
  onCloseCupDraw,
  onCloseEuropeanDraw,
}: OfficeTabProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [section, setSection] = useState<OfficeSection>(
    cupDrawTarget
      ? "cup-draw"
      : europeanDrawTarget
        ? "standings"
        : "hub"
  );

  useEffect(() => {
    if (cupDrawTarget) setSection("cup-draw");
    else if (europeanDrawTarget) setSection("standings");
    else if (cupScheduleTarget) setSection("calendar");
  }, [cupDrawTarget, cupScheduleTarget, europeanDrawTarget]);

  if (section !== "hub") {
    return (
      <div className="laptop-compact-stack flex h-full min-h-0 flex-col gap-3">
        <BackButton
          label={t.office ?? "Office"}
          onClick={() => {
            setSection("hub");
            if (section === "cup-draw") onCloseCupDraw?.();
            if (section === "standings" && europeanDrawTarget) {
              onCloseEuropeanDraw?.();
            }
          }}
        />
        <div
          className={`flex min-h-0 flex-1 flex-col ${
            section === "cup-draw" || section === "calendar"
              ? "overflow-hidden"
              : "overflow-y-auto"
          }`}
        >
          {section === "objectives" && <ObjectivesView />}
          {section === "standings" && (
            <StandingsTab
              careerTeams={careerTeams}
              careerTeamsLoading={careerTeamsLoading}
              careerTeamsError={careerTeamsError}
              team={team}
              currentDate={currentDate}
              isSecondSeason={isSecondSeason}
              europeanTeamRoster={europeanTeamRoster}
              saveId={saveId}
              europeanDrawTarget={europeanDrawTarget}
              europeanDrawTargetStage={europeanDrawTargetStage}
            />
          )}
          {section === "budget" && <BudgetOverviewView />}
          {section === "career" && (
            <MyCareerView
              saveId={saveId}
              currentClub={team?.club_name ?? "Club"}
              currentLeague={team?.league ?? "League"}
              currentDate={currentDate ?? "2026-07-01"}
            />
          )}
          {section === "market" && <ManagerMarketView />}
          {section === "stats" && <PlayerStatsView />}
          {section === "cup-draw" && cupDrawTarget && (
            <CupDrawPage
              key={`${cupDrawTarget.competitionId}-${cupDrawTarget.roundNumber}`}
              initialCupId={cupDrawTarget.competitionId}
              initialRoundNumber={cupDrawTarget.roundNumber}
              cupName={
                cupDrawTarget.cupName ??
                team?.cup_competitions
                  ?.split(/[|,]/)
                  .find(
                    (cup) =>
                      !/champions|europa|conference|continental|ucl|uel/i.test(
                        cup
                      )
                  )
                  ?.trim()
              }
              userClubName={team?.club_name}
              teamRoster={
                cupDrawTarget.competitionId.endsWith("_qualifying")
                  ? europeanTeamRoster
                  : cupTeamRoster
              }
              onSelectMatch={onOpenCupSchedule}
            />
          )}
          {section === "calendar" && (
            <FixturesTab
              saveId={saveId}
              key={cupScheduleTarget?.matchId ?? "calendar"}
              team={team}
              leagueTeams={leagueTeams}
              backgroundLeagueRosters={backgroundLeagueRosters}
              cupTeamRoster={cupTeamRoster}
              europeanTeamRoster={europeanTeamRoster}
              isSecondSeason={isSecondSeason}
              currentDate={currentDate}
              endOfSeasonDate={endOfSeasonDate}
              onDateChange={onDateChange}
              cupScheduleTarget={cupScheduleTarget}
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <HubGrid<Exclude<OfficeSection, "hub" | "cup-draw">>
      onOpen={setSection}
      cards={[
        {
          id: "objectives",
          title: t.offObjectives ?? "Objectives",
          tag: team?.club_name ?? "Club",
          desc: t.shortTerm ?? "Short Term",
          action: t.openObjectives ?? "Open Objectives",
          value: "0 / 3",
        },
        {
          id: "standings",
          title: t.offStandings ?? "Standings",
          tag: team?.league ?? "Premier League",
          desc: t.leagueContinentalCup ?? "League, Continental & Cup Brackets",
          action: t.openStandings ?? "Open Standings",
        },
        {
          id: "calendar",
          title: t.offCalendar ?? "Calendar",
          tag: t.schedule ?? "Schedule",
          desc: t.upcomingSchedule ?? "View your team's upcoming schedule.",
          action: t.openCalendar ?? "Open Calendar",
          wide: true,
        },
        {
          id: "budget",
          title: t.offBudget ?? "Budget Overview",
          tag: t.finances ?? "Finances",
          desc: t.currentBudgetSeason ?? "Current Budget & Seasonal Spending",
          action: t.openBudget ?? "Open Budget",
        },
        {
          id: "career",
          title: t.offCareer ?? "My Career",
          tag: t.trophiesRecords ?? "Trophies & Records",
          desc: t.lookBackCareer ?? "Look back at what you've achieved so far.",
          action: t.openCareer ?? "Open My Career",
        },
        {
          id: "market",
          title: t.offMarket ?? "Manager Market",
          tag: t.availableJobs ?? "Available Jobs",
          desc: "Europe, Asia, N. America, S. America",
          action: t.openMarket ?? "Open Market",
        },
        {
          id: "stats",
          title: t.offStats ?? "Player Stats",
          tag: t.noStatsAvailable ?? "No Stats Available",
          desc:
            t.statsUnavailableShort ??
            "Statistics aren't available yet as no tournament has started.",
          action: t.openPlayerStats ?? "Open Player Stats",
        },
      ]}
    />
  );
}
