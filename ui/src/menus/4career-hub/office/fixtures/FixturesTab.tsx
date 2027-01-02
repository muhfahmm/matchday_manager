// FixturesTab.tsx
import { useState, useMemo, useEffect } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import {
  getSeasonEndDate,
  getSeasonStartYear,
  getUserResultsVersion,
  fixtureRequiresPenaltyShootout,
  normalizeFixtureClubName,
  withRecordedFixtureResults,
  recordFixtureResult,
  getContinentalKnockoutRoundWinners,
  getContinentalPlayoffRoundWinners,
  syncEuropeanMatchesThroughDate,
  simulateBackgroundLeagueMatchesForDate,
  simulateBackgroundLeaguePlayoffMatchesForDate,
  simulateEuropeanPlayoffMatchesThroughDate,
  simulateEuropeanKnockoutMatchesThroughDate,
  simulateOtherPlayoffMatchesForDate,
  simulateOtherMatchesForDate,
  type BackgroundLeagueRoster,
  type FixtureComp,
  type FixtureItem,
  type FixtureStatus,
} from "./fixturesData";
import { simulateSkippedMatch } from "./skipMatchSim";
import { persistPlayerMatchRecord } from "../player_stats/playerStatsLogic";
import { usePlayerMatchRecords } from "../player_stats/usePlayerMatchRecords";
import type { PlayerRow } from "../../home/HomeTab";
import type { TeamOption } from "../../../2team-picker/TeamPickerScreen";
import type { MatchSimulationHealthContext } from "./skipMatchSim";
import { measureSync } from "./perfMetrics";
import {
  getEuropeanKnockoutDrawDate,
  getEuropeanCompetitionId,
  getEuropeanPlayoffDrawDate,
  type EuropeanCompetitionId,
  type EuropeanKnockoutDrawRound,
} from "../../../../competitionLogic/europe/europeanScheduleLogic";
import {
  CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
  getStoredContinentalPlayoffDraw,
  performContinentalPlayoffDraw,
} from "../standings/continental/continentalPlayoffBracketLogic";
import {
  CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT,
  getContinentalRoundOf16DrawTeams,
  getStoredContinentalKnockoutDraw,
  performContinentalKnockoutDraw,
  performContinentalRoundOf16Draw,
} from "../standings/continental/continentalKnockoutDrawLogic";
import { getContinentalStandings } from "../standings/shared/standingsData";
import { processCalendar } from "../../../../backend/rustBackend";
import { getCareerStorageRevision } from "../../careerStorage";
import {
  getOfficeRequest,
  getOfficeRequestObjectId,
} from "../officeRequestCache";
import type { EuropeanQualificationEntries } from "../../../../competitionLogic/europe/europeanSlotsLogic";
import {
  EUROPEAN_LEAGUE_PHASE_DRAW_UPDATED_EVENT,
} from "../../../../competitionLogic/europe/europeanLeaguePhaseLogic";
import { FixtureBriefingModal, MatchReportModal, MatchweeksView } from "./FixturesModals";
import { FixturesCalendarGrid } from "./FixturesCalendarGrid";
import { getEuropeanLeaguePhaseDrawEvent } from "./europeanLeaguePhaseDrawSchedule";
import { SkipToDateModal } from "./SkipToDateModal";
import { SkipCupDrawingModal } from "../cup_draw/SkipCupDrawingModal";
import { usePlayerInjuries } from "../../squad/logic/injuries_logic/usePlayerInjuries";
import { usePlayerStamina } from "../../squad/logic/stamina_logic";
import { SkipToEndSeasonButton } from "../../debug/SkipToEndSeasonButton";
import type { DebugSkipProgress } from "../../debug/skipProgress";
import {
  CUP_DRAW_AUTO_SKIP_UPDATED_EVENT,
  CUP_DRAW_UPDATED_EVENT,
  getCupDrawCalendarEvents,
  getEuropeanQualificationDrawCalendarEvents,
  getCupDrawAutoSkipCompetitions,
  isEuropeanDrawAutoEnabled,
  getCupRoundParticipants,
  isCupDrawCompleted,
  performCupDraw,
  settleCupMatchesBeforeDate,
  setCupDrawAutoSkipCompetitions,
  type CupDrawTeamRosterEntry,
  type CupScheduleSelection,
  type AutoSkipDrawCompetitionId,
} from "../cup_draw/cupDrawLogic";

type FixturesSubTab = "all" | "league" | "cup" | "results" | "congestion";

interface FixturesTabProps {
  saveId: string;
  seasonFixtures: FixtureItem[];
  players: PlayerRow[];
  worldPlayers: (PlayerRow & { club_id?: string })[];
  allLeagueTeams: TeamOption[];
  team?: {
    id?: string;
    country?: string;
    name?: string;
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
  isSecondSeason: boolean;
  currentDate?: string;
  endOfSeasonDate?: string;
  onDateChange?: (date: string) => void;
  onDebugSkipToEndSeason: () => void;
  onCancelDebugSkip: () => void;
  debugSkipInProgress: boolean;
  debugSkipProgress: DebugSkipProgress | null;
  debugSkipError: string | null;
  cupScheduleTarget?: CupScheduleSelection | null;
}

function conductEuropeanKnockoutDraw(
  event: {
    competition: EuropeanCompetitionId;
    round: EuropeanKnockoutDrawRound;
  },
  currentDate: string,
  europeanTeamRoster: CupDrawTeamRosterEntry[]
): void {
  const seasonYear = getSeasonStartYear(currentDate);
  const teams = europeanTeamRoster.map((club) => ({
    club_name: club.club_name,
    ucl: club.ucl === true,
    uel: club.uel === true,
    uecl: club.uecl === true,
  }));
  const rows = getContinentalStandings(event.competition, teams);

  if (event.round === "round_of_16") {
    const playoffWinnerRows = getContinentalPlayoffRoundWinners(
      event.competition,
      seasonYear
    ).flatMap((winner) => {
      const row = rows.find(
        (standing) =>
          normalizeFixtureClubName(standing.club) ===
          normalizeFixtureClubName(winner.club)
      );
      return row ? [row] : [];
    });
    const { seededTeams, unseededTeams } =
      getContinentalRoundOf16DrawTeams(rows, playoffWinnerRows);
    performContinentalRoundOf16Draw(
      event.competition,
      seasonYear,
      currentDate,
      seededTeams,
      unseededTeams
    );
    return;
  }

  const previousRound =
    event.round === "quarter_final" ? "round_of_16" : "quarter_final";
  performContinentalKnockoutDraw(
    event.competition,
    seasonYear,
    event.round,
    currentDate,
    getContinentalKnockoutRoundWinners(
      event.competition,
      seasonYear,
      previousRound
    )
  );
}

export function FixturesTab({
  saveId,
  seasonFixtures,
  players,
  worldPlayers,
  allLeagueTeams,
  team,
  leagueTeams,
  backgroundLeagueRosters,
  cupTeamRoster,
  europeanTeamRoster,
  europeanQualificationEntries,
  isSecondSeason,
  currentDate: controlledDate,
  endOfSeasonDate: controlledEndOfSeasonDate,
  onDateChange,
  onDebugSkipToEndSeason,
  onCancelDebugSkip,
  debugSkipInProgress,
  debugSkipProgress,
  debugSkipError,
  cupScheduleTarget,
}: FixturesTabProps) {
  const t = useTranslation("career-hub");
  const { records: playerMatchRecords } = usePlayerMatchRecords(saveId);
  const [subTab, setSubTab] = useState<FixturesSubTab>("all");
  const [compFilter, setCompFilter] = useState<"all" | FixtureComp>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | FixtureStatus>("all");
  const [myClubOnly, setMyClubOnly] = useState(true);
  const [search, setSearch] = useState("");
  const [rotateIds, setRotateIds] = useState<Record<string, boolean>>({});
  const [briefingFixture, setBriefingFixture] = useState<FixtureItem | null>(null);
  const [reportFixture, setReportFixture] = useState<FixtureItem | null>(null);
  const [showMatchweeks, setShowMatchweeks] = useState(false);
  const [showSkipDrawing, setShowSkipDrawing] = useState(false);
  const [localDate, setLocalDate] = useState("2026-07-01");
  const [resultsVersion, setResultsVersion] = useState(0);
  const [drawVersion, setDrawVersion] = useState(0);
  const [autoSkipVersion, setAutoSkipVersion] = useState(0);
  const [skippingTo, setSkippingTo] = useState<string | null>(null);
  const [calendarFocusDate, setCalendarFocusDate] = useState<string | undefined>();
  const [calendarRetryVersion, setCalendarRetryVersion] = useState(0);
  const [processedCalendar, setProcessedCalendar] = useState<{
    scope: string;
    sourceFixtures: FixtureItem[];
    fixtures: FixtureItem[];
  } | null>(null);
  const [calendarError, setCalendarError] = useState<string | null>(null);
  const currentDate = controlledDate ?? localDate;
  const {
    worldState: injuryWorldState,
    updateWorldState: updateInjuryWorldState,
  } = usePlayerInjuries(saveId, currentDate);
  const {
    worldState: staminaWorldState,
    updateWorldState: updateStaminaWorldState,
  } = usePlayerStamina(saveId, currentDate);
  const playersByTeamForHealthSimulation = useMemo(() => {
    const playersByClubId = new Map<string, PlayerRow[]>();
    for (const player of worldPlayers) {
      if (!player.club_id || !player.id) continue;
      const roster = playersByClubId.get(player.club_id) ?? [];
      roster.push(player);
      playersByClubId.set(player.club_id, roster);
    }
    const playersByTeam = new Map<string, PlayerRow[]>();
    const addTeamKey = (key: string, roster: PlayerRow[]) => {
      playersByTeam.set(key, roster);
      playersByTeam.set(
        key.trim().toLocaleLowerCase().replace(/[^a-z0-9]/g, ""),
        roster
      );
    };
    for (const club of allLeagueTeams) {
      const roster = playersByClubId.get(club.id) ?? [];
      addTeamKey(club.id, roster);
      addTeamKey(club.club_name, roster);
    }
    return playersByTeam;
  }, [allLeagueTeams, worldPlayers]);
  const healthContext: MatchSimulationHealthContext | undefined =
    injuryWorldState && staminaWorldState
      ? {
          playersByTeam: playersByTeamForHealthSimulation,
          injuryWorldState,
          staminaWorldState,
        }
      : undefined;
  const endOfSeasonDate =
    controlledEndOfSeasonDate ??
    getSeasonEndDate(getSeasonStartYear(currentDate));
  const setCurrentDate = (date: string) => {
    setLocalDate(date);
    onDateChange?.(date);
  };
  const [skipTargetDate, setSkipTargetDate] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    fixture: FixtureItem;
  } | null>(null);
  useEffect(() => {
    if (!debugSkipInProgress) return;
    setContextMenu(null);
    setShowMatchweeks(false);
    setShowSkipDrawing(false);
    setSkipTargetDate(null);
  }, [debugSkipInProgress]);
  const userClubName = team?.club_name ?? team?.name ?? "Man City";
  const userEuropeanEntry = europeanTeamRoster.find(
    (club) =>
      normalizeFixtureClubName(club.club_name) ===
      normalizeFixtureClubName(userClubName)
  );
  const generatedFixtures = useMemo(
    () =>
      withRecordedFixtureResults(
        seasonFixtures,
        getUserResultsVersion()
      ),
    [resultsVersion, seasonFixtures]
  );
  const saveRevision = getCareerStorageRevision(saveId) ?? 0;
  const calendarScope = `${currentDate}:${getOfficeRequestObjectId(generatedFixtures)}`;
  const europeanLeaguePhaseDrawEvent = useMemo(
    () => isSecondSeason
      ? getEuropeanLeaguePhaseDrawEvent(
          europeanQualificationEntries,
          europeanTeamRoster,
          getSeasonStartYear(currentDate)
        )
      : null,
    [
      currentDate,
      drawVersion,
      europeanQualificationEntries,
      europeanTeamRoster,
      isSecondSeason,
    ]
  );
  const europeanPlayoffDrawEvents = useMemo(
    () => {
      return (["ucl", "uel", "uecl"] as const).flatMap((competition) => {
        const isParticipant = userEuropeanEntry?.[competition] === true;
        if (!isParticipant) return [];
        const date = getEuropeanPlayoffDrawDate(
          competition,
          getSeasonStartYear(currentDate)
        );
        return date
          ? [{
              id: `${competition}-playoff-draw`,
              date,
              competition,
              seasonYear: getSeasonStartYear(currentDate),
            }]
          : [];
      });
    },
    [
      currentDate,
      europeanTeamRoster,
      userClubName,
    ]
  );
  const europeanKnockoutDrawEvents = useMemo(() => {
    return (["ucl", "uel", "uecl"] as const).flatMap((competition) => {
      const isParticipant = userEuropeanEntry?.[competition] === true;
      if (!isParticipant) return [];

      const seasonYear = getSeasonStartYear(currentDate);
      const rounds: EuropeanKnockoutDrawRound[] = [
        "round_of_16",
        "quarter_final",
        "semi_final",
      ];
      return rounds.flatMap((round) => {
        const date = getEuropeanKnockoutDrawDate(
          competition,
          seasonYear,
          round
        );
        return date
          ? [
              {
                id: `${competition}-${round}-draw`,
                date,
                competition,
                round,
              },
            ]
          : [];
      });
    });
  }, [
    currentDate,
    drawVersion,
    europeanTeamRoster,
    userClubName,
  ]);
  useEffect(() => {
    if (debugSkipInProgress) return;
    let active = true;
    setCalendarError(null);
    void getOfficeRequest(
      saveId,
      saveRevision,
      `process-calendar:${calendarScope}`,
      () =>
        processCalendar({
          currentDate,
          fixtures: generatedFixtures,
        })
    )
      .then((processed) => {
        if (active) {
          setProcessedCalendar({
            scope: calendarScope,
            sourceFixtures: generatedFixtures,
            fixtures: processed,
          });
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message =
          error instanceof Error ? error.message : String(error);
        console.error("Could not process calendar with the Rust backend.", error);
        setCalendarError(message);
      });
    return () => {
      active = false;
    };
  }, [
    calendarScope,
    currentDate,
    generatedFixtures,
    saveId,
    saveRevision,
    debugSkipInProgress,
    calendarRetryVersion,
  ]);
  const hasProcessedCalendar =
    processedCalendar?.scope === calendarScope &&
    processedCalendar.sourceFixtures === generatedFixtures;
  const fixtures = hasProcessedCalendar ? processedCalendar.fixtures : [];
  useEffect(() => {
    if (debugSkipInProgress) return;
    let active = true;
    const controller = new AbortController();
    void syncEuropeanMatchesThroughDate(
      currentDate,
      userClubName,
      europeanTeamRoster,
      generatedFixtures,
      false,
      false,
      healthContext,
      controller.signal
    )
      .then((updated) => {
        if (active && healthContext) {
          updateInjuryWorldState(() => healthContext.injuryWorldState);
          updateStaminaWorldState(() => healthContext.staminaWorldState);
        }
        if (active && updated) {
          setResultsVersion((version) => version + 1);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error(
            "Could not synchronize European league-phase results.",
            error
          );
        }
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [
    currentDate,
    debugSkipInProgress,
    europeanTeamRoster,
    generatedFixtures,
    userClubName,
  ]);
  const focusedCupFixture = useMemo<FixtureItem | null>(() => {
    if (!cupScheduleTarget) return null;
    const matchFixtures = fixtures.filter(
      (fixture) =>
        fixture.cupId === cupScheduleTarget.competitionId &&
        fixture.cupRoundNumber === cupScheduleTarget.roundNumber &&
        (fixture.id === cupScheduleTarget.matchId ||
          fixture.id.startsWith(`${cupScheduleTarget.matchId}-leg`))
    );
    return (
      matchFixtures.find((fixture) => fixture.status !== "played") ??
      matchFixtures[matchFixtures.length - 1] ??
      null
    );
  }, [cupScheduleTarget, fixtures]);

  useEffect(() => {
    const refreshDraws = () => setDrawVersion((version) => version + 1);
    window.addEventListener(CUP_DRAW_UPDATED_EVENT, refreshDraws);
    window.addEventListener(
      EUROPEAN_LEAGUE_PHASE_DRAW_UPDATED_EVENT,
      refreshDraws
    );
    return () => {
      window.removeEventListener(CUP_DRAW_UPDATED_EVENT, refreshDraws);
      window.removeEventListener(
        EUROPEAN_LEAGUE_PHASE_DRAW_UPDATED_EVENT,
        refreshDraws
      );
    };
  }, []);
  useEffect(() => {
    const refreshEuropeanPlayoffDraw = () =>
      setDrawVersion((version) => version + 1);
    window.addEventListener(
      CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
      refreshEuropeanPlayoffDraw
    );
    return () =>
      window.removeEventListener(
        CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
        refreshEuropeanPlayoffDraw
      );
  }, []);
  useEffect(() => {
    const refreshEuropeanKnockoutDraw = () =>
      setDrawVersion((version) => version + 1);
    window.addEventListener(
      CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT,
      refreshEuropeanKnockoutDraw
    );
    return () =>
      window.removeEventListener(
        CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT,
        refreshEuropeanKnockoutDraw
      );
  }, []);
  useEffect(() => {
    const refreshAutoSkipPreferences = () =>
      setAutoSkipVersion((version) => version + 1);
    window.addEventListener(
      CUP_DRAW_AUTO_SKIP_UPDATED_EVENT,
      refreshAutoSkipPreferences
    );
    return () =>
      window.removeEventListener(
        CUP_DRAW_AUTO_SKIP_UPDATED_EVENT,
        refreshAutoSkipPreferences
      );
  }, []);

  useEffect(() => {
    if (!cupScheduleTarget || !focusedCupFixture) return;
    setSubTab("cup");
    setCompFilter("all");
    setStatusFilter("all");
    setSearch("");
    setCalendarFocusDate(focusedCupFixture.date);
  }, [cupScheduleTarget, focusedCupFixture]);
  const cupDrawEvents = useMemo(
    () =>
      [
        ...getCupDrawCalendarEvents(
          team?.cup_competitions ?? "FA Cup, Carabao Cup",
          getSeasonStartYear(currentDate),
          cupTeamRoster.length,
          !europeanQualificationEntries &&
            isSecondSeason &&
            (europeanTeamRoster.length > 0 &&
              getCupRoundParticipants(
                "ucl_qualifying",
                1,
                europeanTeamRoster,
                getSeasonStartYear(currentDate)
              ).includes(userClubName)),
          generatedFixtures
            .filter((fixture) => fixture.comp === "continental")
            .map((fixture) => fixture.date)
        ),
        ...getEuropeanQualificationDrawCalendarEvents(
          europeanQualificationEntries,
          userClubName,
          getSeasonStartYear(currentDate),
          isSecondSeason
        ),
      ].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)),
    [
      team?.cup_competitions,
      isSecondSeason,
      currentDate,
      europeanTeamRoster,
      europeanQualificationEntries,
      cupTeamRoster.length,
      userClubName,
      generatedFixtures,
    ]
  );

  const nextMatch = useMemo(
    () =>
      fixtures.find(
        (fixture) =>
          fixture.status !== "played" &&
          fixture.status !== "postponed" &&
          fixture.date >= currentDate
      ) ?? null,
    [currentDate, fixtures]
  );

  const playedCount = fixtures.filter((f) => f.status === "played").length;
  const remainingCount = fixtures.filter((f) => f.status !== "played").length;
  const avgRest = (
    fixtures.reduce((s, f) => s + f.restDays, 0) / Math.max(1, fixtures.length)
  ).toFixed(1);
  const congestionCount = fixtures.filter(
    (f) => f.restDays < 3 || f.badges.includes("CONG")
  ).length;

  const filteredFixtures = useMemo(() => {
    return fixtures.filter((f) => {
      if (subTab === "league" && f.comp !== "league") return false;
      if (subTab === "cup" && f.comp !== "cup" && f.comp !== "continental")
        return false;
      if (subTab === "results" && f.status !== "played") return false;
      if (subTab === "congestion" && f.daysFromNow < 0) return false;
      if (compFilter !== "all" && f.comp !== compFilter) return false;
      if (statusFilter !== "all" && f.status !== statusFilter) return false;
      if (search && !f.opponent.toLowerCase().includes(search.toLowerCase()))
        return false;
      return true;
    });
  }, [fixtures, subTab, compFilter, statusFilter, search]);
  const calendarFixtures = useMemo(() => {
    if (
      !focusedCupFixture ||
      filteredFixtures.some((fixture) => fixture.id === focusedCupFixture.id)
    ) {
      return filteredFixtures;
    }
    return [...filteredFixtures, focusedCupFixture];
  }, [filteredFixtures, focusedCupFixture]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const saveAutoSkipPreferences = (
    competitionIds: AutoSkipDrawCompetitionId[]
  ) => {
    try {
      setCupDrawAutoSkipCompetitions(competitionIds);
      setShowSkipDrawing(false);
      const dictionary = t as unknown as Record<string, string>;
      showToast(
        competitionIds.length === 0
          ? dictionary.skipCupDrawingCleared ??
              "Automatic skip-draw preferences disabled."
          : (dictionary.skipCupDrawingSaved ??
              "Automatic skip-draw preferences saved.")
      );
    } catch (error: unknown) {
      console.error("Could not save cup draw preferences.", error);
      const dictionary = t as unknown as Record<string, string>;
      showToast(
        error instanceof Error
          ? error.message
          : dictionary.skipCupDrawingSaveError ??
              "Could not save skip-draw preferences."
      );
    }
  };

  useEffect(() => {
    if (!skippingTo) return;
    const autoSkipCompetitions = new Set(getCupDrawAutoSkipCompetitions());
    if (
      europeanLeaguePhaseDrawEvent &&
      !europeanLeaguePhaseDrawEvent.completed &&
      europeanLeaguePhaseDrawEvent.date === currentDate
    ) {
      setSkippingTo(null);
      showToast(
        (t as unknown as Record<string, string>)
          .europeanLeaguePhaseDrawReached ??
          "League Phase draw day reached. Conduct the draw before continuing."
      );
      return;
    }
    const pendingEuropeanDraw = europeanPlayoffDrawEvents.find(
      (event) =>
        event.date === currentDate &&
        !getStoredContinentalPlayoffDraw(
          event.competition,
          getSeasonStartYear(currentDate)
        )
    );
    if (pendingEuropeanDraw) {
      if (
        isEuropeanDrawAutoEnabled(
          pendingEuropeanDraw.competition,
          autoSkipCompetitions
        )
      ) {
        try {
          performContinentalPlayoffDraw(
            "ucl",
            getSeasonStartYear(currentDate),
            currentDate,
            getContinentalStandings(
              "ucl",
              europeanTeamRoster.map((club) => ({
                club_name: club.club_name,
                ucl: club.ucl === true,
                uel: club.uel === true,
                uecl: club.uecl === true,
              }))
            )
          );
        } catch (error: unknown) {
          console.error("Could not automatically conduct the UCL playoff draw.", error);
          setSkippingTo(null);
          const message =
            error instanceof Error ? error.message : String(error);
          showToast(
            `${(t as unknown as Record<string, string>)
              .europeanPlayoffDrawAutoError ??
              "Could not automatically conduct the UCL play-off draw."} ${message}`
          );
          return;
        }
      } else {
        setSkippingTo(null);
        showToast(
          (t as unknown as Record<string, string>)
            .europeanPlayoffDrawReached ??
            "European play-off draw day reached. Conduct the draw from standings to continue."
        );
        return;
      }
    }
    const pendingEuropeanKnockoutDraw = europeanKnockoutDrawEvents.find(
      (event) =>
        event.date === currentDate &&
        !getStoredContinentalKnockoutDraw(
          event.competition,
          getSeasonStartYear(currentDate),
          event.round
        )
    );
    if (pendingEuropeanKnockoutDraw) {
      if (
        isEuropeanDrawAutoEnabled(
          pendingEuropeanKnockoutDraw.competition,
          autoSkipCompetitions
        )
      ) {
        try {
          conductEuropeanKnockoutDraw(
            pendingEuropeanKnockoutDraw,
            currentDate,
            europeanTeamRoster
          );
        } catch (error: unknown) {
          console.error(
            `Could not automatically conduct the ${pendingEuropeanKnockoutDraw.round} draw.`,
            error
          );
          setSkippingTo(null);
          showToast(
            `${(t as unknown as Record<string, string>)
              .europeanKnockoutDrawError ??
              "The European knockout draw could not be completed automatically."} ${
              error instanceof Error ? error.message : String(error)
            }`
          );
          return;
        }
      } else {
        setSkippingTo(null);
        showToast(
          (t as unknown as Record<string, string>)
            .europeanKnockoutDrawReached ??
            `${pendingEuropeanKnockoutDraw.competition.toUpperCase()} draw day reached. Complete the draw before skipping ahead.`
        );
        return;
      }
    }
    const currentDrawEvents = cupDrawEvents.filter(
      (event) => event.date === currentDate && !isCupDrawCompleted(event)
    );
    if (currentDate >= skippingTo) {
      if (currentDrawEvents.length > 0) {
        showToast(
          (t as unknown as Record<string, string>).cupDrawReached ??
            "Cup draw day reached. Conduct the draw to continue."
        );
      }
      setSkippingTo(null);
      return;
    }
    if (currentDrawEvents.length > 0) {
      settleCupMatchesBeforeDate(
        currentDate,
        getSeasonStartYear(currentDate),
        cupTeamRoster.length,
        team?.cup_competitions
          ?.split(/[|,]/)
          .find((cup) => !/champions|europa|conference|continental|ucl|uel/i.test(cup))?.trim() ??
          "Domestic Cup",
        [...cupTeamRoster, ...europeanTeamRoster]
      );
    }
    const blockingDrawEvent = currentDrawEvents.find(
      (event) => !autoSkipCompetitions.has(event.competitionId)
    );
    if (blockingDrawEvent) {
      setSkippingTo(null);
      showToast(
        (t as unknown as Record<string, string>).cupDrawReached ??
          "Cup draw day reached. Conduct the draw to continue."
      );
      return;
    }
    for (const event of currentDrawEvents) {
      const drawnMatches = performCupDraw(
        event,
        event.competitionId === "ucl_qualifying"
          ? europeanTeamRoster
          : cupTeamRoster
      );
      if (!drawnMatches?.length) {
        setSkippingTo(null);
        showToast(
          (t as unknown as Record<string, string>).skipCupDrawingAutoError ??
            "Automatic cup draw could not be completed."
        );
        return;
      }
    }
    const timer = setTimeout(() => {
      const userClub = userClubName;
      let injuriesForSimulation = injuryWorldState;
      let staminaForSimulation = staminaWorldState;
      const todaysUnplayed = fixtures.filter(
        (f) => f.status !== "played" && f.date === currentDate
      );
      for (const f of todaysUnplayed) {
        const simulation = simulateSkippedMatch(f, {
          requiresWinner: fixtureRequiresPenaltyShootout(f),
          myTeamId: team?.id ?? userClub,
          oppTeamId: f.opponent,
          myPlayers: players,
          playerMatchRecords: playerMatchRecords ?? [],
          injuryWorldState: injuriesForSimulation ?? undefined,
          staminaWorldState: staminaForSimulation ?? undefined,
          healthContext,
        });
        const res = f.precomputedResult ?? simulation;
        if (!f.precomputedResult && simulation.playerMatchRecord) {
          try {
            persistPlayerMatchRecord(saveId, simulation.playerMatchRecord);
          } catch (error) {
            const message =
              error instanceof Error
                ? error.message
                : "Could not save quick-sim player statistics.";
            setCalendarError(message);
            console.error("Could not save quick-sim player statistics.", error);
          }
        }
        const nextInjuryState = simulation.injuryWorldState;
        const nextStaminaState = simulation.staminaWorldState;
        if (nextInjuryState) {
          injuriesForSimulation = nextInjuryState;
          updateInjuryWorldState(() => nextInjuryState);
        }
        if (nextStaminaState) {
          staminaForSimulation = nextStaminaState;
          updateStaminaWorldState(() => nextStaminaState);
        }
        recordFixtureResult(
          f.id,
          res.homeScore,
          res.awayScore,
          f.isHome,
          res.penalties,
          {
            comp: f.comp,
            homeClub: f.isHome ? userClub : f.opponent,
            awayClub: f.isHome ? f.opponent : userClub,
            date: f.date,
            competitionName: f.compName,
            headToHeadTrackedClub: userClub,
            cupId: f.cupId,
            cupSeasonYear: f.cupSeasonYear,
            cupLeg: f.cupLeg,
            continentalCompetition:
              f.comp === "continental" &&
              !f.cupId &&
              !f.europeanQualificationFixture
                ? getEuropeanCompetitionId(f.compName)
                : undefined,
            continentalFixtureKey: f.europeanFixtureKey,
            europeanPlayoffTieId: f.europeanPlayoffTieId,
            europeanKnockoutTieId: f.europeanKnockoutTieId,
            europeanKnockoutRound: f.europeanKnockoutRound,
            aiSubstitutions: res.substitutions
              ? f.isHome
                ? {
                    home: res.substitutions.my,
                    away: res.substitutions.opponent,
                  }
                : {
                    home: res.substitutions.opponent,
                    away: res.substitutions.my,
                  }
              : undefined,
          }
        );
        if (f.comp === "league") {
          simulateOtherMatchesForDate(
            f.date,
            userClub,
            f.opponent,
            f.leagueTeams,
            healthContext
          );
        }
      }
      void syncEuropeanMatchesThroughDate(
        currentDate,
        userClubName,
        europeanTeamRoster,
        fixtures,
        true,
        false,
        healthContext
      )
        .then((updated) => {
          if (healthContext) {
            updateInjuryWorldState(() => healthContext.injuryWorldState);
            updateStaminaWorldState(() => healthContext.staminaWorldState);
          }
          if (updated) {
            setResultsVersion((version) => version + 1);
          }
        })
        .catch((error: unknown) => {
          console.error("Could not synchronize European league-phase results.", error);
        });
      simulateOtherPlayoffMatchesForDate(
        currentDate,
        team?.league ?? "Premier League",
        leagueTeams ?? [],
        userClubName,
        healthContext
      );
      measureSync("simulateBackgroundLeagues", () =>
        simulateBackgroundLeagueMatchesForDate(
          currentDate,
          getSeasonStartYear(currentDate),
          backgroundLeagueRosters,
          team?.league ?? "Premier League",
          team?.country,
          healthContext
        )
      );
      simulateBackgroundLeaguePlayoffMatchesForDate(
        currentDate,
        getSeasonStartYear(currentDate),
        backgroundLeagueRosters,
        team?.league ?? "Premier League",
        team?.country,
        healthContext
      );
      simulateEuropeanPlayoffMatchesThroughDate(
        currentDate,
        userClubName,
        europeanTeamRoster,
        false,
        healthContext
      );
      simulateEuropeanKnockoutMatchesThroughDate(
        currentDate,
        userClubName,
        europeanTeamRoster,
        false,
        healthContext
      );
      if (healthContext) {
        updateInjuryWorldState(() => healthContext.injuryWorldState);
        updateStaminaWorldState(() => healthContext.staminaWorldState);
      }
      if (todaysUnplayed.length > 0) {
        setResultsVersion((v) => v + 1);
      }

      const [y, m, d] = currentDate.split("-").map(Number);
      const nextDt = new Date(y, (m || 1) - 1, (d || 1) + 1);
      const nextDate = `${nextDt.getFullYear()}-${String(nextDt.getMonth() + 1).padStart(2, "0")}-${String(nextDt.getDate()).padStart(2, "0")}`;
      setCurrentDate(nextDate);

      const reachedDrawEvent = cupDrawEvents.find(
        (event) =>
          event.date === nextDate &&
          !isCupDrawCompleted(event) &&
          !autoSkipCompetitions.has(event.competitionId)
      );
      if (reachedDrawEvent) {
        setSkippingTo(null);
        showToast(
          (t as unknown as Record<string, string>).cupDrawReached ??
            "Cup draw day reached. Conduct the draw to continue."
        );
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [
    skippingTo,
    currentDate,
    fixtures,
    userClubName,
    team?.league,
    leagueTeams,
    backgroundLeagueRosters,
    cupDrawEvents,
    europeanLeaguePhaseDrawEvent,
    europeanPlayoffDrawEvents,
    europeanKnockoutDrawEvents,
    cupTeamRoster,
    europeanTeamRoster,
    autoSkipVersion,
    t,
  ]);

  const badgeStyle = (b: string) => {
    if (b === "DERBY") return "bg-purple-500/20 text-purple-300";
    if (b === "TV") return "bg-sky-500/20 text-sky-300";
    if (b === "CONG") return "bg-amber-500/20 text-amber-300";
    if (b === "INJ-RISK") return "bg-red-500/20 text-red-300";
    if (b === "POSTPONED") return "bg-zinc-500/30 text-zinc-300";
    return "bg-elevated text-ink-muted";
  };

  const subTabs: { key: FixturesSubTab; label: string }[] = [
    { key: "all", label: (t as unknown as Record<string, string>).allCompetitions ?? "All Competitions" },
    { key: "league", label: (t as unknown as Record<string, string>).leagueSchedule ?? "League Schedule" },
    { key: "cup", label: (t as unknown as Record<string, string>).cupAndBrackets ?? "Cup & Brackets" },
    { key: "results", label: (t as unknown as Record<string, string>).resultsArchive ?? "Results & Archive" },
    { key: "congestion", label: (t as unknown as Record<string, string>).fixtureCongestion ?? "Fixture Congestion" },
  ];

  if (debugSkipInProgress && !hasProcessedCalendar) {
    return (
      <div
        role="status"
        className="rounded-menu border border-hairline bg-surface p-4 text-sm text-ink-muted"
      >
        <div className="mb-3">
          {(t as unknown as Record<string, string>).seasonSimulationInProgress ??
            "Season simulation in progress…"}
        </div>
        <SkipToEndSeasonButton
          disabled
          onSkip={onDebugSkipToEndSeason}
          onCancel={
            debugSkipProgress?.phase === "Finalizing"
              ? undefined
              : onCancelDebugSkip
          }
          error={debugSkipError}
          busy
          progress={debugSkipProgress}
        />
      </div>
    );
  }

  if (calendarError) {
    return (
      <div
        role="alert"
        className="flex items-center justify-between gap-3 rounded-menu border border-danger/40 bg-surface p-4 text-sm text-danger"
      >
        <span>
          {(t as unknown as Record<string, string>).calendarBackendError ??
            "Calendar processing failed"}: {calendarError}
        </span>
        <button
          type="button"
          onClick={() => setCalendarRetryVersion((version) => version + 1)}
          className="shrink-0 rounded-menu border border-danger/40 px-3 py-1.5 font-semibold hover:bg-danger/10"
        >
          {(t as unknown as Record<string, string>).retry ?? "Retry"}
        </button>
      </div>
    );
  }
  if (!hasProcessedCalendar) {
    return (
      <div
        role="status"
        className="rounded-menu border border-hairline bg-surface p-4 text-sm text-ink-muted"
      >
        {(t as unknown as Record<string, string>).calendarLoading ??
          "Processing calendar…"}
      </div>
    );
  }

  if (showMatchweeks) {
    return (
      <MatchweeksView
        fixtures={fixtures}
        europeanTeams={europeanTeamRoster}
        seasonYear={getSeasonStartYear(currentDate)}
        userClubName={userClubName}
        currentDate={currentDate}
        domesticTeamCount={cupTeamRoster.length}
        onClose={() => setShowMatchweeks(false)}
      />
    );
  }

  return (
    <div
      className="laptop-compact-stack flex min-h-0 flex-1 flex-col gap-3 overflow-hidden"
      onClick={() => contextMenu && setContextMenu(null)}
    >
      {/* Next Match Hero Strip */}
      <div className="laptop-compact-hero flex flex-wrap items-center justify-between gap-4 rounded-menu border border-accent/30 bg-surface p-4">
        {nextMatch ? (
          <div className="laptop-compact-inline-gap flex items-center gap-4">
            <div className="laptop-compact-chip rounded-menu bg-accent/15 px-3 py-2 text-center">
              <div className="text-[10px] font-bold uppercase text-accent-bright">
                {(t as unknown as Record<string, string>).nextMatch ?? "Next Match"}
              </div>
              <div className="laptop-compact-value tabular text-lg font-extrabold text-ink">
                {nextMatch.daysFromNow}d
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-accent-bright">
                {nextMatch.compName} · {nextMatch.date} · {nextMatch.weather.replace(
                  /^Clear(?=\s|$)/,
                  (t as unknown as Record<string, string>).weatherClear ?? "Clear"
                )}
              </div>
              <div className="laptop-compact-title mt-0.5 text-base font-extrabold text-ink">
                {nextMatch.venue === "H"
                  ? (t as unknown as Record<string, string>).fixtureHome ?? "Home"
                  : (t as unknown as Record<string, string>).fixtureAway ?? "Away"} vs {nextMatch.opponent}
              </div>
            </div>
          </div>
        ) : (
          <div className="laptop-compact-title text-base font-extrabold text-ink">
            {(t as unknown as Record<string, string>).noUpcomingMatches ??
              "No upcoming matches"}
          </div>
        )}
        <div className="flex items-center gap-2">
          <SkipToEndSeasonButton
            disabled={
              debugSkipInProgress || currentDate > endOfSeasonDate
            }
            onSkip={onDebugSkipToEndSeason}
            onCancel={
              debugSkipProgress?.phase === "Finalizing"
                ? undefined
                : onCancelDebugSkip
            }
            error={debugSkipError}
            busy={debugSkipInProgress}
            progress={debugSkipProgress}
          />
          <button
            type="button"
            onClick={() => setShowMatchweeks(true)}
            disabled={debugSkipInProgress}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            {(t as unknown as Record<string, string>).jadwalPekan ?? "Matchweek Schedule"}
          </button>
          {cupDrawEvents.length > 0 && (
            <button
              type="button"
              onClick={() => setShowSkipDrawing(true)}
              disabled={debugSkipInProgress}
              className="cursor-pointer rounded-menu border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:border-cyan-400"
            >
              {(t as unknown as Record<string, string>).skipCupDraw ??
                "Skip Drawing"}
            </button>
          )}
          <button
            type="button"
            onClick={() => nextMatch && setBriefingFixture(nextMatch)}
            disabled={debugSkipInProgress || !nextMatch}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            {(t as unknown as Record<string, string>).previewBriefing ?? "Preview Briefing"}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!nextMatch) return;
              showToast(
                ((t as unknown as Record<string, string>).matchPrepToast ??
                  "Opened Match Prep for vs {club}").replace("{club}", nextMatch.opponent)
              );
            }}
            disabled={debugSkipInProgress || !nextMatch}
            className="cursor-pointer rounded-menu bg-accent px-3.5 py-1.5 text-xs font-bold text-canvas hover:bg-accent-bright"
          >
            {(t as unknown as Record<string, string>).matchPrep ?? "Match Prep / Tactics"}
          </button>
        </div>
      </div>

      {/* 4 KPI Ringkas */}
      <div className="laptop-compact-stat-grid grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="laptop-compact-stat rounded-menu border border-hairline bg-surface px-4 py-3">
          <div className="text-[11px] text-ink-muted">
            {(t as unknown as Record<string, string>).matchesPlayed ?? "Matches Played"}
          </div>
          <div className="laptop-compact-value tabular mt-0.5 text-lg font-extrabold text-ink">
            {playedCount}
          </div>
        </div>
        <div className="laptop-compact-stat rounded-menu border border-hairline bg-surface px-4 py-3">
          <div className="text-[11px] text-ink-muted">
            {(t as unknown as Record<string, string>).remaining ?? "Remaining"}
          </div>
          <div className="laptop-compact-value tabular mt-0.5 text-lg font-extrabold text-accent-bright">
            {remainingCount}
          </div>
        </div>
        <div className="laptop-compact-stat rounded-menu border border-hairline bg-surface px-4 py-3">
          <div className="text-[11px] text-ink-muted">
            {(t as unknown as Record<string, string>).restGapAvg ?? "Rest Gap Avg"}
          </div>
          <div className="laptop-compact-value tabular mt-0.5 text-lg font-extrabold text-ink">
            {avgRest} {(t as unknown as Record<string, string>).daysUnit ?? "days"}
          </div>
        </div>
        <div className="laptop-compact-stat rounded-menu border border-hairline bg-surface px-4 py-3">
          <div className="text-[11px] text-ink-muted">
            {(t as unknown as Record<string, string>).congestionAlerts ?? "Congestion Alerts"}
          </div>
          <div className="laptop-compact-value tabular mt-0.5 text-lg font-extrabold text-amber-400">
            {congestionCount}
          </div>
        </div>
      </div>

      {/* Fixtures Calendar Grid */}
      <div className="laptop-compact-panel min-h-0 flex-1 rounded-menu border border-hairline bg-surface p-3">

        {/* Fixtures Calendar Grid */}
        <FixturesCalendarGrid
          fixtures={calendarFixtures}
          cupDrawEvents={cupDrawEvents}
          europeanPlayoffDrawEvents={europeanPlayoffDrawEvents}
          europeanKnockoutDrawEvents={europeanKnockoutDrawEvents}
          europeanLeaguePhaseDrawEvent={europeanLeaguePhaseDrawEvent}
          rotateIds={rotateIds}
          currentDate={currentDate}
          endOfSeasonDate={endOfSeasonDate}
          viewDate={calendarFocusDate}
          disabled={debugSkipInProgress}
          onSelectDate={(dateStr) => setSkipTargetDate(dateStr)}
          onSelectFixture={(f) =>
            f.status === "played" ? setReportFixture(f) : setBriefingFixture(f)
          }
          onContextMenu={(e, f) =>
            setContextMenu({ x: e.clientX, y: e.clientY, fixture: f })
          }
        />
      </div>

      {/* Right-Click Context Menu */}
      {contextMenu && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="fixed z-50 w-52 rounded-menu border border-hairline bg-surface p-1.5 text-xs shadow-lg"
        >
          <div className="border-b border-hairline px-2.5 py-1.5 font-bold text-accent-bright">
            vs {contextMenu.fixture.opponent}
          </div>
          <button
            type="button"
            onClick={() => {
              setBriefingFixture(contextMenu.fixture);
              setContextMenu(null);
            }}
            className="mt-1 w-full cursor-pointer rounded px-2.5 py-1.5 text-left font-semibold text-ink hover:bg-elevated"
          >
            {(t as unknown as Record<string, string>).contextPreviewBriefing ?? "Preview Briefing"}
          </button>
          <button
            type="button"
            onClick={() => {
              const id = contextMenu.fixture.id;
              setRotateIds((prev) => ({ ...prev, [id]: !prev[id] }));
              setContextMenu(null);
            }}
            className="w-full cursor-pointer rounded px-2.5 py-1.5 text-left text-ink-muted hover:bg-elevated hover:text-ink"
          >
            {(t as unknown as Record<string, string>).contextRotateXI ?? "Send Reserves / Rotate XI"}
          </button>
          {contextMenu.fixture.status === "played" && (
            <button
              type="button"
              onClick={() => {
                setReportFixture(contextMenu.fixture);
                setContextMenu(null);
              }}
              className="w-full cursor-pointer rounded px-2.5 py-1.5 text-left text-ink-muted hover:bg-elevated hover:text-ink"
            >
              {(t as unknown as Record<string, string>).contextMatchReport ?? "Inspect Match Report"}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              showToast(
                ((t as unknown as Record<string, string>).tacticsPlanLoaded ??
                  "Loaded tactics plan for vs {club}").replace(
                  "{club}",
                  contextMenu.fixture.opponent
                )
              );
              setContextMenu(null);
            }}
            className="w-full cursor-pointer rounded px-2.5 py-1.5 text-left font-semibold text-accent-bright hover:bg-elevated"
          >
            {(t as unknown as Record<string, string>).contextTactics ?? "Jump to Tactics"}
          </button>
        </div>
      )}

      {briefingFixture && (
        <FixtureBriefingModal
          fixture={briefingFixture}
          onClose={() => setBriefingFixture(null)}
          onJumpToTactics={(f) =>
            showToast(
              ((t as unknown as Record<string, string>).tacticsPlanLoaded ??
                "Loaded tactics plan for vs {club}").replace("{club}", f.opponent)
            )
          }
        />
      )}

      {reportFixture && (
        <MatchReportModal
          fixture={reportFixture}
          onClose={() => setReportFixture(null)}
        />
      )}

      {skipTargetDate && (() => {
        const effectiveTargetDate =
          skipTargetDate > endOfSeasonDate
            ? endOfSeasonDate
            : skipTargetDate;
        const skippedMatches = fixtures.filter(
          (f) => f.status !== "played" && f.date < effectiveTargetDate
        );
        const autoSkipCompetitions = new Set(
          getCupDrawAutoSkipCompetitions()
        );
        const skippedDrawEvents = cupDrawEvents.filter(
          (event) =>
            event.date > currentDate &&
            event.date <= effectiveTargetDate &&
            (
              !autoSkipCompetitions.has(event.competitionId) ||
              event.date === effectiveTargetDate
            ) &&
            !isCupDrawCompleted(event)
        );
        const europeanDrawEvent = europeanPlayoffDrawEvents
          .filter(
            (event) =>
              event.date > currentDate &&
              event.date <= effectiveTargetDate &&
              !isEuropeanDrawAutoEnabled(
                event.competition,
                autoSkipCompetitions
              ) &&
              !getStoredContinentalPlayoffDraw(
                event.competition,
                getSeasonStartYear(currentDate)
              )
          )
          .sort((first, second) => first.date.localeCompare(second.date))[0];
        const europeanKnockoutDrawEvent = europeanKnockoutDrawEvents
          .filter(
            (event) =>
              event.date > currentDate &&
              event.date <= effectiveTargetDate &&
              !isEuropeanDrawAutoEnabled(
                event.competition,
                autoSkipCompetitions
              ) &&
              !getStoredContinentalKnockoutDraw(
                event.competition,
                getSeasonStartYear(currentDate),
                event.round
              )
          )
          .sort((first, second) => first.date.localeCompare(second.date))[0];
        return (
          <SkipToDateModal
            currentDate={currentDate}
            targetDate={effectiveTargetDate}
            skippedMatches={skippedMatches}
            drawEvents={skippedDrawEvents}
            europeanDrawEvent={europeanDrawEvent}
            europeanKnockoutDrawEvent={europeanKnockoutDrawEvent}
            onCancel={() => setSkipTargetDate(null)}
            onConfirm={(target) => {
              setSkipTargetDate(null);
              setSkippingTo(
                target > endOfSeasonDate ? endOfSeasonDate : target
              );
            }}
          />
        );
      })()}

      {showSkipDrawing && (
        <SkipCupDrawingModal
          drawEvents={cupDrawEvents}
          teamRoster={cupTeamRoster}
          europeanTeamRoster={europeanTeamRoster}
          europeanDrawEvents={europeanPlayoffDrawEvents}
          onClose={() => setShowSkipDrawing(false)}
          onSave={saveAutoSkipPreferences}
        />
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-menu border border-accent/40 bg-surface px-4 py-2.5 text-xs font-semibold text-ink shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
