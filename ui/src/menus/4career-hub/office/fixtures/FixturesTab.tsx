import { useState, useMemo, useEffect, useRef } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import {
  generateLeagueFixtures,
  getSeasonEndDate,
  getSeasonStartYear,
  normalizeFixtureClubName,
  recordFixtureResult,
  syncEuropeanMatchesThroughDate,
  simulateBackgroundLeagueMatchesForDate,
  simulateBackgroundLeaguePlayoffMatchesForDate,
  performContinentalRoundOf16DrawForCompetition,
  performContinentalKnockoutDrawForCompetition,
  simulateContinentalPlayoffMatchesThroughDate,
  simulateOtherPlayoffMatchesForDate,
  simulateOtherMatchesForDate,
  type BackgroundLeagueRoster,
  type FixtureComp,
  type FixtureItem,
  type FixtureStatus,
} from "./fixturesData";
import { simulateSkippedMatch } from "./skipMatchSim";
import {
  getEuropeanCompetitionId,
  getEuropeanPlayoffDrawDate,
  getEuropeanKnockoutDrawDate,
  getEuropeanRoundOf16DrawDate,
} from "../../../../competitionLogic/europe/europeanScheduleLogic";
import {
  getUclLeaguePhaseRoster,
  getUclSeasonQualification,
} from "../../../../competitionLogic/europe/europeanSeasonQualification";
import {
  CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
  performContinentalPlayoffDraw,
  getStoredContinentalPlayoffDraw,
  getStoredContinentalKnockoutDraw,
  getStoredContinentalRoundOf16Draw,
} from "../standings/continentalPlayoffBracketLogic";
import { getContinentalStandings } from "../standings/standingsData";
import { processCalendar } from "../../../../backend/rustBackend";
import { FixtureBriefingModal, MatchReportModal, MatchweeksView } from "./FixturesModals";
import { FixturesCalendarGrid } from "./FixturesCalendarGrid";
import { SkipToDateModal } from "./SkipToDateModal";
import { SkipCupDrawingModal } from "../cup_draw/SkipCupDrawingModal";
import {
  CUP_DRAW_AUTO_SKIP_UPDATED_EVENT,
  CUP_DRAW_UPDATED_EVENT,
  getCupDrawCalendarEvents,
  getCupDrawAutoSkipCompetitions,
  getCupRoundParticipants,
  isCupDrawAutoSkipEnabled,
  isCupDrawCompleted,
  performCupDraw,
  settleCupMatchesBeforeDate,
  setCupDrawAutoSkipCompetitions,
  type CupDrawTeamRosterEntry,
  type CupScheduleSelection,
} from "../cup_draw/cupDrawLogic";

type FixturesSubTab = "all" | "league" | "cup" | "results" | "congestion";

interface FixturesTabProps {
  saveId: string;
  team?: {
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
  isSecondSeason: boolean;
  currentDate?: string;
  endOfSeasonDate?: string;
  onDateChange?: (date: string) => void;
  cupScheduleTarget?: CupScheduleSelection | null;
}

export function FixturesTab({
  saveId,
  team,
  leagueTeams,
  backgroundLeagueRosters,
  cupTeamRoster,
  europeanTeamRoster,
  isSecondSeason,
  currentDate: controlledDate,
  endOfSeasonDate: controlledEndOfSeasonDate,
  onDateChange,
  cupScheduleTarget,
}: FixturesTabProps) {
  const t = useTranslation("career-hub");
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
  const [processedCalendar, setProcessedCalendar] = useState<{
    scope: string;
    fixtures: FixtureItem[];
  } | null>(null);
  const [calendarError, setCalendarError] = useState<string | null>(null);
  const currentDate = controlledDate ?? localDate;
  const endOfSeasonDate =
    controlledEndOfSeasonDate ??
    getSeasonEndDate(getSeasonStartYear(currentDate));
  const setCurrentDate = (date: string) => {
    setLocalDate(date);
    onDateChange?.(date);
  };
  useEffect(() => {
    if (skippingTo) setCalendarFocusDate(currentDate);
  }, [currentDate, skippingTo]);
  const [skipTargetDate, setSkipTargetDate] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    fixture: FixtureItem;
  } | null>(null);
  const europeanPlayoffDrawsInProgress = useRef(new Set<string>());
  const userClubName = team?.club_name ?? team?.name ?? "Man City";
  const seasonYear = getSeasonStartYear(currentDate);
  const uclSeasonQualification = useMemo(
    () =>
      getUclSeasonQualification({
        saveId,
        seasonYear,
        isSecondSeason,
        currentDate,
        teamRoster: europeanTeamRoster,
      }),
    [
      currentDate,
      drawVersion,
      europeanTeamRoster,
      isSecondSeason,
      saveId,
      seasonYear,
    ]
  );
  const uclLeaguePhaseRoster = useMemo(
    () => getUclLeaguePhaseRoster(uclSeasonQualification, europeanTeamRoster),
    [europeanTeamRoster, uclSeasonQualification]
  );
  const userEuropeanEntry = europeanTeamRoster.find(
    (entry) =>
      normalizeFixtureClubName(entry.club_name) ===
      normalizeFixtureClubName(userClubName)
  );
  const userEuropeanQualification = useMemo(
    () =>
      isSecondSeason
        ? {
            ucl: userEuropeanEntry?.ucl === true,
            uel: userEuropeanEntry?.uel === true,
            uecl: userEuropeanEntry?.uecl === true,
          }
        : {
            ucl: team?.ucl,
            uel: team?.uel,
            uecl: team?.uecl,
          },
    [
      isSecondSeason,
      team?.ucl,
      team?.uel,
      team?.uecl,
      userEuropeanEntry?.ucl,
      userEuropeanEntry?.uel,
      userEuropeanEntry?.uecl,
    ]
  );
  const calendarScope = JSON.stringify([
    userClubName,
    team?.league,
    team?.cup_competitions,
    team?.stadium_name,
    team?.ucl,
    team?.uel,
    team?.uecl,
    seasonYear,
    leagueTeams,
    europeanTeamRoster,
  ]);

  const generatedFixtures = useMemo(
    () =>
      generateLeagueFixtures(
        userClubName,
        team?.league ?? "Premier League",
        team?.cup_competitions ?? "FA Cup, Carabao Cup, Champions League",
        team?.stadium_name,
        leagueTeams,
        getSeasonStartYear(currentDate),
        userEuropeanQualification,
        europeanTeamRoster,
        uclLeaguePhaseRoster
      ),
    [
      userClubName,
      team?.league,
      team?.cup_competitions,
      team?.stadium_name,
      userEuropeanQualification,
      europeanTeamRoster,
      uclLeaguePhaseRoster,
      leagueTeams,
      currentDate,
      resultsVersion,
      drawVersion,
    ]
  );
  const europeanPlayoffDrawEvents = useMemo(
    () =>
      (["ucl", "uel", "uecl"] as const).flatMap((competition) => {
        const participantCount = europeanTeamRoster.filter(
          (club) => club[competition] === true
        ).length;
        if (participantCount < 36) return [];
        const date = getEuropeanPlayoffDrawDate(
          competition,
          getSeasonStartYear(currentDate)
        );
        return date
          ? [{ id: `${competition}-playoff-draw`, date, competition }]
          : [];
      }),
    [currentDate, europeanTeamRoster]
  );
  const europeanRoundOf16DrawEvents = useMemo(
    () =>
      (["ucl", "uel", "uecl"] as const).flatMap((competition) => {
        const participantCount = europeanTeamRoster.filter(
          (club) => club[competition] === true
        ).length;
        if (participantCount < 36) return [];
        const seasonYear = getSeasonStartYear(currentDate);
        const playoffDraw = getStoredContinentalPlayoffDraw(
          competition,
          seasonYear
        );
        if (!playoffDraw) return [];
        const roundOf16Date = getEuropeanRoundOf16DrawDate(
          competition,
          seasonYear,
          playoffDraw.ties.map((tie) => ({
            homeClub: tie.unseededTeam.club,
            awayClub: tie.seededTeam.club,
          }))
        );
        return [
          ...(roundOf16Date
            ? [{
                id: `${competition}-round-of-16-draw`,
                date: roundOf16Date,
                competition,
                drawType: "round_of_16" as const,
              }]
            : []),
          {
            id: `${competition}-quarter-final-draw`,
            date: getEuropeanKnockoutDrawDate(seasonYear, "quarter_final"),
            competition,
            drawType: "quarter_final" as const,
          },
          {
            id: `${competition}-semi-final-draw`,
            date: getEuropeanKnockoutDrawDate(seasonYear, "semi_final"),
            competition,
            drawType: "semi_final" as const,
          },
        ];
      }),
    [currentDate, drawVersion, europeanTeamRoster]
  );
  const userEuropeanPlayoffDrawEvents = useMemo(
    () =>
      europeanPlayoffDrawEvents.filter(
        (event) => userEuropeanQualification[event.competition] === true
      ),
    [europeanPlayoffDrawEvents, userEuropeanQualification]
  );
  const userEuropeanKnockoutDrawEvents = useMemo(
    () =>
      europeanRoundOf16DrawEvents.filter(
        (event) => userEuropeanQualification[event.competition] === true
      ),
    [europeanRoundOf16DrawEvents, userEuropeanQualification]
  );
  const uclLeaguePhaseDrawEvents = useMemo(
    () =>
      uclSeasonQualification.hasQualificationPhase &&
      uclSeasonQualification.drawDate
        ? [{
            id: "ucl-league-phase-draw",
            date: uclSeasonQualification.drawDate,
          }]
        : [],
    [uclSeasonQualification]
  );
  useEffect(() => {
    let active = true;
    setCalendarError(null);
    void processCalendar({
      currentDate,
      fixtures: generatedFixtures,
    })
      .then((processed) => {
        if (active) {
          setProcessedCalendar({
            scope: calendarScope,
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
  }, [calendarScope, currentDate, generatedFixtures]);
  const hasProcessedCalendar = processedCalendar?.scope === calendarScope;
  const fixtures = hasProcessedCalendar ? processedCalendar.fixtures : [];
  useEffect(() => {
    let active = true;
    void syncEuropeanMatchesThroughDate(
      currentDate,
      userClubName,
      europeanTeamRoster,
      generatedFixtures
    )
      .then((updated) => {
        if (active && updated) {
          setResultsVersion((version) => version + 1);
        }
      })
      .catch((error: unknown) => {
        console.error("Could not synchronize European league-phase results.", error);
      });
    return () => {
      active = false;
    };
  }, [currentDate, europeanTeamRoster, generatedFixtures, userClubName]);
  useEffect(() => {
    const [year, month, day] = currentDate.split("-").map(Number);
    const previousDate = new Date(year, month - 1, day - 1);
    const throughDate = [
      previousDate.getFullYear(),
      String(previousDate.getMonth() + 1).padStart(2, "0"),
      String(previousDate.getDate()).padStart(2, "0"),
    ].join("-");
    if (simulateContinentalPlayoffMatchesThroughDate(throughDate)) {
      setResultsVersion((version) => version + 1);
    }
  }, [currentDate]);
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
    return () => window.removeEventListener(CUP_DRAW_UPDATED_EVENT, refreshDraws);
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
      getCupDrawCalendarEvents(
        team?.cup_competitions ?? "FA Cup, Carabao Cup",
        getSeasonStartYear(currentDate),
        cupTeamRoster.length,
        isSecondSeason &&
          getCupRoundParticipants(
            "ucl_qualifying",
            1,
            europeanTeamRoster
          ).length > 0,
        generatedFixtures
          .filter((fixture) => fixture.comp === "continental")
          .map((fixture) => fixture.date),
        europeanTeamRoster.some(
          (club) =>
            club.europeanQualificationCompetition === "uel" &&
            (club.europeanQualificationStage === "qualifying" ||
              club.europeanQualificationStage === "playoff")
        ),
        europeanTeamRoster.some(
          (club) =>
            club.europeanQualificationCompetition === "uecl" &&
            (club.europeanQualificationStage === "qualifying" ||
              club.europeanQualificationStage === "playoff")
        )
      ),
    [
      team?.cup_competitions,
      isSecondSeason,
      currentDate,
      europeanTeamRoster,
      cupTeamRoster.length,
      userClubName,
      generatedFixtures,
    ]
  );

  const nextMatch = useMemo(
    () => fixtures.find((f) => f.status === "next") ?? fixtures[0],
    [fixtures]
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

  const saveAutoSkipPreferences = (competitionIds: Parameters<
    typeof setCupDrawAutoSkipCompetitions
  >[0]) => {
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
    const pendingEuropeanDraw = europeanPlayoffDrawEvents.find(
      (event) =>
        event.date === currentDate &&
        !getStoredContinentalPlayoffDraw(
          event.competition,
          getSeasonStartYear(currentDate)
        )
    );
    const pendingKnockoutDraw = europeanRoundOf16DrawEvents.find(
      (event) =>
        event.date === currentDate &&
        (event.drawType === "round_of_16"
          ? !getStoredContinentalRoundOf16Draw(
              event.competition,
              getSeasonStartYear(currentDate)
            )
          : !getStoredContinentalKnockoutDraw(
              event.competition,
              getSeasonStartYear(currentDate),
              event.drawType
            ))
    );
    if (pendingKnockoutDraw) {
      const europeanDrawPreference =
        `european_${pendingKnockoutDraw.competition}` as const;
      const userParticipates =
        userEuropeanQualification[pendingKnockoutDraw.competition] === true;
      if (
        userParticipates &&
        !autoSkipCompetitions.has(europeanDrawPreference)
      ) {
        setSkippingTo(null);
        showToast(
          (t as unknown as Record<string, string>)
            .europeanKnockoutDrawReached ??
            "European knockout draw day reached."
        );
        return;
      }
      let completedAutomaticDraw = false;
      try {
        completedAutomaticDraw =
          pendingKnockoutDraw.drawType === "round_of_16"
            ? performContinentalRoundOf16DrawForCompetition(
                pendingKnockoutDraw.competition,
                currentDate,
                europeanTeamRoster
              )
            : performContinentalKnockoutDrawForCompetition(
                pendingKnockoutDraw.competition,
                currentDate,
                pendingKnockoutDraw.drawType
              );
      } catch (error) {
        console.error(
          "Could not automatically conduct the European knockout draw.",
          error
        );
      }
      if (!completedAutomaticDraw) {
        setSkippingTo(null);
        showToast(
          (t as unknown as Record<string, string>)
            .europeanKnockoutDrawError ??
            "The European knockout draw could not be completed automatically."
        );
        return;
      }
    }
    if (pendingEuropeanDraw) {
      const europeanDrawPreference =
        `european_${pendingEuropeanDraw.competition}` as const;
      const userParticipates =
        userEuropeanQualification[pendingEuropeanDraw.competition] === true;
      if (
        userParticipates &&
        !autoSkipCompetitions.has(europeanDrawPreference)
      ) {
        setSkippingTo(null);
        showToast(
          (t as unknown as Record<string, string>)
            .europeanPlayoffDrawReached ??
            "European play-off draw day reached. Conduct the draw from standings to continue."
        );
        return;
      }
      const seasonYear = getSeasonStartYear(currentDate);
      const drawKey = `${saveId}-${seasonYear}-${pendingEuropeanDraw.competition}`;
      if (europeanPlayoffDrawsInProgress.current.has(drawKey)) return;
      europeanPlayoffDrawsInProgress.current.add(drawKey);
      void syncEuropeanMatchesThroughDate(
        currentDate,
        userClubName,
        europeanTeamRoster,
        generatedFixtures,
        true
      )
        .then(() => {
          const competitionTeams = europeanTeamRoster.map((club) => ({
            club_name: club.club_name,
            ucl: club.ucl === true,
            uel: club.uel === true,
            uecl: club.uecl === true,
          }));
          const rows = getContinentalStandings(
            pendingEuropeanDraw.competition,
            competitionTeams
          );
          performContinentalPlayoffDraw(
            pendingEuropeanDraw.competition,
            seasonYear,
            currentDate,
            rows
          );
          setDrawVersion((version) => version + 1);
        })
        .catch((error: unknown) => {
          console.error(
            "Could not automatically conduct the European playoff draw.",
            error
          );
          setSkippingTo(null);
          showToast(
            error instanceof Error
              ? error.message
              : "Automatic European playoff draw failed."
          );
        })
        .finally(() => {
          europeanPlayoffDrawsInProgress.current.delete(drawKey);
        });
      return;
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
          "Domestic Cup"
      );
    }
    const blockingDrawEvent = currentDrawEvents.find(
      (event) => !isCupDrawAutoSkipEnabled(event.competitionId)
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
        event.competitionId.endsWith("_qualifying")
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
      const todaysUnplayed = fixtures.filter(
        (f) => f.status !== "played" && f.date === currentDate
      );
      for (const f of todaysUnplayed) {
        const res = simulateSkippedMatch(f, {
          requiresWinner:
            f.comp !== "league" &&
            !(f.comp === "continental" && !f.cupId) &&
            !(f.cupId === "domestic_cup") &&
            !(f.cupId === "efl_cup" && f.cupRoundNumber === 6),
        });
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
            cupId: f.cupId,
            continentalCompetition:
              f.comp === "continental" && !f.cupId
                ? getEuropeanCompetitionId(f.compName)
                : undefined,
            continentalFixtureKey: f.europeanFixtureKey,
            europeanPlayoffTieId: f.europeanPlayoffTieId,
            europeanKnockoutRound: f.europeanKnockoutRound,
            europeanKnockoutTieId: f.europeanKnockoutTieId,
          }
        );
        if (f.comp === "league") {
          simulateOtherMatchesForDate(
            f.date,
            userClub,
            f.opponent,
            f.leagueTeams
          );
        }
      }
      void syncEuropeanMatchesThroughDate(
        currentDate,
        userClubName,
        europeanTeamRoster,
        fixtures,
        true
      )
        .then((updated) => {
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
        userClubName
      );
      simulateBackgroundLeagueMatchesForDate(
        currentDate,
        getSeasonStartYear(currentDate),
        backgroundLeagueRosters,
        team?.league ?? "Premier League"
      );
      simulateBackgroundLeaguePlayoffMatchesForDate(
        currentDate,
        getSeasonStartYear(currentDate),
        backgroundLeagueRosters,
        team?.league ?? "Premier League"
      );
      simulateContinentalPlayoffMatchesThroughDate(currentDate);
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
          !isCupDrawAutoSkipEnabled(event.competitionId)
      );
      const reachedKnockoutDraw = europeanRoundOf16DrawEvents.find(
        (event) =>
          event.date === nextDate &&
          (event.drawType === "round_of_16"
            ? !getStoredContinentalRoundOf16Draw(
                event.competition,
                getSeasonStartYear(nextDate)
              )
            : !getStoredContinentalKnockoutDraw(
                event.competition,
                getSeasonStartYear(nextDate),
                event.drawType
              )) &&
          userEuropeanQualification[event.competition] === true &&
          !autoSkipCompetitions.has(`european_${event.competition}`)
      );
      if (reachedDrawEvent || reachedKnockoutDraw) {
        setSkippingTo(null);
        const dictionary = t as unknown as Record<string, string>;
        showToast(
          reachedKnockoutDraw
            ? dictionary.europeanKnockoutDrawReached ??
                "European knockout draw day reached."
            : dictionary.cupDrawReached ??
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
    europeanPlayoffDrawEvents,
    europeanRoundOf16DrawEvents,
    userEuropeanQualification,
    drawVersion,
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

  if (calendarError) {
    return (
      <div
        role="alert"
        className="rounded-menu border border-danger/40 bg-surface p-4 text-sm text-danger"
      >
        {(t as unknown as Record<string, string>).calendarBackendError ??
          "Calendar processing failed"}: {calendarError}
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
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMatchweeks(true)}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            {(t as unknown as Record<string, string>).jadwalPekan ?? "Matchweek Schedule"}
          </button>
          {(cupDrawEvents.length > 0 ||
            europeanPlayoffDrawEvents.length > 0) && (
            <button
              type="button"
              onClick={() => setShowSkipDrawing(true)}
              className="cursor-pointer rounded-menu border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:border-cyan-400"
            >
              {(t as unknown as Record<string, string>).skipCupDraw ??
                "Skip Drawing"}
            </button>
          )}
          <button
            type="button"
            onClick={() => setBriefingFixture(nextMatch)}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
          >
            {(t as unknown as Record<string, string>).previewBriefing ?? "Preview Briefing"}
          </button>
          <button
            type="button"
            onClick={() =>             showToast(
              ((t as unknown as Record<string, string>).matchPrepToast ??
                "Opened Match Prep for vs {club}").replace("{club}", nextMatch.opponent)
            )}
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
          europeanPlayoffDrawEvents={userEuropeanPlayoffDrawEvents}
          europeanRoundOf16DrawEvents={userEuropeanKnockoutDrawEvents}
          uclLeaguePhaseDrawEvents={uclLeaguePhaseDrawEvents}
          rotateIds={rotateIds}
          currentDate={currentDate}
          endOfSeasonDate={endOfSeasonDate}
          viewDate={calendarFocusDate}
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
              !isCupDrawAutoSkipEnabled(event.competitionId) ||
              event.date === effectiveTargetDate
            ) &&
            !isCupDrawCompleted(event)
        );
        const europeanDrawEvent = [
          ...userEuropeanPlayoffDrawEvents.map((event) => ({
            ...event,
            drawType: "playoff" as const,
          })),
          ...userEuropeanKnockoutDrawEvents,
        ]
          .filter(
            (event) =>
              event.date > currentDate &&
              event.date <= effectiveTargetDate &&
              !autoSkipCompetitions.has(`european_${event.competition}`) &&
              (event.drawType === "playoff"
                ? !getStoredContinentalPlayoffDraw(
                    event.competition,
                    getSeasonStartYear(currentDate)
                  )
                : event.drawType === "round_of_16"
                  ? !getStoredContinentalRoundOf16Draw(
                      event.competition,
                      getSeasonStartYear(currentDate)
                    )
                  : !getStoredContinentalKnockoutDraw(
                      event.competition,
                      getSeasonStartYear(currentDate),
                      event.drawType
                    ))
          )
          .sort((first, second) => first.date.localeCompare(second.date))[0];
        return (
          <SkipToDateModal
            currentDate={currentDate}
            targetDate={effectiveTargetDate}
            skippedMatches={skippedMatches}
            drawEvents={skippedDrawEvents}
            europeanDrawEvent={europeanDrawEvent}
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
          europeanDrawEvents={userEuropeanPlayoffDrawEvents.map((event) => ({
              ...event,
              roundOf16Date: europeanRoundOf16DrawEvents.find(
                (roundOf16Event) =>
                  roundOf16Event.competition === event.competition &&
                  roundOf16Event.drawType === "round_of_16"
              )?.date,
              quarterFinalDate: europeanRoundOf16DrawEvents.find(
                (roundOf16Event) =>
                  roundOf16Event.competition === event.competition &&
                  roundOf16Event.drawType === "quarter_final"
              )?.date,
              semiFinalDate: europeanRoundOf16DrawEvents.find(
                (roundOf16Event) =>
                  roundOf16Event.competition === event.competition &&
                  roundOf16Event.drawType === "semi_final"
              )?.date,
              playoffDateLabel:
                (t as unknown as Record<string, string>)
                  .europeanPlayoffDateShort ?? "Play-off: {date}",
              roundOf16DateLabel:
                (t as unknown as Record<string, string>)
                  .europeanRoundOf16DateShort ?? "Round of 16: {date}",
              quarterFinalDateLabel:
                (t as unknown as Record<string, string>)
                  .europeanQuarterFinalDateShort ?? "Quarter-final: {date}",
              semiFinalDateLabel:
                (t as unknown as Record<string, string>)
                  .europeanSemiFinalDateShort ?? "Semi-final: {date}",
            }))}
          teamRoster={cupTeamRoster}
          europeanTeamRoster={europeanTeamRoster}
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
