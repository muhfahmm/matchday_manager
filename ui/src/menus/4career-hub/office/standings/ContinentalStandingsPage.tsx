import { useEffect, useState } from "react";
import {
  getActiveLang,
  useTranslation,
} from "../../../../i18n/useTranslation";
import type {
  EuropeanCompetitionStage,
  EuropeanQualificationEntries,
} from "../../../../competitionLogic/europe/europeanSlotsLogic";
import type { CupDrawTeamRosterEntry } from "../cup_draw/cupDrawLogic";
import {
  getEuropeanFinalDate,
  getEuropeanMatchdayDateWindow,
  getEuropeanKnockoutDrawDate,
  getEuropeanKnockoutMatchDates,
  isEuropeanLeaguePhaseComplete,
  UCL_LEAGUE_PHASE_RULES,
  type EuropeanCompetitionId,
  type EuropeanKnockoutDrawRound,
} from "../../../../competitionLogic/europe/europeanScheduleLogic";
import {
  getEuropeanQualificationCupId,
  isEuropeanQualificationDrawStored,
  isEuropeanQualificationLegDateReached,
} from "../fixtures/europeanQualificationSchedule";
import {
  CUP_DRAW_UPDATED_EVENT,
  getStoredCupDraw,
} from "../cup_draw/cupDrawLogic";
import type { StandingRow } from "./standingsData";
import { StandingsTable } from "./StandingsTable";
import { ContinentalPlayoffBracket } from "./ContinentalPlayoffBracket";
import { CupBracketView } from "./CupBracketView";
import { EuropeanQualificationBracket } from "./EuropeanQualificationBracket";
import { UclSeasonQualificationPanel } from "./UclSeasonQualificationPanel";
import type { BracketRound } from "./standingsData";
import {
  EUROPEAN_PLAYOFF_RESULT_UPDATED_EVENT,
  getEuropeanPlayoffFixtureId,
  getEuropeanPlayoffPenaltyShootoutScore,
  getRecordedFixtureResult,
  getContinentalKnockoutRoundWinners,
  getSeasonStartYear,
  normalizeFixtureClubName,
} from "../fixtures/fixturesData";
import { UserClubMarker } from "../UserClubMarker";
import { getStoredContinentalPlayoffDraw } from "./continentalPlayoffBracketLogic";
import {
  CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT,
  getEuropeanFinalFixtureId,
  getEuropeanKnockoutFixtureId,
  performContinentalKnockoutDraw,
  performContinentalRoundOf16Draw,
  getContinentalRoundOf16DrawTeams,
  getStoredContinentalKnockoutDraw,
} from "./continentalKnockoutDrawLogic";

type StandingsView =
  | "league"
  | "round-of-16"
  | "playoffs"
  | "playoff-bracket"
  | "qualification-bracket";

interface ContinentalStandingsPageProps {
  competition: EuropeanCompetitionId;
  rows: StandingRow[];
  europeanQualificationEntries: EuropeanQualificationEntries | null;
  teamRoster: CupDrawTeamRosterEntry[];
  showQualificationGrid: boolean;
  userClubName?: string;
  currentDate: string;
}

export function ContinentalStandingsPage({
  competition,
  rows,
  europeanQualificationEntries,
  teamRoster,
  showQualificationGrid,
  userClubName,
  currentDate,
}: ContinentalStandingsPageProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [view, setView] = useState<StandingsView>("league");
  const [knockoutDrawRevision, setKnockoutDrawRevision] = useState(0);
  const [knockoutDrawError, setKnockoutDrawError] = useState<string | null>(
    null
  );
  useEffect(() => {
    const refreshPlayoffResults = () =>
      setKnockoutDrawRevision((revision) => revision + 1);
    window.addEventListener(
      EUROPEAN_PLAYOFF_RESULT_UPDATED_EVENT,
      refreshPlayoffResults
    );
    window.addEventListener(
      CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT,
      refreshPlayoffResults
    );
    window.addEventListener(CUP_DRAW_UPDATED_EVENT, refreshPlayoffResults);
    return () => {
      window.removeEventListener(
        EUROPEAN_PLAYOFF_RESULT_UPDATED_EVENT,
        refreshPlayoffResults
      );
      window.removeEventListener(
        CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT,
        refreshPlayoffResults
      );
      window.removeEventListener(CUP_DRAW_UPDATED_EVENT, refreshPlayoffResults);
    };
  }, []);
  const rules = UCL_LEAGUE_PHASE_RULES;
  const leaguePhaseStartDate = getEuropeanMatchdayDateWindow(
    competition,
    1,
    getSeasonStartYear(currentDate)
  )?.earliest;
  const waitingForLeaguePhase = Boolean(
    leaguePhaseStartDate && currentDate < leaguePhaseStartDate
  );
  const qualificationStageStyles: Record<
    EuropeanCompetitionStage,
    { card: string; badge: string }
  > = {
    league_phase: {
      card: "border-emerald-500/50 bg-emerald-500/10",
      badge: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
    },
    playoff: {
      card: "border-amber-500/50 bg-amber-500/10",
      badge: "border-amber-500/40 bg-amber-500/10 text-amber-300",
    },
    qualifying: {
      card: "border-sky-500/50 bg-sky-500/10",
      badge: "border-sky-500/40 bg-sky-500/10 text-sky-300",
    },
  };
  const countryGroups = new Map<string, {
    country: string;
    clubs: EuropeanQualificationEntries[EuropeanCompetitionId];
  }>();
  for (const entry of europeanQualificationEntries?.[competition] ?? []) {
    const country = entry.country.trim();
    const club = entry.club.trim();
    if (!country || !club) continue;
    const countryKey = country.toLocaleLowerCase();
    const group = countryGroups.get(countryKey) ?? { country, clubs: [] };
    if (!group.clubs.some((existing) => existing.club === club)) {
      group.clubs.push(entry);
    }
    countryGroups.set(countryKey, group);
  }
  const leaguePhaseCountryGroups = [...countryGroups.values()]
    .map((group) => ({
      ...group,
      clubs: group.clubs.sort(
        (first, second) =>
          first.position - second.position ||
          first.club.localeCompare(second.club, "en", {
            sensitivity: "base",
          })
      ),
    }))
    .sort((first, second) =>
      first.country.localeCompare(second.country, "en", {
        sensitivity: "base",
      })
    );
  const qualificationStageCounts: Record<EuropeanCompetitionStage, number> = {
    league_phase: 0,
    playoff: 0,
    qualifying: 0,
  };
  const competitionEntries = leaguePhaseCountryGroups.flatMap(
    (group) => group.clubs
  );
  const qualificationSeasonYear = getSeasonStartYear(currentDate);
  const qualificationCupId = getEuropeanQualificationCupId(competition);
  const storedQualificationDraw = [1, 2, 3, 4].flatMap((roundNumber) =>
    getStoredCupDraw(qualificationCupId, roundNumber, qualificationSeasonYear)
  );
  const qualificationDrawDate = storedQualificationDraw.find(
    (match) => match.drawDate
  )?.drawDate;
  const qualificationDrawStored = isEuropeanQualificationDrawStored(
    europeanQualificationEntries,
    competition,
    qualificationSeasonYear,
    storedQualificationDraw
  );
  for (const group of leaguePhaseCountryGroups) {
    for (const entry of group.clubs) {
      qualificationStageCounts[entry.stage] += 1;
    }
  }
  const directQualificationCount = competitionEntries.filter(
    (entry) => entry.stage === "league_phase"
  ).length;
  const qualifierAdvancementPlaces = Math.max(
    0,
    rules.teamCount - directQualificationCount
  );
  const projectedEliminations = Math.max(
    0,
    competitionEntries.length - rules.teamCount
  );
  const phaseComplete = isEuropeanLeaguePhaseComplete(rows);
  const filteredRows = rows.filter((row) => {
    if (view === "round-of-16") {
      return row.pos <= rules.directRoundOf16Positions;
    }
    if (view === "playoffs") {
      return (
        row.pos > rules.directRoundOf16Positions &&
        row.pos <= rules.knockoutPlayoffPositions
      );
    }
    return true;
  });
  const directRoundOf16Rows = rows.filter(
    (row) => row.pos <= rules.directRoundOf16Positions
  );
  const playoffDraw = getStoredContinentalPlayoffDraw(
    competition,
    getSeasonStartYear(currentDate)
  );
  const playoffWinnerRows = (playoffDraw?.ties ?? []).flatMap((tie) => {
    const firstLeg = getRecordedFixtureResult(
      getEuropeanPlayoffFixtureId(
        competition,
        getSeasonStartYear(currentDate),
        tie.id,
        1
      )
    );
    const secondLeg = getRecordedFixtureResult(
      getEuropeanPlayoffFixtureId(
        competition,
        getSeasonStartYear(currentDate),
        tie.id,
        2
      )
    );
    if (!firstLeg || !secondLeg) return [];
    const firstScore = /^(\d+)-(\d+)/.exec(firstLeg.score);
    const secondScore = /^(\d+)-(\d+)/.exec(secondLeg.score);
    if (!firstScore || !secondScore) return [];
    const seededGoals = Number(firstScore[2]) + Number(secondScore[1]);
    const unseededGoals = Number(firstScore[1]) + Number(secondScore[2]);
    const secondLegShootout =
      /\((\d+)-(\d+)p\)/.exec(secondLeg.score);
    const shootout = secondLegShootout
      ? {
          home: Number(secondLegShootout[1]),
          away: Number(secondLegShootout[2]),
        }
      : getEuropeanPlayoffPenaltyShootoutScore(
          getEuropeanPlayoffFixtureId(
            competition,
            getSeasonStartYear(currentDate),
            tie.id,
            2
          )
        );
    const winner =
      seededGoals === unseededGoals
        ? shootout.home > shootout.away
          ? tie.seededTeam.club
          : tie.unseededTeam.club
        : seededGoals > unseededGoals
          ? tie.seededTeam.club
          : tie.unseededTeam.club;
    return rows.filter(
      (row) =>
        normalizeFixtureClubName(row.club) ===
        normalizeFixtureClubName(winner)
    );
  });
  const roundOf16Rows = [...directRoundOf16Rows, ...playoffWinnerRows];
  const { seededTeams, unseededTeams } = getContinentalRoundOf16DrawTeams(
    rows,
    playoffWinnerRows
  );
  const roundOf16DrawDate =
    roundOf16Rows.length === rules.directRoundOf16Positions * 2
      ? getEuropeanKnockoutDrawDate(
          competition,
          getSeasonStartYear(currentDate),
          "round_of_16"
        )
      : undefined;
  const roundOf16Slots = Array.from(
    { length: rules.directRoundOf16Positions * 2 },
    (_, index) => {
      const row = roundOf16Rows[index];
      return {
        position: index + 1,
        club: row?.club,
        isDirectQualifier: index < rules.directRoundOf16Positions,
      };
    }
  );
  const season = getSeasonStartYear(currentDate);
  const knockoutRounds: {
    round: Exclude<EuropeanKnockoutDrawRound, "final">;
    label: string;
    tieCount: number;
  }[] = [
    {
      round: "round_of_16",
      label: t.europeanRoundOf16 ?? "Round of 16",
      tieCount: 8,
    },
    {
      round: "quarter_final",
      label: t.europeanQuarterFinal ?? "Quarter-finals",
      tieCount: 4,
    },
    {
      round: "semi_final",
      label: t.europeanSemiFinal ?? "Semi-finals",
      tieCount: 2,
    },
  ];
  const getKnockoutBracketMatches = (
    round: Exclude<EuropeanKnockoutDrawRound, "final">,
    tieCount: number
  ): BracketRound["matches"] => {
    const draw = getStoredContinentalKnockoutDraw(competition, season, round);
    if (!draw) {
      return Array.from({ length: tieCount }, (_, index) => ({
        id: `${competition}-${season}-${round}-${index + 1}`,
        home: "TBA",
        away: "TBA",
      }));
    }
    return draw.ties.map((tie) => {
      const firstLeg = getRecordedFixtureResult(
        getEuropeanKnockoutFixtureId(
          competition,
          season,
          round,
          tie.id,
          1
        )
      );
      const secondLeg = getRecordedFixtureResult(
        getEuropeanKnockoutFixtureId(
          competition,
          season,
          round,
          tie.id,
          2
        )
      );
      const firstScore = firstLeg && /^(\d+)-(\d+)/.exec(firstLeg.score);
      const secondScore = secondLeg && /^(\d+)-(\d+)/.exec(secondLeg.score);
      const seededGoals =
        (firstScore ? Number(firstScore[2]) : 0) +
        (secondScore ? Number(secondScore[1]) : 0);
      const unseededGoals =
        (firstScore ? Number(firstScore[1]) : 0) +
        (secondScore ? Number(secondScore[2]) : 0);
      const penaltyScore =
        secondLeg && /\((\d+)-(\d+)p\)/.exec(secondLeg.score);
      const score =
        firstScore || secondScore
          ? `${seededGoals}-${unseededGoals}${
              penaltyScore
                ? ` (${penaltyScore[1]}-${penaltyScore[2]}p)`
                : ""
            }`
          : undefined;
      const [date, secondLegDate] = getEuropeanKnockoutMatchDates(
        competition,
        season,
        round,
        tie.seededTeam.club,
        tie.unseededTeam.club
      );
      return {
        id: tie.id,
        home: tie.seededTeam.club,
        away: tie.unseededTeam.club,
        score,
        firstLegScore: firstLeg?.score,
        secondLegScore: secondLeg?.score,
        date,
        secondLegDate,
      };
    });
  };
  const knockoutDraw = getStoredContinentalKnockoutDraw(
    competition,
    season,
    "round_of_16"
  );
  useEffect(() => {
    if (view !== "round-of-16" || !phaseComplete) return;
    try {
      const roundOf16Date = getEuropeanKnockoutDrawDate(
        competition,
        season,
        "round_of_16"
      );
      if (
        roundOf16Date &&
        currentDate >= roundOf16Date &&
        !getStoredContinentalKnockoutDraw(
          competition,
          season,
          "round_of_16"
        ) &&
        seededTeams.length === 8 &&
        unseededTeams.length === 8
      ) {
        performContinentalRoundOf16Draw(
          competition,
          season,
          currentDate,
          seededTeams,
          unseededTeams
        );
      }

      for (const [round, previousRound, requiredTeamCount] of [
        ["quarter_final", "round_of_16", 8],
        ["semi_final", "quarter_final", 4],
      ] as const) {
        const drawDate = getEuropeanKnockoutDrawDate(
          competition,
          season,
          round
        );
        const advancingTeams = getContinentalKnockoutRoundWinners(
          competition,
          season,
          previousRound
        );
        if (
          drawDate &&
          currentDate >= drawDate &&
          advancingTeams.length === requiredTeamCount &&
          !getStoredContinentalKnockoutDraw(competition, season, round)
        ) {
          performContinentalKnockoutDraw(
            competition,
            season,
            round,
            currentDate,
            advancingTeams
          );
        }
      }
      setKnockoutDrawError(null);
    } catch (error: unknown) {
      console.error(
        `Could not advance the ${competition.toUpperCase()} knockout bracket.`,
        error
      );
      setKnockoutDrawError(
        error instanceof Error
          ? error.message
          : "The knockout bracket could not be updated."
      );
    }
  }, [
    competition,
    currentDate,
    knockoutDrawRevision,
    phaseComplete,
    seededTeams,
    season,
    unseededTeams,
    view,
  ]);
  const finalists = getContinentalKnockoutRoundWinners(
    competition,
    season,
    "semi_final"
  );
  const finalResult = getRecordedFixtureResult(
    getEuropeanFinalFixtureId(competition, season)
  );
  const knockoutBracketRounds: BracketRound[] = [
    ...knockoutRounds.map(({ round, label, tieCount }) => ({
      name: label,
      matches: getKnockoutBracketMatches(round, tieCount),
    })),
    {
      name: t.europeanFinal ?? "Final",
      matches: [
        {
          id: `${competition}-${season}-final`,
          home: finalists[0]?.club ?? "TBA",
          away: finalists[1]?.club ?? "TBA",
          score: finalResult?.score,
          date: getEuropeanFinalDate(competition, season),
        },
      ],
    },
  ];
  const renderTeamCards = (
    teams: StandingRow[],
    badge: string,
    badgeStyle: string
  ) => (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {teams.map((row) => {
        const isUserClub =
          Boolean(userClubName) &&
          normalizeFixtureClubName(row.club) ===
            normalizeFixtureClubName(userClubName ?? "");
        return (
          <article
            key={row.club}
            className={`flex items-center justify-between gap-2 rounded-menu border border-hairline bg-elevated/50 px-3 py-3 ${
              isUserClub ? "ring-1 ring-accent/60" : ""
            }`}
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="tabular text-xs text-ink-muted">
                {row.pos}.
              </span>
              <span
                className={`truncate text-sm font-extrabold ${
                  isUserClub ? "text-accent-bright" : "text-ink"
                }`}
              >
                {row.club}
              </span>
              {isUserClub && (
                <UserClubMarker label={t.cupDrawUserTeam ?? "Your club"} />
              )}
            </span>
            <span className={`shrink-0 text-xs font-extrabold ${badgeStyle}`}>
              {badge}
            </span>
          </article>
        );
      })}
    </div>
  );
  const tabs: { key: StandingsView; label: string }[] = [
    {
      key: "league",
      label: t.europeanLeaguePhase ?? "League Phase",
    },
    {
      key: "round-of-16",
      label: t.europeanRoundOf16 ?? "Round of 16",
    },
    {
      key: "playoffs",
      label: t.europeanKnockoutPlayoffs ?? "Knockout Play-offs",
    },
    {
      key: "playoff-bracket",
      label: t.europeanPlayoffBracket ?? "Play-off Bracket",
    },
    {
      key: "qualification-bracket",
      label: t.europeanQualificationBracket ?? "Qualification Bracket",
    },
  ];

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={view === tab.key}
            onClick={() => setView(tab.key)}
            className={`cursor-pointer rounded-menu px-3 py-1.5 text-xs font-semibold transition ${
              view === tab.key
                ? "bg-accent text-canvas"
                : "border border-hairline bg-elevated text-ink-muted hover:text-ink"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-ink-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-emerald-400" />
          {t.europeanDirectQualification ?? "1–8: Direct to Round of 16"}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-amber-400" />
          {t.europeanPlayoffQualification ?? "9–24: Knockout play-offs"}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-red-400" />
          {t.europeanEliminatedRange ?? "25–36: Eliminated"}
        </span>
      </div>

      {!phaseComplete && (
        <p className="text-[11px] text-ink-muted" role="status">
          {t.europeanProvisionalStandings ??
            "Positions are provisional until all 8 matchdays are complete."}
        </p>
      )}

      {view === "league" &&
      waitingForLeaguePhase &&
      showQualificationGrid ? (
        <section className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-extrabold text-accent-bright">
              {t.europeanLeaguePhaseGridTitle ?? "League-phase grid"}
            </h3>
            <p className="text-[11px] text-ink-muted" role="status">
              {t.europeanLeaguePhaseGridWait ??
                "The standings will appear when the league phase begins."}{" "}
              {leaguePhaseStartDate}
            </p>
          </div>
          {!europeanQualificationEntries ? (
            <p className="text-xs text-amber-200" role="status">
              {t.europeanQualificationDataUnavailable ??
                "Qualification data from the previous season is unavailable for this save."}
            </p>
          ) : leaguePhaseCountryGroups.length > 0 ? (
            <>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label={
                  t.europeanQualificationLegend ??
                  "European qualification status"
                }
              >
                {(
                  ["league_phase", "playoff", "qualifying"] as const
                ).map((stage) => {
                  const stageLabel =
                    stage === "league_phase"
                      ? t.europeanLeaguePhaseStage ?? "League phase"
                      : stage === "playoff"
                        ? t.europeanQualificationPlayoff ?? "Play-off"
                        : t.europeanQualificationQualifying ?? "Qualifying";
                  const stageCountLabel = (
                    t.europeanQualificationStageCount ??
                    "{stage} · {count} teams"
                  )
                    .replace("{stage}", stageLabel)
                    .replace(
                      "{count}",
                      String(qualificationStageCounts[stage])
                    );
                  return (
                    <span
                      key={stage}
                      className={`rounded-full border px-2 py-1 text-[10px] font-bold ${qualificationStageStyles[stage].badge}`}
                    >
                      {stageCountLabel}
                    </span>
                  );
                })}
              </div>
              <p
                className="rounded-menu border border-hairline bg-elevated/30 px-3 py-2 text-[11px] text-ink-muted"
                role="status"
              >
                {(t.europeanQualificationSummary ??
                  "{entrants} entrants · {direct} direct · {qualify} qualify · {eliminated} eliminated")
                  .replace("{entrants}", String(competitionEntries.length))
                  .replace("{direct}", String(directQualificationCount))
                  .replace("{qualify}", String(qualifierAdvancementPlaces))
                  .replace("{eliminated}", String(projectedEliminations))}
              </p>
              <p className="text-[10px] text-ink-muted">
                {t.europeanQualificationSimulationNote ??
                  (getActiveLang() === "id"
                    ? "Hasil kualifikasi disimulasikan saat pergantian musim. Jadwal kompetisi klubmu tersedia di Kalender dan bisa dilewati; kompetisi lain diproses di latar belakang."
                    : "Qualification results are simulated at season transition. Your competition fixtures appear in the Calendar and can be skipped; other competitions run in the background.")}
              </p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {leaguePhaseCountryGroups.map((group, index) => (
                <section
                  key={group.country}
                  className="rounded-menu border border-hairline bg-elevated/30 p-3"
                >
                  <header className="mb-2 flex items-center gap-2 border-b border-hairline pb-2">
                    <span className="tabular text-xs font-bold text-accent-bright">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h4 className="min-w-0 flex-1 truncate text-sm font-extrabold text-ink">
                      {group.country}
                    </h4>
                    <span className="tabular text-[10px] text-ink-muted">
                      {group.clubs.length}
                    </span>
                  </header>
                  <div className="flex flex-col gap-1.5">
                    {group.clubs.map((entry) => {
                      const isUserClub =
                        Boolean(userClubName) &&
                        normalizeFixtureClubName(entry.club) ===
                          normalizeFixtureClubName(userClubName ?? "");
                      const stageLabel =
                        entry.stage === "league_phase"
                          ? t.europeanLeaguePhaseStage ?? "League phase"
                          : entry.stage === "playoff"
                            ? t.europeanQualificationPlayoff ??
                              "Play-off entry"
                            : entry.qualifyingRound
                              ? (
                                t.europeanQualificationRound ??
                                "Qualifying · {round}"
                              ).replace(
                                "{round}",
                                `Q${entry.qualifyingRound}`
                              )
                              : t.europeanQualificationQualifying ??
                              "Qualifying";
                      const stageStyle =
                        qualificationStageStyles[entry.stage];
                      const visibleQualificationResults = (
                        entry.qualificationResults ?? []
                      ).filter(
                        (result) =>
                          qualificationDrawStored &&
                          Boolean(qualificationDrawDate) &&
                          isEuropeanQualificationLegDateReached(
                            result.round,
                            result.matchIndex ?? 0,
                            qualificationSeasonYear,
                            currentDate,
                            2,
                            qualificationDrawDate
                          )
                      );
                      const qualificationResultsComplete =
                        visibleQualificationResults.length > 0 &&
                        visibleQualificationResults.length ===
                          (entry.qualificationResults ?? []).length;
                      const outcomeLabel =
                        qualificationResultsComplete &&
                        entry.qualificationStatus === "qualified"
                          ? t.europeanQualificationQualified ?? "Qualified"
                          : qualificationResultsComplete &&
                              entry.qualificationStatus === "eliminated"
                            ? t.europeanQualificationEliminated ?? "Eliminated"
                            : undefined;
                      return (
                        <div
                          key={entry.club}
                          className={`flex min-h-9 items-center justify-between gap-2 rounded-menu border px-2.5 py-1.5 ${stageStyle.card} ${
                            isUserClub ? "ring-1 ring-accent/60" : ""
                          }`}
                        >
                          <span className="tabular shrink-0 text-[10px] text-ink-muted">
                            {entry.position}.
                          </span>
                          <span
                            className={`min-w-0 truncate text-xs font-bold ${
                              isUserClub
                                ? "text-accent-bright"
                                : "text-ink"
                            }`}
                          >
                            {entry.club}
                          </span>
                          <span
                            className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${stageStyle.badge}`}
                          >
                            {stageLabel}
                          </span>
                          {outcomeLabel && (
                            <span
                              className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${
                                entry.qualificationStatus === "qualified"
                                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                                  : "border-red-500/40 bg-red-500/10 text-red-300"
                              }`}
                            >
                              {outcomeLabel}
                            </span>
                          )}
                          {isUserClub && (
                            <UserClubMarker
                              label={t.cupDrawUserTeam ?? "Your club"}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
            </>
          ) : (
            <p className="text-xs text-ink-muted" role="status">
              {t.europeanLeaguePhaseGridEmpty ??
                "No clubs are assigned to this competition."}
            </p>
          )}
        </section>
      ) : view === "qualification-bracket" ? (
        <>
          <UclSeasonQualificationPanel
            competition={competition}
            entries={europeanQualificationEntries}
            seasonYear={getSeasonStartYear(currentDate)}
            teamRoster={teamRoster}
          />
          <EuropeanQualificationBracket
            competition={competition}
            entries={europeanQualificationEntries}
            seasonYear={getSeasonStartYear(currentDate)}
            currentDate={currentDate}
            userClubName={userClubName}
          />
        </>
      ) : view === "playoff-bracket" ? (
        !phaseComplete ? (
          <p className="text-xs text-ink-muted" role="status">
            {t.europeanKnockoutStagesWaitingForLeaguePhase ??
              "Knockout participants will be confirmed after all 8 League Phase matchdays."}
          </p>
        ) : (
          <ContinentalPlayoffBracket
            competition={competition}
            rows={rows}
            userClubName={userClubName}
            currentDate={currentDate}
            seasonYear={getSeasonStartYear(currentDate)}
          />
        )
      ) : view === "round-of-16" ? (
        !phaseComplete ? (
          <p className="text-xs text-ink-muted" role="status">
            {t.europeanKnockoutStagesWaitingForLeaguePhase ??
              "Knockout participants will be confirmed after all 8 League Phase matchdays."}
          </p>
        ) : knockoutDraw ? (
          <CupBracketView
            rounds={knockoutBracketRounds}
            userClubName={userClubName}
            emptyMessage={t.europeanTeamToBeAnnounced ?? "TBA"}
          />
        ) : (
        <>
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-extrabold text-emerald-300">
              {t.europeanDirectRoundOf16Title ?? "Direct to Round of 16"}
            </h3>
            <p className="text-[11px] text-ink-muted">
              {t.europeanDirectRoundOf16Description ??
                "Direct qualifiers and confirmed play-off winners are listed as results are recorded."}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {roundOf16Slots.map((slot) => {
              const isUserClub =
                Boolean(slot.club && userClubName) &&
                normalizeFixtureClubName(slot.club ?? "") ===
                  normalizeFixtureClubName(userClubName ?? "");
              return (
                <article
                  key={slot.position}
                  className={`flex items-center justify-between gap-2 rounded-menu border px-3 py-3 ${
                    slot.club
                      ? "border-emerald-500/35 bg-elevated/50"
                      : "border-dashed border-hairline bg-elevated/20"
                  } ${isUserClub ? "ring-1 ring-accent/60" : ""}`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="tabular text-xs text-ink-muted">
                      {slot.position}.
                    </span>
                    <span
                      className={`truncate text-sm font-extrabold ${
                        isUserClub ? "text-accent-bright" : "text-ink"
                      }`}
                    >
                      {slot.club ??
                        (t.europeanTeamToBeAnnounced ?? "TBA")}
                    </span>
                    {isUserClub && (
                      <UserClubMarker
                        label={t.cupDrawUserTeam ?? "Your club"}
                      />
                    )}
                  </span>
                  <span
                    className={`shrink-0 text-xs font-extrabold ${
                      slot.isDirectQualifier
                        ? "text-emerald-300"
                        : slot.club
                          ? "text-accent-bright"
                          : "text-ink-muted"
                    }`}
                  >
                    {slot.isDirectQualifier
                      ? t.europeanR16Badge ?? "R16"
                      : slot.club
                        ? t.europeanPlayoffWinner ?? "PLAY-OFF WINNER"
                        : t.europeanTeamToBeAnnounced ?? "TBA"}
                  </span>
                </article>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-menu border border-hairline bg-elevated/40 px-4 py-3">
            <div>
              <p className="text-xs font-bold text-ink">
                {t.europeanRoundOf16DrawDate ?? "Round of 16 draw date"}:{" "}
                <span className="tabular text-accent-bright">
                  {roundOf16DrawDate ?? "—"}
                </span>
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">
                {roundOf16Rows.length === rules.directRoundOf16Positions * 2
                  ? `${t.europeanKnockoutDrawScheduled ?? "Draw scheduled for"} ${roundOf16DrawDate ?? "—"}`
                  : t.europeanRoundOf16DrawWait ??
                    "Opponent pairings will be available after the play-off round."}
              </p>
            </div>
          </div>
          {knockoutDrawError && (
            <p className="text-xs text-red-300" role="alert">
              {knockoutDrawError}
            </p>
          )}
        </>
        )
      ) : view === "playoffs" ? (
        !phaseComplete ? (
          <p className="text-xs text-ink-muted" role="status">
            {t.europeanKnockoutStagesWaitingForLeaguePhase ??
              "Knockout participants will be confirmed after all 8 League Phase matchdays."}
          </p>
        ) : (
        <>
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-extrabold text-amber-300">
              {t.europeanKnockoutPlayoffs ?? "Knockout Play-offs"}
            </h3>
            <p className="text-[11px] text-ink-muted">
              {t.europeanPlayoffParticipantsDescription ??
                "Teams ranked 9–24 enter the knockout play-offs."}
            </p>
          </div>
          {renderTeamCards(
            filteredRows,
            t.europeanPlayoffBadge ?? "PLAY-OFF",
            "text-amber-300"
          )}
        </>
        )
      ) : (
        <StandingsTable
          rows={filteredRows}
          userClubName={userClubName}
          europeanCompetition={competition}
        />
      )}
    </section>
  );
}
