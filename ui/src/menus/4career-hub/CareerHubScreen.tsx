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
  areAllLeaguePlayoffsComplete,
  rebuildBackgroundLeagueStandingsThroughDate,
  getLeaguePlayoffFixtures,
  getSeasonEndDate,
  getSeasonStartYear,
  simulateBackgroundLeagueMatchesForDate,
  simulateBackgroundLeaguePlayoffMatchesForDate,
  simulateLeaguePlayoffsThroughDate,
  ensureLeaguePlayoffsCompleteThroughDate,
  rebuildLeagueStandingsFromResults,
  recordFixtureResult,
  resetCareerMatchData,
  simulateOtherPlayoffMatchesForDate,
  simulateOtherMatchesForDate,
  PLAYOFF_FIXTURES_UPDATED_EVENT,
  type BackgroundLeagueRoster,
} from "./office/fixtures/fixturesData";
import { getLeagueStandings } from "./office/standings/standingsData";
import { simulateSkippedMatch } from "./office/fixtures/skipMatchSim";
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

function formatBudget(amount: number): string {
  if (amount >= 1_000_000) {
    return `€${(amount / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  return `€${amount.toLocaleString()}`;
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
  const [drawRevision, setDrawRevision] = useState(0);
  const [standingsRevision, setStandingsRevision] = useState(0);
  const [seasonTransitionError, setSeasonTransitionError] = useState<string | null>(null);
  const [seasonTransitioning, setSeasonTransitioning] = useState(false);
  const seasonTransitionInProgress = useRef(false);
  const [cupDrawTarget, setCupDrawTarget] = useState<{
    competitionId: EnglandCupId;
    roundNumber: number;
  } | null>(null);
  const [cupScheduleTarget, setCupScheduleTarget] =
    useState<CupScheduleSelection | null>(null);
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
  const seasonFixtures = useMemo(
    () =>
      generateLeagueFixtures(
        careerTeam.club_name,
        careerTeam.league,
        careerTeam.cup_competitions,
        careerTeam.stadium_name,
        currentLeagueTeams,
        seasonYear
      ),
    [
      careerTeam.club_name,
      careerTeam.league,
      careerTeam.cup_competitions,
      careerTeam.stadium_name,
      currentLeagueTeams,
      seasonYear,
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
      currentDate < endOfSeasonDate
        ? cupDrawEvents.find(
            (event) =>
              event.date <= currentDate && !isCupDrawCompleted(event)
          ) ?? null
        : null,
    [cupDrawEvents, currentDate, drawRevision, endOfSeasonDate]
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
    !hasUnplayedSeasonFixtures &&
    isPlayoffComplete &&
    (!todayFixture || todayFixture.status === "played");
  if (currentDate >= endOfSeasonDate) {
    console.log("End season readiness", {
      currentDate,
      endOfSeasonDate,
      todayCupDraw: Boolean(todayCupDraw),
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

  const handleContinue = () => {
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
    if (isCompletedCupDrawPage) {
      setCupDrawTarget(null);
      setCupScheduleTarget(null);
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
              <span className="font-bold text-accent-bright">
                {seasonYear}/{String(seasonYear + 1).slice(-2)} · Week 1
              </span>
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
            disabled={
              isActiveCupDrawPage ||
              seasonTransitioning ||
              (isEndSeasonAvailable && careerTeams.length === 0)
            }
            onClick={
              isEndSeasonAvailable
                ? handleEndSeason
                : todayCupDraw
                ? handleCupDraw
                : isCompletedCupDrawPage
                  ? handleContinue
                  : isMatchday
                    ? () => setInMatch(true)
                    : handleContinue
            }
            className={`cursor-pointer rounded-menu border px-7 py-2.5 text-sm font-extrabold uppercase tracking-wide text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
              isEndSeasonAvailable
                ? "border-amber-500 bg-amber-600 hover:border-amber-400 hover:bg-amber-500"
                : todayCupDraw
                ? "border-cyan-500 bg-cyan-600 hover:border-cyan-400 hover:bg-cyan-500"
                : isMatchday && !isCompletedCupDrawPage
                ? "border-emerald-500 bg-emerald-600 hover:border-emerald-400 hover:bg-emerald-500"
                : "border-accent bg-accent hover:border-accent-bright hover:bg-accent-bright"
            }`}
          >
            {isEndSeasonAvailable
              ? dict.endSeasonButton ?? "End Season"
              : todayCupDraw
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
              currentDate={currentDate}
              endOfSeasonDate={endOfSeasonDate}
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
