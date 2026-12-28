import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import {
  getEuropeanRoundOf16DrawDate,
  getUclKnockoutScheduleSlots,
  type EuropeanCompetitionId,
} from "../../../../competitionLogic/europe/europeanScheduleLogic";
import {
  clearEuropeanKnockoutResults,
  getRecordedFixtureResult,
  normalizeFixtureClubName,
  CONTINENTAL_PLAYOFF_RESULTS_UPDATED_EVENT,
} from "../fixtures/fixturesData";
import { UserClubMarker } from "../UserClubMarker";
import type { StandingRow } from "./standingsData";
import {
  CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
  getStoredContinentalPlayoffDraw,
  getStoredContinentalRoundOf16Draw,
  performContinentalRoundOf16Draw,
} from "./continentalPlayoffBracketLogic";
import { CupBracketView } from "./CupBracketView";
import type { BracketMatch, BracketRound } from "./standingsData";

interface ContinentalRoundOf16Props {
  competition: EuropeanCompetitionId;
  rows: StandingRow[];
  userClubName?: string;
  currentDate: string;
  seasonYear: number;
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
  const firstLeg = getScore(`${fixturePrefix}-leg1`);
  const secondLeg = getScore(`${fixturePrefix}-leg2`);
  if (!firstLeg || !secondLeg) return undefined;

  const firstLegHome = firstTeam.pos > secondTeam.pos ? firstTeam : secondTeam;
  const firstLegAway = firstLegHome === firstTeam ? secondTeam : firstTeam;
  const firstAggregate =
    firstLeg.home + secondLeg.away;
  const secondAggregate =
    firstLeg.away + secondLeg.home;
  if (firstAggregate > secondAggregate) return firstLegHome;
  if (secondAggregate > firstAggregate) return firstLegAway;
  return firstTeam.pos < secondTeam.pos ? firstTeam : secondTeam;
}

export function ContinentalRoundOf16({
  competition,
  rows,
  userClubName,
  currentDate,
  seasonYear,
}: ContinentalRoundOf16Props) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [revision, setRevision] = useState(0);
  const [drawError, setDrawError] = useState<string | null>(null);
  const [drawPhase, setDrawPhase] = useState<DrawPhase>(() =>
    getStoredContinentalRoundOf16Draw(competition, seasonYear)
      ? "complete"
      : "participants"
  );

  useEffect(() => {
    const refresh = () => {
      setRevision((value) => value + 1);
      if (getStoredContinentalRoundOf16Draw(competition, seasonYear)) {
        setDrawPhase("complete");
      }
    };
    window.addEventListener(CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT, refresh);
    window.addEventListener(CONTINENTAL_PLAYOFF_RESULTS_UPDATED_EVENT, refresh);
    return () => {
      window.removeEventListener(
        CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
        refresh
      );
      window.removeEventListener(
        CONTINENTAL_PLAYOFF_RESULTS_UPDATED_EVENT,
        refresh
      );
    };
  }, [competition, seasonYear]);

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
    ? getEuropeanRoundOf16DrawDate(
        competition,
        seasonYear,
        playoffDraw.ties.map((tie) => ({
          homeClub: tie.unseededTeam.club,
          awayClub: tie.seededTeam.club,
        }))
      )
    : undefined;
  const roundOf16Draw = useMemo(
    () => getStoredContinentalRoundOf16Draw(competition, seasonYear),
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
    const firstLeg = getScore(`${fixturePrefix}-leg1`);
    const secondLeg = getScore(`${fixturePrefix}-leg2`);
    const firstLegHome =
      firstTeam && secondTeam
        ? firstTeam.pos > secondTeam.pos
          ? firstTeam
          : secondTeam
        : undefined;
    const secondLegHome =
      firstTeam && secondTeam
        ? firstLegHome === firstTeam
          ? secondTeam
          : firstTeam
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
    const firstTeamAggregate =
      firstTeam && secondTeam && firstLeg && secondLeg &&
      firstLegHome &&
      secondLegHome
          ? (firstLegHome === firstTeam ? firstLeg.home : firstLeg.away) +
            (secondLegHome === firstTeam ? secondLeg.home : secondLeg.away)
          : undefined;
    const secondTeamAggregate =
      firstTeam && secondTeam && firstLeg && secondLeg &&
      firstLegHome &&
      secondLegHome
          ? (firstLegHome === secondTeam ? firstLeg.home : firstLeg.away) +
            (secondLegHome === secondTeam ? secondLeg.home : secondLeg.away)
          : undefined;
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
    return {
      match: {
        id: tieId,
        home: toClubName(firstTeam, firstPlaceholder),
        away: toClubName(secondTeam, secondPlaceholder),
        score:
          firstTeamAggregate !== undefined &&
          secondTeamAggregate !== undefined
            ? `${firstTeamAggregate}-${secondTeamAggregate}`
            : undefined,
        date: firstLegDate,
        secondLegDate,
        firstLegScore: firstLeg
          ? `${firstLeg.home}-${firstLeg.away}`
          : undefined,
        secondLegScore: secondLeg
          ? `${secondLeg.home}-${secondLeg.away}`
          : undefined,
      },
      winner,
    };
  };

  const roundOf16Matches =
    roundOf16Draw?.ties.map((tie, index) =>
      makeTwoLegMatch(
        "round_of_16",
        tie.id,
        tie.directTeam,
        tie.playoffWinner,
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
        tie.directTeam,
        tie.playoffWinner
      )
    ) ?? [];
  const quarterFinalData = Array.from({ length: 4 }, (_, index) =>
    makeTwoLegMatch(
      "quarter_final",
      `quarter_final-tie-${index + 1}`,
      roundOf16Winners[index * 2],
      roundOf16Winners[index * 2 + 1],
      winnerLabel("round_of_16", index * 2 + 1),
      winnerLabel("round_of_16", index * 2 + 2)
    )
  );
  const semiFinalData = Array.from({ length: 2 }, (_, index) =>
    makeTwoLegMatch(
      "semi_final",
      `semi_final-tie-${index + 1}`,
      quarterFinalData[index * 2].winner,
      quarterFinalData[index * 2 + 1].winner,
      winnerLabel("quarter_final", index * 2 + 1),
      winnerLabel("quarter_final", index * 2 + 2)
    )
  );
  const finalTeams = semiFinalData.map((semiFinal) => semiFinal.winner);
  const finalFixtureId =
    `fix-euro-knockout-${competition}-${seasonYear}-final-final-tie-1`;
  const finalScore = getScore(finalFixtureId);
  const finalMatch: BracketMatch = {
    id: "final-tie-1",
    home: toClubName(finalTeams[0], winnerLabel("semi_final", 1)),
    away: toClubName(finalTeams[1], winnerLabel("semi_final", 2)),
    score: finalScore ? `${finalScore.home}-${finalScore.away}` : undefined,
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
      matches: quarterFinalData.map((entry) => entry.match),
    },
    {
      name: t.europeanSemiFinal ?? "Semi-finals",
      matches: semiFinalData.map((entry) => entry.match),
    },
    {
      name: t.europeanFinal ?? "Final",
      matches: [finalMatch],
    },
  ];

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
          <CupBracketView
            rounds={bracketRounds}
            userClubName={userClubName}
            emptyMessage={t.cupDrawNotMade ?? "Draw not made yet."}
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
