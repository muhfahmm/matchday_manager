import { useEffect, useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import type { CupCompetitionId } from "../../../competitionLogic/england/rulesLogic";
import type {
  EuropeanCompetitionId,
  EuropeanKnockoutDrawRound,
} from "../../../competitionLogic/europe/europeanScheduleLogic";
import type {
  CupDrawTeamRosterEntry,
  CupScheduleSelection,
} from "./cup_draw/cupDrawLogic";
import type {
  BackgroundLeagueRoster,
  FixtureItem,
} from "./fixtures/fixturesData";
import type { EuropeanQualificationEntries } from "../../../competitionLogic/europe/europeanSlotsLogic";
import { BackButton, HubGrid } from "../shared/HubCards";
import { ObjectivesView } from "./objectives/ObjectivesView";
import { StandingsTab } from "./standings/StandingsTab";
import { FixturesTab } from "./fixtures/FixturesTab";
import { CupDrawPage } from "./cup_draw/CupDrawPage";
import { ContinentalPlayoffDrawPage } from "./standings/ContinentalPlayoffDrawPage";
import { ContinentalKnockoutDrawPage } from "./standings/ContinentalKnockoutDrawPage";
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
  | "cup-draw"
  | "continental-draw"
  | "continental-knockout-draw";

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
  europeanQualificationEntries: EuropeanQualificationEntries | null;
  europeanTeamRosterLoading: boolean;
  europeanTeamRosterError: string | null;
  seasonFixtures: FixtureItem[];
  isSecondSeason: boolean;
  currentDate?: string;
  endOfSeasonDate?: string;
  onDateChange?: (date: string) => void;
  cupDrawTarget?: {
    competitionId: CupCompetitionId;
    roundNumber: number;
    cupName?: string;
  } | null;
  continentalPlayoffDrawTarget?: {
    competition: EuropeanCompetitionId;
    seasonYear: number;
  } | null;
  continentalKnockoutDrawTarget?: {
    competition: EuropeanCompetitionId;
    seasonYear: number;
    round: Exclude<EuropeanKnockoutDrawRound, "final">;
  } | null;
  cupScheduleTarget?: CupScheduleSelection | null;
  onOpenCupSchedule?: (selection: CupScheduleSelection) => void;
  onCloseCupDraw?: () => void;
  onCloseContinentalPlayoffDraw?: () => void;
  onCloseContinentalKnockoutDraw?: () => void;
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
  europeanQualificationEntries,
  europeanTeamRosterLoading,
  europeanTeamRosterError,
  seasonFixtures,
  isSecondSeason,
  currentDate,
  endOfSeasonDate,
  onDateChange,
  cupDrawTarget,
  continentalPlayoffDrawTarget,
  continentalKnockoutDrawTarget,
  cupScheduleTarget,
  onOpenCupSchedule,
  onCloseCupDraw,
  onCloseContinentalPlayoffDraw,
  onCloseContinentalKnockoutDraw,
}: OfficeTabProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [section, setSection] = useState<OfficeSection>(
    cupDrawTarget
      ? "cup-draw"
      : continentalPlayoffDrawTarget
        ? "continental-draw"
        : continentalKnockoutDrawTarget
          ? "continental-knockout-draw"
        : "hub"
  );

  useEffect(() => {
    if (cupDrawTarget) setSection("cup-draw");
    else if (continentalPlayoffDrawTarget) setSection("continental-draw");
    else if (continentalKnockoutDrawTarget) {
      setSection("continental-knockout-draw");
    }
    else if (cupScheduleTarget) setSection("calendar");
  }, [
    cupDrawTarget,
    continentalPlayoffDrawTarget,
    continentalKnockoutDrawTarget,
    cupScheduleTarget,
  ]);

  if (section !== "hub") {
    return (
      <div
        className={`laptop-compact-stack flex flex-col gap-3 ${
          section === "cup-draw" ||
          section === "continental-draw" ||
          section === "continental-knockout-draw" ||
          section === "calendar"
            ? "h-full min-h-0"
            : ""
        }`}
      >
        <BackButton
          label={t.office ?? "Office"}
          onClick={() => {
            setSection("hub");
            if (section === "cup-draw") onCloseCupDraw?.();
            if (section === "continental-draw") {
              onCloseContinentalPlayoffDraw?.();
            }
            if (section === "continental-knockout-draw") {
              onCloseContinentalKnockoutDraw?.();
            }
          }}
        />
        {section === "objectives" && <ObjectivesView />}
        {section === "standings" && (
          <StandingsTab
            careerTeams={careerTeams}
            careerTeamsLoading={careerTeamsLoading}
            careerTeamsError={careerTeamsError}
            europeanTeamRoster={europeanTeamRoster}
            europeanQualificationEntries={europeanQualificationEntries}
            europeanTeamRosterLoading={europeanTeamRosterLoading}
            europeanTeamRosterError={europeanTeamRosterError}
            userFixtures={seasonFixtures}
            team={team}
            currentDate={currentDate}
            isSecondSeason={isSecondSeason}
            saveId={saveId}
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
              cupDrawTarget.competitionId === "ucl_qualifying"
                ? europeanTeamRoster
                : cupTeamRoster
            }
            onSelectMatch={onOpenCupSchedule}
          />
        )}
        {section === "continental-draw" &&
          continentalPlayoffDrawTarget && (
            <ContinentalPlayoffDrawPage
              key={`${continentalPlayoffDrawTarget.competition}-${continentalPlayoffDrawTarget.seasonYear}`}
              competition={continentalPlayoffDrawTarget.competition}
              seasonYear={continentalPlayoffDrawTarget.seasonYear}
              currentDate={currentDate ?? "2026-07-01"}
              userClubName={team?.club_name}
              teamRoster={europeanTeamRoster}
            />
          )}
        {section === "continental-knockout-draw" &&
          continentalKnockoutDrawTarget && (
            <ContinentalKnockoutDrawPage
              key={`${continentalKnockoutDrawTarget.competition}-${continentalKnockoutDrawTarget.seasonYear}-${continentalKnockoutDrawTarget.round}`}
              competition={continentalKnockoutDrawTarget.competition}
              seasonYear={continentalKnockoutDrawTarget.seasonYear}
              round={continentalKnockoutDrawTarget.round}
              currentDate={currentDate ?? "2026-07-01"}
              userClubName={team?.club_name}
              teamRoster={europeanTeamRoster}
            />
          )}
        {section === "calendar" && (
          <FixturesTab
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
    );
  }

  return (
    <HubGrid<
      Exclude<OfficeSection, "hub" | "cup-draw" | "continental-draw">
    >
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
