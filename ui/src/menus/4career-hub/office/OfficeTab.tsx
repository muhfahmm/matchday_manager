import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "../../../i18n/useTranslation";
import type { TeamOption } from "../../../menus/2team-picker/TeamPickerScreen";
import type { PlayerRow } from "../home/HomeTab";
import type { CupCompetitionId } from "../../../competitionLogic/england/rulesLogic";
import type {
  EuropeanCompetitionId,
  EuropeanKnockoutDrawRound,
} from "../../../competitionLogic/europe/europeanScheduleLogic";
import type {
  CupDrawMatch,
  CupDrawTeamRosterEntry,
  CupScheduleSelection,
} from "./cup_draw/cupDrawLogic";
import type {
  BackgroundLeagueRoster,
  FixtureItem,
} from "./fixtures/fixturesData";
import {
  getUserResultsVersion,
  getSeasonStartYear,
  withRecordedFixtureResults,
} from "./fixtures/fixturesData";
import type { EuropeanQualificationEntries } from "../../../competitionLogic/europe/europeanSlotsLogic";
import { processCalendar } from "../../../backend/rustBackend";
import { getCareerStorageRevision } from "../careerStorage";
import {
  getOfficeRequest,
  getOfficeRequestObjectId,
} from "./officeRequestCache";
import { BackButton, HubGrid } from "../shared/HubCards";
import { ObjectivesView } from "./objectives/ObjectivesView";
import { calculateObjectivesOverview } from "./objectives/objectivesLogic";
import { getLeagueStandings } from "./standings/shared/standingsData";
import { StandingsTab } from "./standings/league/StandingsTab";
import { FixturesTab } from "./fixtures/FixturesTab";
import { CupDrawPage } from "./cup_draw/CupDrawPage";
import { ContinentalPlayoffDrawPage } from "./standings/continental/ContinentalPlayoffDrawPage";
import { ContinentalKnockoutDrawPage } from "./standings/continental/ContinentalKnockoutDrawPage";
import { EuropeanLeaguePhaseDrawPage } from "./standings/continental/EuropeanLeaguePhaseDrawPage";
import { BudgetOverviewView } from "./budget_overview/BudgetOverviewView";
import { MyCareerView } from "./my_career/MyCareerView";
import { ManagerMarketView } from "./manager_market/ManagerMarketView";
import { PlayerStatsView } from "./player_stats/PlayerStatsView";
import { LeagueCoefficientsView } from "./league_coefficients/LeagueCoefficientsView";
import type { DebugSkipProgress } from "../debug/skipProgress";

type OfficeSection =
  | "hub"
  | "objectives"
  | "standings"
  | "calendar"
  | "budget"
  | "career"
  | "market"
  | "stats"
  | "coefficients"
  | "cup-draw"
  | "continental-draw"
  | "continental-knockout-draw"
  | "european-league-phase-draw";

interface OfficeTabProps {
  saveId: string;
  careerStartDate: string;
  careerTeams: TeamOption[];
  allLeagueTeams: TeamOption[];
  allLeagueTeamsLoading: boolean;
  allLeagueTeamsError: string | null;
  careerTeamsLoading: boolean;
  careerTeamsError: string | null;
  team?: TeamOption | null;
  leagueTeams?: string[];
  backgroundLeagueRosters: BackgroundLeagueRoster[];
  cupTeamRoster: CupDrawTeamRosterEntry[];
  europeanTeamRoster: CupDrawTeamRosterEntry[];
  europeanQualificationEntries: EuropeanQualificationEntries | null;
  europeanTeamRosterLoading: boolean;
  europeanTeamRosterError: string | null;
  seasonFixtures: FixtureItem[];
  players: PlayerRow[];
  worldPlayers: (PlayerRow & { club_id?: string })[];
  playersLoading: boolean;
  playersError: string | null;
  playerStatsSaveError: string | null;
  highFatiguePlayerCount: number;
  isSecondSeason: boolean;
  seasonYear: number;
  currentDate?: string;
  endOfSeasonDate?: string;
  onDateChange?: (date: string) => void;
  onDebugSkipToEndSeason: () => void;
  onCancelDebugSkip: () => void;
  debugSkipInProgress: boolean;
  debugSkipProgress: DebugSkipProgress | null;
  debugSkipError: string | null;
  cupDrawTarget?: {
    competitionId: CupCompetitionId;
    seasonYear: number;
    roundNumber: number;
    cupName?: string;
    precomputedMatches?: CupDrawMatch[];
    additionalQualificationDraws?: {
      competitionId: CupCompetitionId;
      matches: CupDrawMatch[];
    }[];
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
  europeanLeaguePhaseDrawTarget?: {
    seasonYear: number;
    drawDate: string;
  } | null;
  cupScheduleTarget?: CupScheduleSelection | null;
  onOpenCupSchedule?: (selection: CupScheduleSelection) => void;
  onNavigateCareerTab?: (tab: "transfers") => void;
  onOpenSquadSection?: (section: "squad_hub" | "team_management") => void;
  onOpenPlayerStats?: () => void | (() => void);
  onCloseCupDraw?: () => void;
  onCloseContinentalPlayoffDraw?: () => void;
  onCloseContinentalKnockoutDraw?: () => void;
  onCloseEuropeanLeaguePhaseDraw?: () => void;
}

export function OfficeTab({
  saveId,
  careerStartDate,
  careerTeams,
  allLeagueTeams,
  allLeagueTeamsLoading,
  allLeagueTeamsError,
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
  players,
  worldPlayers,
  playersLoading,
  playersError,
  playerStatsSaveError,
  highFatiguePlayerCount,
  isSecondSeason,
  seasonYear,
  currentDate,
  endOfSeasonDate,
  onDateChange,
  onDebugSkipToEndSeason,
  onCancelDebugSkip,
  debugSkipInProgress,
  debugSkipProgress,
  debugSkipError,
  cupDrawTarget,
  continentalPlayoffDrawTarget,
  continentalKnockoutDrawTarget,
  europeanLeaguePhaseDrawTarget,
  cupScheduleTarget,
  onOpenCupSchedule,
  onNavigateCareerTab,
  onOpenSquadSection,
  onOpenPlayerStats,
  onCloseCupDraw,
  onCloseContinentalPlayoffDraw,
  onCloseContinentalKnockoutDraw,
  onCloseEuropeanLeaguePhaseDraw,
}: OfficeTabProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const saveRevision = getCareerStorageRevision(saveId) ?? 0;
  const seasonStartYear = getSeasonStartYear(
    currentDate ?? careerStartDate
  );
  useEffect(() => {
    if (debugSkipInProgress) return;
    if (currentDate && seasonFixtures.length > 0) {
      const fixtures = withRecordedFixtureResults(
        seasonFixtures,
        getUserResultsVersion()
      );
      void getOfficeRequest(
        saveId,
        saveRevision,
        `process-calendar:${currentDate}:${getOfficeRequestObjectId(fixtures)}`,
        () => processCalendar({ currentDate, fixtures })
      ).catch((error: unknown) => {
        console.error("Could not prefetch Office calendar data.", error);
      });
    }

    const getSeasonMovements = window.matchdayApi?.getSeasonMovements;
    if (getSeasonMovements) {
      void getOfficeRequest(
        saveId,
        saveRevision,
        `season-movements:${seasonStartYear - 1}`,
        () => getSeasonMovements({ saveId, seasonYear: seasonStartYear - 1 })
      ).catch((error: unknown) => {
        console.error("Could not prefetch Office season movements.", error);
      });
    }
  }, [
    currentDate,
    saveId,
    saveRevision,
    seasonFixtures,
    seasonStartYear,
    debugSkipInProgress,
  ]);
  const objectivesOverview = useMemo(
    () =>
      calculateObjectivesOverview(
        team,
        getLeagueStandings(leagueTeams ?? [], team?.league ?? ""),
        seasonFixtures,
        currentDate ?? `${seasonYear}-07-01`,
        endOfSeasonDate ?? `${seasonYear + 1}-06-30`
      ),
    [
      currentDate,
      endOfSeasonDate,
      leagueTeams,
      seasonFixtures,
      seasonYear,
      team,
    ]
  );
  const [section, setSection] = useState<OfficeSection>(
    cupDrawTarget
      ? "cup-draw"
      : continentalPlayoffDrawTarget
        ? "continental-draw"
        : continentalKnockoutDrawTarget
          ? "continental-knockout-draw"
        : europeanLeaguePhaseDrawTarget
          ? "european-league-phase-draw"
        : "hub"
  );

  useEffect(() => {
    if (cupDrawTarget) setSection("cup-draw");
    else if (continentalPlayoffDrawTarget) setSection("continental-draw");
    else if (continentalKnockoutDrawTarget) {
      setSection("continental-knockout-draw");
    }
    else if (europeanLeaguePhaseDrawTarget) {
      setSection("european-league-phase-draw");
    }
    else if (cupScheduleTarget) setSection("calendar");
  }, [
    cupDrawTarget,
    continentalPlayoffDrawTarget,
    continentalKnockoutDrawTarget,
    europeanLeaguePhaseDrawTarget,
    cupScheduleTarget,
  ]);
  useEffect(() => {
    if (section !== "stats") return;
    return onOpenPlayerStats?.();
  }, [onOpenPlayerStats, section]);

  if (section !== "hub") {
    return (
      <div
        className={`laptop-compact-stack flex flex-col gap-3 ${
          section === "cup-draw" ||
          section === "continental-draw" ||
          section === "continental-knockout-draw" ||
          section === "european-league-phase-draw" ||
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
            if (section === "european-league-phase-draw") {
              onCloseEuropeanLeaguePhaseDraw?.();
            }
          }}
        />
        {section === "objectives" && (
          <ObjectivesView
            hasTeam={Boolean(team)}
            overview={objectivesOverview}
            highFatiguePlayerCount={highFatiguePlayerCount}
          />
        )}
        {section === "standings" && (
          <StandingsTab
            careerTeams={careerTeams}
            allLeagueTeams={allLeagueTeams}
            allLeagueTeamsLoading={allLeagueTeamsLoading}
            allLeagueTeamsError={allLeagueTeamsError}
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
            careerStartDate={careerStartDate}
            onNavigateCareerTab={onNavigateCareerTab}
            onOpenSquadSection={onOpenSquadSection}
            onNavigateOfficeSection={(target) => setSection(target)}
          />
        )}
        {section === "budget" && (
          <BudgetOverviewView
            saveId={saveId}
            team={team}
            players={players}
            playersLoading={playersLoading}
            playersError={playersError}
            currentDate={currentDate ?? `${seasonYear}-07-01`}
            seasonYear={seasonYear}
          />
        )}
        {section === "career" && (
          <MyCareerView
            saveId={saveId}
            seasonYear={seasonYear}
            currentDate={currentDate ?? `${seasonYear}-07-01`}
            endOfSeasonDate={endOfSeasonDate ?? `${seasonYear + 1}-06-30`}
            team={team}
            leagueTeams={leagueTeams ?? []}
            fixtures={seasonFixtures}
          />
        )}
        {section === "market" && (
          <ManagerMarketView
            saveId={saveId}
            seasonYear={seasonYear}
            currentDate={currentDate ?? `${seasonYear}-07-01`}
            careerTeams={careerTeams}
            allLeagueTeams={allLeagueTeams}
            currentTeam={team}
            fixtures={seasonFixtures}
          />
        )}
        {section === "stats" && (
          <PlayerStatsView
            saveId={saveId}
            seasonYear={seasonYear}
            team={team}
            players={players}
            playersLoading={playersLoading}
            playersError={playersError}
            saveError={playerStatsSaveError}
          />
        )}
        {section === "coefficients" && (
          <LeagueCoefficientsView
            saveId={saveId}
            seasonYear={seasonYear}
            isSeasonComplete={Boolean(
              currentDate &&
                endOfSeasonDate &&
                currentDate >= endOfSeasonDate
            )}
            teams={allLeagueTeams}
            europeanRoster={europeanTeamRoster}
            qualificationEntries={europeanQualificationEntries}
          />
        )}
        {section === "cup-draw" && cupDrawTarget && (
          <CupDrawPage
            key={`${cupDrawTarget.seasonYear}-${cupDrawTarget.competitionId}-${cupDrawTarget.roundNumber}`}
            initialCupId={cupDrawTarget.competitionId}
            seasonYear={cupDrawTarget.seasonYear}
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
            precomputedMatches={cupDrawTarget.precomputedMatches}
            additionalQualificationDraws={
              cupDrawTarget.additionalQualificationDraws
            }
            teamRoster={
              cupDrawTarget.competitionId === "ucl_qualifying" ||
              cupDrawTarget.competitionId === "uel_qualifying" ||
              cupDrawTarget.competitionId === "uecl_qualifying"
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
            saveId={saveId}
            seasonFixtures={seasonFixtures}
            players={players}
            worldPlayers={worldPlayers}
            allLeagueTeams={allLeagueTeams}
            team={team}
            leagueTeams={leagueTeams}
            backgroundLeagueRosters={backgroundLeagueRosters}
            cupTeamRoster={cupTeamRoster}
            europeanTeamRoster={europeanTeamRoster}
            europeanQualificationEntries={europeanQualificationEntries}
            isSecondSeason={isSecondSeason}
            currentDate={currentDate}
            endOfSeasonDate={endOfSeasonDate}
            onDateChange={onDateChange}
            onDebugSkipToEndSeason={onDebugSkipToEndSeason}
            onCancelDebugSkip={onCancelDebugSkip}
            debugSkipInProgress={debugSkipInProgress}
            debugSkipProgress={debugSkipProgress}
            debugSkipError={debugSkipError}
            cupScheduleTarget={cupScheduleTarget}
          />
        )}
        {section === "european-league-phase-draw" &&
          europeanLeaguePhaseDrawTarget && (
            <EuropeanLeaguePhaseDrawPage
              seasonYear={europeanLeaguePhaseDrawTarget.seasonYear}
              drawDate={europeanLeaguePhaseDrawTarget.drawDate}
              teamRoster={europeanTeamRoster}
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
          value: team
            ? `${objectivesOverview.completedObjectives} / ${objectivesOverview.objectives.length}`
            : "—",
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
        {
          id: "coefficients",
          title: t.offCoefficients ?? "League Coefficients",
          tag: t.europeanRankings ?? "European Rankings",
          desc:
            t.coefficientsCardDesc ??
            "Track the rolling five-season association coefficients.",
          action: t.openCoefficients ?? "Open Coefficients",
        },
      ]}
    />
  );
}
