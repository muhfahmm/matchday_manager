import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "../../../../../i18n/useTranslation";
import {
  getEuropeanKnockoutDrawDate,
  getUclKnockoutScheduleSlots,
  type EuropeanCompetitionId,
} from "../../../../../competitionLogic/europe/europeanScheduleLogic";
import {
  clearEuropeanKnockoutResults,
  clearEuropeanKnockoutResultsFromRound,
  getRecordedFixtureResult,
  normalizeFixtureClubName,
  reconcileContinentalKnockoutDraws,
  EUROPEAN_PLAYOFF_RESULT_UPDATED_EVENT,
} from "../../fixtures/fixturesData";
import { UserClubMarker } from "../../UserClubMarker";
import type { StandingRow } from "../shared/standingsData";
import {
  CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
  getStoredContinentalPlayoffDraw,
} from "./continentalPlayoffBracketLogic";
import {
  CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT,
  getEuropeanFinalFixtureId,
  getStoredContinentalKnockoutDraw,
  performContinentalKnockoutDraw,
  performContinentalRoundOf16Draw,
} from "./continentalKnockoutDrawLogic";
import {
  calculateContinentalKnockoutAggregate,
  getContinentalKnockoutAggregateWinner,
} from "./continentalKnockoutAggregate.ts";
import { CupBracketView } from "../shared/CupBracketView";
import type { BracketMatch, BracketRound } from "../shared/standingsData";

interface ContinentalRoundOf16Props {
  competition: EuropeanCompetitionId;
  rows: StandingRow[];
  userClubName?: string;
  currentDate: string;
  seasonYear: number;
  drawTargetStage?: "playoff" | "round_of_16" | "quarter_final" | "semi_final";
}

type DrawPhase = "participants" | "ready" | "drawing" | "complete";
type KnockoutClub = Pick<StandingRow, "club" | "pos">;

function getScore(fixtureId: string) {
  const result = getRecordedFixtureResult(fixtureId);
  if (!result) return null;
  if (result.homeScore !== undefined && result.awayScore !== undefined) {
    return { home: result.homeScore, away: result.awayScore };
  }
  const match = /^(\d+)-(\d+)/.exec(result.score);
  return match
    ? { home: Number(match[1]), away: Number(match[2]) }
    : null;
}

function getScoreLabel(fixtureId: string) {
  return getRecordedFixtureResult(fixtureId)?.score;
}

function getTwoLegWinner(
  competition: EuropeanCompetitionId,
  seasonYear: number,
  round: "round_of_16" | "quarter_final" | "semi_final",
  tieId: string,
  firstTeam: KnockoutClub,
  secondTeam: KnockoutClub
): KnockoutClub | undefined {
  const fixturePrefix =
    `fix-euro-knockout-${competition}-${seasonYear}-${round}-${tieId}`;
  const firstLegResult = getRecordedFixtureResult(`${fixturePrefix}-leg1`);
  const secondLegResult = getRecordedFixtureResult(`${fixturePrefix}-leg2`);
  if (!firstLegResult || !secondLegResult) return undefined;

  const firstLeg = {
    ...firstLegResult,
    homeClub: firstLegResult.homeClub ?? secondTeam.club,
    awayClub: firstLegResult.awayClub ?? firstTeam.club,
  };
  const secondLeg = {
    ...secondLegResult,
    homeClub: secondLegResult.homeClub ?? firstTeam.club,
    awayClub: secondLegResult.awayClub ?? secondTeam.club,
  };
  const winnerClub = getContinentalKnockoutAggregateWinner(
    firstTeam.club,
    secondTeam.club,
    firstLeg,
    secondLeg
  );
  return winnerClub
    ? normalizeFixtureClubName(winnerClub) ===
      normalizeFixtureClubName(firstTeam.club)
      ? firstTeam
      : secondTeam
    : undefined;
}

export function ContinentalRoundOf16({
  competition,
  rows,
  userClubName,
  currentDate,
  seasonYear,
  drawTargetStage,
}: ContinentalRoundOf16Props) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [revision, setRevision] = useState(0);
  const [drawError, setDrawError] = useState<string | null>(null);
  const [stageDrawing, setStageDrawing] = useState<
    "quarter_final" | "semi_final" | null
  >(null);
  const [drawPhase, setDrawPhase] = useState<DrawPhase>(() =>
    getStoredContinentalKnockoutDraw(competition, seasonYear, "round_of_16")
      ? "complete"
      : "participants"
  );

  useEffect(() => {
    const refresh = () => {
      setRevision((value) => value + 1);
      if (
        getStoredContinentalKnockoutDraw(
          competition,
          seasonYear,
          "round_of_16"
        )
      ) {
        setDrawPhase("complete");
      }
    };
    window.addEventListener(CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT, refresh);
    window.addEventListener(EUROPEAN_PLAYOFF_RESULT_UPDATED_EVENT, refresh);
    window.addEventListener(CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT, refresh);
    return () => {
      window.removeEventListener(
        CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
        refresh
      );
      window.removeEventListener(
        EUROPEAN_PLAYOFF_RESULT_UPDATED_EVENT,
        refresh
      );
      window.removeEventListener(
        CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT,
        refresh
      );
    };
  }, [competition, seasonYear]);

  const knockoutDrawErrorText =
    t.europeanKnockoutDrawError ??
    "The European knockout draw could not be completed.";
  useEffect(() => {
    try {
      if (
        reconcileContinentalKnockoutDraws(
          competition,
          seasonYear,
          currentDate
        )
      ) {
        setRevision((value) => value + 1);
      }
    } catch (error) {
      console.error("Could not reconcile saved continental knockout draws.", error);
      setDrawError(knockoutDrawErrorText);
    }
  }, [competition, currentDate, knockoutDrawErrorText, revision, seasonYear]);

  const directTeams = useMemo(
    () => rows.filter((row) => row.pos >= 1 && row.pos <= 8).sort((a, b) => a.pos - b.pos),
    [revision, rows]
  );
  const playoffDraw = useMemo(
    () => getStoredContinentalPlayoffDraw(competition, seasonYear),
    [competition, revision, seasonYear]
  );
  const playoffWinners = useMemo(
    () =>
      playoffDraw
        ? playoffDraw.ties.flatMap((tie) => {
            const leg1 = getScore(
              `fix-euro-playoff-${competition}-${seasonYear}-${tie.id}-leg1`
            );
            const leg2 = getScore(
              `fix-euro-playoff-${competition}-${seasonYear}-${tie.id}-leg2`
            );
            if (!leg1 || !leg2) return [];

            const seededAggregate = leg1.away + leg2.home;
            const unseededAggregate = leg1.home + leg2.away;
            const winner =
              seededAggregate > unseededAggregate
                ? tie.seededTeam
                : unseededAggregate > seededAggregate
                  ? tie.unseededTeam
                  : leg2.home > leg2.away
                    ? tie.seededTeam
                    : leg2.away > leg2.home
                      ? tie.unseededTeam
                      : tie.seededTeam;
            const row = rows.find(
              (entry) =>
                normalizeFixtureClubName(entry.club) ===
                normalizeFixtureClubName(winner.club)
            );
            return row ? [row] : [];
          })
        : [],
    [competition, playoffDraw, rows, seasonYear]
  );
  const allPlayoffsComplete =
    Boolean(playoffDraw) && playoffWinners.length === 8;
  const roundOf16DrawDate = playoffDraw
    ? getEuropeanKnockoutDrawDate(competition, seasonYear, "round_of_16")
    : undefined;
  const roundOf16Draw = useMemo(
    () =>
      getStoredContinentalKnockoutDraw(
        competition,
        seasonYear,
        "round_of_16"
      ),
    [competition, revision, seasonYear]
  );
  const qualifiedTeams = [...directTeams, ...playoffWinners].sort(
    (left, right) => left.pos - right.pos
  );
  const isUserClub = (clubName: string) =>
    Boolean(userClubName) &&
    normalizeFixtureClubName(clubName) ===
      normalizeFixtureClubName(userClubName ?? "");

  const canDraw =
    allPlayoffsComplete &&
    Boolean(roundOf16DrawDate) &&
    currentDate >= (roundOf16DrawDate ?? "9999-12-31") &&
    directTeams.length === 8;

  const performDraw = () => {
    try {
      clearEuropeanKnockoutResults(competition, seasonYear);
      performContinentalRoundOf16Draw(
        competition,
        seasonYear,
        roundOf16DrawDate ?? currentDate,
        directTeams,
        playoffWinners
      );
      setDrawError(null);
      setDrawPhase("complete");
      setRevision((value) => value + 1);
    } catch (error) {
      console.error("Could not conduct the Round of 16 draw.", error);
      setDrawError(
        t.europeanRoundOf16DrawError ??
          "The Round of 16 draw could not be completed."
      );
      setDrawPhase("ready");
    }
  };

  const startDraw = () => {
    setDrawError(null);
    setDrawPhase("drawing");
    window.setTimeout(performDraw, 600);
  };

  const renderQualifiedTeams = (teams: StandingRow[]) => (
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {teams.map((team) => (
        <div
          key={`${team.pos}-${team.club}`}
          className="flex items-center justify-between gap-2 rounded-menu border border-hairline bg-surface px-3 py-2.5"
        >
          <span
            className={`flex min-w-0 items-center gap-2 text-sm ${
              isUserClub(team.club)
                ? "font-bold text-accent-bright"
                : "font-semibold text-ink"
            }`}
          >
            <span className="w-5 shrink-0 text-right tabular text-ink-muted">
              {team.pos}.
            </span>
            <span className="truncate">{team.club}</span>
            {isUserClub(team.club) && (
              <UserClubMarker
                label={t.cupDrawUserTeam ?? "Your club in this draw"}
              />
            )}
          </span>
          <span className="shrink-0 text-xs font-bold text-emerald-300">
            {t.europeanR16Badge ?? "R16"}
          </span>
        </div>
      ))}
    </div>
  );

  const winnerLabel = (
    round: "round_of_16" | "quarter_final" | "semi_final",
    number: number
  ) => {
    const key =
      round === "round_of_16"
        ? "europeanWinnerOfRoundOf16"
        : round === "quarter_final"
          ? "europeanWinnerOfQuarterFinal"
          : "europeanWinnerOfSemiFinal";
    const fallback =
      round === "round_of_16"
        ? "Winner of Round of 16 tie {number}"
        : round === "quarter_final"
          ? "Winner of quarter-final tie {number}"
          : "Winner of semi-final tie {number}";
    return (t[key] ?? fallback).replace("{number}", String(number));
  };
  const toClubName = (team: KnockoutClub | undefined, fallback: string) =>
    team?.club ?? fallback;
  const makeTwoLegMatch = (
    round: "round_of_16" | "quarter_final" | "semi_final",
    tieId: string,
    firstTeam: KnockoutClub | undefined,
    secondTeam: KnockoutClub | undefined,
    firstPlaceholder: string,
    secondPlaceholder: string
  ) => {
    const fixturePrefix =
      `fix-euro-knockout-${competition}-${seasonYear}-${round}-${tieId}`;
    const firstLegId = `${fixturePrefix}-leg1`;
    const secondLegId = `${fixturePrefix}-leg2`;
    const firstLegResult = getRecordedFixtureResult(firstLegId);
    const secondLegResult = getRecordedFixtureResult(secondLegId);
    const firstLeg = getScore(firstLegId);
    const secondLeg = getScore(secondLegId);
    const firstLegLabel = getScoreLabel(firstLegId);
    const secondLegLabel = getScoreLabel(secondLegId);
    const firstLegHome =
      firstTeam && secondTeam
        ? normalizeFixtureClubName(
            firstLegResult?.homeClub ?? secondTeam.club
          ) === normalizeFixtureClubName(firstTeam.club)
          ? firstTeam
          : secondTeam
        : undefined;
    const secondLegHome =
      firstTeam && secondTeam
        ? normalizeFixtureClubName(
            secondLegResult?.homeClub ?? firstTeam.club
          ) === normalizeFixtureClubName(firstTeam.club)
          ? firstTeam
          : secondTeam
        : undefined;
    const winner =
      firstTeam && secondTeam
        ? getTwoLegWinner(
            competition,
            seasonYear,
            round,
            tieId,
            firstTeam,
            secondTeam
          )
        : undefined;
    const firstLegAggregateInput =
      firstLeg && firstTeam && secondTeam && firstLegHome
        ? {
            ...firstLegResult,
            homeClub: firstLegResult?.homeClub ?? firstLegHome.club,
            awayClub:
              firstLegResult?.awayClub ??
              (firstLegHome === firstTeam ? secondTeam.club : firstTeam.club),
            homeScore: firstLeg.home,
            awayScore: firstLeg.away,
            score: firstLegResult?.score ?? `${firstLeg.home}-${firstLeg.away}`,
          }
        : undefined;
    const secondLegAggregateInput =
      secondLeg && firstTeam && secondTeam && secondLegHome
        ? {
            ...secondLegResult,
            homeClub: secondLegResult?.homeClub ?? secondLegHome.club,
            awayClub:
              secondLegResult?.awayClub ??
              (secondLegHome === firstTeam ? secondTeam.club : firstTeam.club),
            homeScore: secondLeg.home,
            awayScore: secondLeg.away,
            score:
              secondLegResult?.score ?? `${secondLeg.home}-${secondLeg.away}`,
          }
        : undefined;
    const aggregate =
      firstTeam && secondTeam
        ? calculateContinentalKnockoutAggregate(
            firstTeam.club,
            secondTeam.club,
            firstLegAggregateInput,
            secondLegAggregateInput
          )
        : undefined;
    const firstTeamAggregate = aggregate?.firstTeamGoals;
    const secondTeamAggregate = aggregate?.secondTeamGoals;
    const firstLegDate = firstLegHome
      ? getUclKnockoutScheduleSlots(seasonYear, firstLegHome.club).find(
            (slot) => slot.round === round && slot.leg === 1
          )?.date
      : undefined;
    const secondLegDate = secondLegHome
      ? getUclKnockoutScheduleSlots(seasonYear, secondLegHome.club).find(
            (slot) => slot.round === round && slot.leg === 2
          )?.date
      : undefined;
    let aggregateLabel =
      firstTeamAggregate !== undefined &&
      secondTeamAggregate !== undefined
        ? `${firstTeamAggregate}-${secondTeamAggregate}`
        : undefined;
    const penalties = secondLegResult
      ? /\((\d+)-(\d+)p\)/.exec(secondLegResult.score)
      : null;
    if (
      aggregateLabel &&
      firstTeam &&
      secondTeam &&
      penalties &&
      secondLegResult
    ) {
      const firstTeamPenalties =
        normalizeFixtureClubName(secondLegResult.homeClub ?? "") ===
        normalizeFixtureClubName(firstTeam.club)
          ? Number(penalties[1])
          : Number(penalties[2]);
      const secondTeamPenalties =
        normalizeFixtureClubName(secondLegResult.homeClub ?? "") ===
        normalizeFixtureClubName(firstTeam.club)
          ? Number(penalties[2])
          : Number(penalties[1]);
      aggregateLabel =
        `${firstTeamAggregate}-${secondTeamAggregate} ` +
        `(${firstTeamPenalties}-${secondTeamPenalties}p)`;
    }
    return {
      match: {
        id: tieId,
        home: toClubName(firstTeam, firstPlaceholder),
        away: toClubName(secondTeam, secondPlaceholder),
        score: aggregateLabel,
        date: firstLegDate,
        secondLegDate,
        firstLegScore: firstLegLabel,
        secondLegScore: secondLegLabel,
      },
      winner,
    };
  };

  const roundOf16Matches =
    roundOf16Draw?.ties.map((tie, index) =>
      makeTwoLegMatch(
        "round_of_16",
        tie.id,
        tie.seededTeam,
        tie.unseededTeam,
        winnerLabel("round_of_16", index * 2 + 1),
        winnerLabel("round_of_16", index * 2 + 2)
      ).match
    ) ?? [];
  const roundOf16Winners =
    roundOf16Draw?.ties.map((tie) =>
      getTwoLegWinner(
        competition,
        seasonYear,
        "round_of_16",
        tie.id,
        tie.seededTeam,
        tie.unseededTeam
      )
    ) ?? [];
  const quarterFinalDraw = useMemo(
    () =>
      getStoredContinentalKnockoutDraw(
        competition,
        seasonYear,
        "quarter_final"
      ),
    [competition, revision, seasonYear]
  );
  const roundOf16WinnersByClub = new Map(
    roundOf16Winners.flatMap((winner) =>
      winner ? [[normalizeFixtureClubName(winner.club), winner] as const] : []
    )
  );
  const quarterFinalData = Array.from({ length: 4 }, (_, index) => {
    const tie = quarterFinalDraw?.ties[index];
    return makeTwoLegMatch(
      "quarter_final",
      tie?.id ?? `quarter_final-tie-${index + 1}`,
      tie
        ? roundOf16WinnersByClub.get(
            normalizeFixtureClubName(tie.seededTeam.club)
          )
        : undefined,
      tie
        ? roundOf16WinnersByClub.get(
            normalizeFixtureClubName(tie.unseededTeam.club)
          )
        : undefined,
      winnerLabel("round_of_16", index * 2 + 1),
      winnerLabel("round_of_16", index * 2 + 2)
    );
  });
  const semiFinalDraw = useMemo(
    () =>
      getStoredContinentalKnockoutDraw(
        competition,
        seasonYear,
        "semi_final"
      ),
    [competition, revision, seasonYear]
  );
  const quarterFinalWinnersByClub = new Map(
    quarterFinalData.flatMap(({ winner }) =>
      winner
        ? [[normalizeFixtureClubName(winner.club), winner] as const]
        : []
    )
  );
  const semiFinalData = Array.from({ length: 2 }, (_, index) => {
    const tie = semiFinalDraw?.ties[index];
    return makeTwoLegMatch(
      "semi_final",
      tie?.id ?? `semi_final-tie-${index + 1}`,
      tie
        ? quarterFinalWinnersByClub.get(
            normalizeFixtureClubName(tie.seededTeam.club)
          )
        : undefined,
      tie
        ? quarterFinalWinnersByClub.get(
            normalizeFixtureClubName(tie.unseededTeam.club)
          )
        : undefined,
      winnerLabel("quarter_final", index * 2 + 1),
      winnerLabel("quarter_final", index * 2 + 2)
    );
  });
  const finalTeams = semiFinalData.map((semiFinal) => semiFinal.winner);
  const finalFixtureId = getEuropeanFinalFixtureId(competition, seasonYear);
  const finalScore = getScoreLabel(finalFixtureId);
  const finalMatch: BracketMatch = {
    id: "final-tie-1",
    home: toClubName(finalTeams[0], winnerLabel("semi_final", 1)),
    away: toClubName(finalTeams[1], winnerLabel("semi_final", 2)),
    score: finalScore,
    date: finalTeams[0]
      ? getUclKnockoutScheduleSlots(seasonYear, finalTeams[0].club).find(
          (slot) => slot.round === "final"
        )?.date
      : undefined,
  };
  const bracketRounds: BracketRound[] = [
    {
      name: t.europeanRoundOf16 ?? "Round of 16",
      matches: roundOf16Matches,
    },
    {
      name: t.europeanQuarterFinal ?? "Quarter-finals",
      matches: quarterFinalDraw
        ? quarterFinalData.map((entry) => entry.match)
        : [],
    },
    {
      name: t.europeanSemiFinal ?? "Semi-finals",
      matches: semiFinalDraw
        ? semiFinalData.map((entry) => entry.match)
        : [],
    },
    {
      name: t.europeanFinal ?? "Final",
      matches: finalTeams.every(Boolean) ? [finalMatch] : [],
    },
  ];
  const drawOptions = [
    {
      round: "quarter_final" as const,
      label: t.europeanQuarterFinal ?? "Quarter-finals",
      date: getEuropeanKnockoutDrawDate(
        competition,
        seasonYear,
        "quarter_final"
      ),
      qualifiedTeams: roundOf16Winners.filter(
        (team): team is KnockoutClub => Boolean(team)
      ),
      requiredTeams: 8,
      draw: quarterFinalDraw,
    },
    {
      round: "semi_final" as const,
      label: t.europeanSemiFinal ?? "Semi-finals",
      date: getEuropeanKnockoutDrawDate(competition, seasonYear, "semi_final"),
      qualifiedTeams: quarterFinalData.flatMap(({ winner }) =>
        winner ? [winner] : []
      ),
      requiredTeams: 4,
      draw: semiFinalDraw,
    },
  ];
  const conductKnockoutDraw = (
    round: "quarter_final" | "semi_final",
    qualifiedTeams: KnockoutClub[]
  ) => {
    try {
      clearEuropeanKnockoutResultsFromRound(competition, seasonYear, round);
      performContinentalKnockoutDraw(
        competition,
        seasonYear,
        round,
        currentDate,
        qualifiedTeams
      );
      setDrawError(null);
      setRevision((value) => value + 1);
    } catch (error) {
      console.error(`Could not conduct the ${round} draw.`, error);
      setDrawError(
        t.europeanKnockoutDrawError ??
          "The European knockout draw could not be completed."
      );
    } finally {
      setStageDrawing(null);
    }
  };

  return (
    <section className="flex flex-col gap-3">
      {roundOf16Draw ? (
        <>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-ink">
                {t.europeanRoundOf16 ?? "Round of 16"} ·{" "}
                {competition.toUpperCase()}
              </h3>
              <p className="text-[11px] text-ink-muted">
                {t.europeanRoundOf16DrawComplete ??
                  "The Round of 16 bracket is complete."}
              </p>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {drawOptions.map((option) => {
              const isDrawn = Boolean(option.draw);
              const teamsReady =
                option.qualifiedTeams.length === option.requiredTeams;
              const canDraw =
                !isDrawn &&
                teamsReady &&
                Boolean(option.date) &&
                currentDate >= (option.date ?? "9999-12-31") &&
                stageDrawing === null;
              const isTarget = drawTargetStage === option.round;
              return (
                <div
                  key={option.round}
                  className={`flex items-center justify-between gap-3 rounded-menu border p-3 ${
                    isTarget
                      ? "border-accent bg-accent/10"
                      : "border-hairline bg-elevated/40"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-ink">
                      {option.label} · {competition.toUpperCase()}
                    </p>
                    <p className="mt-1 text-[11px] text-ink-muted">
                      {isDrawn
                        ? (t.europeanKnockoutDrawComplete ??
                          "Draw completed")
                        : !teamsReady
                          ? (t.europeanKnockoutDrawWaiting ??
                            "Waiting for all previous-round results")
                          : (t.europeanKnockoutDrawScheduled ??
                            "Draw scheduled: {date}").replace(
                              "{date}",
                              option.date ?? "—"
                            )}
                    </p>
                  </div>
                  {isDrawn ? (
                    <span className="shrink-0 text-[10px] font-bold text-emerald-300">
                      {t.europeanDrawCompleteBadge ?? "DRAWN"}
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canDraw}
                      onClick={() => {
                        setStageDrawing(option.round);
                        window.setTimeout(
                          () =>
                            conductKnockoutDraw(
                              option.round,
                              option.qualifiedTeams
                            ),
                          500
                        );
                      }}
                      className="shrink-0 cursor-pointer rounded-menu bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {stageDrawing === option.round
                        ? t.cupDrawInProgress ?? "Drawing..."
                        : t.drawCup ?? "Conduct Draw"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <CupBracketView
            rounds={bracketRounds}
            userClubName={userClubName}
            emptyMessage={t.cupDrawNotMade ?? "Draw not made yet."}
            bracketLayout
          />
        </>
      ) : (
        <>
          <div>
            <h3 className="text-sm font-extrabold text-emerald-300">
              {allPlayoffsComplete
                ? t.europeanRoundOf16 ?? "Round of 16"
                : t.europeanDirectRoundOf16Title ?? "Direct to Round of 16"}
            </h3>
            <p className="mt-1 text-[11px] text-ink-muted">
              {allPlayoffsComplete
                ? (t.europeanRoundOf16DrawPrompt ??
                    "All 16 qualified teams are confirmed. The bracket is scheduled for {date}.")
                    .replace("{date}", roundOf16DrawDate ?? "—")
                : t.europeanRoundOf16Waiting ??
                  "The direct qualifiers are listed while the play-offs are pending."}
            </p>
          </div>
          {renderQualifiedTeams(qualifiedTeams)}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-menu border border-hairline bg-elevated/40 p-3">
            <div>
              <p className="text-xs font-semibold text-ink">
                {t.europeanRoundOf16DrawDateLabel ?? "Round of 16 draw date"}:{" "}
                <span className="tabular text-accent-bright">
                  {roundOf16DrawDate ?? "—"}
                </span>
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">
                {t.europeanPlayoffDrawWait ??
                  "Pairings stay hidden until the scheduled draw is conducted."}
              </p>
            </div>
            {drawPhase === "participants" && (
              <button
                type="button"
                disabled={!canDraw}
                onClick={() => setDrawPhase("ready")}
                className="cursor-pointer rounded-menu bg-accent px-3.5 py-1.5 text-xs font-extrabold text-canvas hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t.continueToDrawing ?? "Continue to Drawing"}
              </button>
            )}
            {drawPhase === "ready" && (
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!canDraw}
                  onClick={startDraw}
                  className="cursor-pointer rounded-menu bg-emerald-600 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {t.runCupDraw ?? "Run Draw"}
                </button>
                <button
                  type="button"
                  disabled={!canDraw}
                  onClick={performDraw}
                  className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3.5 py-1.5 text-xs font-bold text-ink-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {t.skipCupDraw ?? "Skip Drawing"}
                </button>
              </div>
            )}
            {drawPhase === "drawing" && (
              <button
                type="button"
                disabled
                className="cursor-wait rounded-menu bg-emerald-700 px-3.5 py-1.5 text-xs font-extrabold text-white"
              >
                {t.cupDrawInProgress ?? "Drawing..."}
              </button>
            )}
          </div>
          {drawError && (
            <p className="text-xs text-red-300" role="alert">
              {drawError}
            </p>
          )}
        </>
      )}
    </section>
  );
}
