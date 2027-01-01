import { useEffect, useMemo, useState } from "react";
import {
  getEuropeanKnockoutDrawDate,
  type EuropeanCompetitionId,
} from "../../../../../competitionLogic/europe/europeanScheduleLogic";
import { useTranslation } from "../../../../../i18n/useTranslation";
import type { CupDrawTeamRosterEntry } from "../../cup_draw/cupDrawLogic";
import {
  getEuropeanPlayoffFixtureId,
  getEuropeanPlayoffPenaltyShootoutScore,
  getContinentalKnockoutRoundWinners,
  getRecordedFixtureResult,
  normalizeFixtureClubName,
} from "../../fixtures/fixturesData";
import {
  getContinentalStandings,
  type ContinentalCompetitionTeam,
  type StandingRow,
} from "../shared/standingsData";
import { getStoredContinentalPlayoffDraw } from "./continentalPlayoffBracketLogic";
import {
  CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT,
  getContinentalRoundOf16DrawTeams,
  getStoredContinentalKnockoutDraw,
  performContinentalKnockoutDraw,
  performContinentalRoundOf16Draw,
  type ContinentalKnockoutDraw,
} from "./continentalKnockoutDrawLogic";
import type { EuropeanKnockoutDrawRound } from "../../../../../competitionLogic/europe/europeanScheduleLogic";

interface ContinentalKnockoutDrawPageProps {
  competition: EuropeanCompetitionId;
  seasonYear: number;
  round: Exclude<EuropeanKnockoutDrawRound, "final">;
  currentDate: string;
  userClubName?: string;
  teamRoster: CupDrawTeamRosterEntry[];
}

function getPlayoffWinnerRows(
  competition: EuropeanCompetitionId,
  seasonYear: number,
  rows: StandingRow[]
): StandingRow[] {
  const playoffDraw = getStoredContinentalPlayoffDraw(
    competition,
    seasonYear
  );
  return (playoffDraw?.ties ?? []).flatMap((tie) => {
    const firstLeg = getRecordedFixtureResult(
      getEuropeanPlayoffFixtureId(competition, seasonYear, tie.id, 1)
    );
    const secondLeg = getRecordedFixtureResult(
      getEuropeanPlayoffFixtureId(competition, seasonYear, tie.id, 2)
    );
    if (!firstLeg || !secondLeg) return [];
    const firstScore = /^(\d+)-(\d+)/.exec(firstLeg.score);
    const secondScore = /^(\d+)-(\d+)/.exec(secondLeg.score);
    if (!firstScore || !secondScore) return [];

    const seededGoals = Number(firstScore[2]) + Number(secondScore[1]);
    const unseededGoals = Number(firstScore[1]) + Number(secondScore[2]);
    const storedShootout = /\((\d+)-(\d+)p\)/.exec(secondLeg.score);
    const shootout = storedShootout
      ? { home: Number(storedShootout[1]), away: Number(storedShootout[2]) }
      : getEuropeanPlayoffPenaltyShootoutScore(
          getEuropeanPlayoffFixtureId(competition, seasonYear, tie.id, 2)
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
}

export function ContinentalKnockoutDrawPage({
  competition,
  seasonYear,
  round,
  currentDate,
  userClubName,
  teamRoster,
}: ContinentalKnockoutDrawPageProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"participants" | "drawing" | "complete">(
    () =>
      getStoredContinentalKnockoutDraw(competition, seasonYear, round)
        ? "complete"
        : "participants"
  );
  const [animationDraw, setAnimationDraw] = useState<ContinentalKnockoutDraw | null>(
    null
  );
  const [visibleTieCount, setVisibleTieCount] = useState(0);
  useEffect(() => {
    const refresh = () => setRevision((value) => value + 1);
    window.addEventListener(CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT, refresh);
    return () =>
      window.removeEventListener(
        CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT,
        refresh
      );
  }, []);
  useEffect(() => {
    if (phase !== "drawing" || !animationDraw) return;
    let revealed = 0;
    const timer = window.setInterval(() => {
      revealed += 1;
      setVisibleTieCount(revealed);
      if (revealed >= animationDraw.ties.length) {
        window.clearInterval(timer);
        setPhase("complete");
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [animationDraw, phase]);

  const continentalTeams = useMemo<ContinentalCompetitionTeam[]>(
    () =>
      teamRoster.map((club) => ({
        club_name: club.club_name,
        ucl: club.ucl === true,
        uel: club.uel === true,
        uecl: club.uecl === true,
      })),
    [teamRoster]
  );
  const rows = useMemo(
    () => getContinentalStandings(competition, continentalTeams),
    [competition, continentalTeams, revision]
  );
  const playoffWinnerRows = useMemo(
    () => getPlayoffWinnerRows(competition, seasonYear, rows),
    [competition, revision, rows, seasonYear]
  );
  const { seededTeams, unseededTeams } = getContinentalRoundOf16DrawTeams(
    rows,
    playoffWinnerRows
  );
  const previousRound =
    round === "quarter_final"
      ? "round_of_16"
      : round === "semi_final"
        ? "quarter_final"
        : undefined;
  const advancingTeams = previousRound
    ? getContinentalKnockoutRoundWinners(
        competition,
        seasonYear,
        previousRound
      )
    : [];
  const draw = getStoredContinentalKnockoutDraw(
    competition,
    seasonYear,
    round
  );
  const drawDate = getEuropeanKnockoutDrawDate(
    competition,
    seasonYear,
    round
  );
  const requiredTeamCount =
    round === "round_of_16" ? 16 : round === "quarter_final" ? 8 : 4;
  const canDraw =
    !draw &&
    Boolean(drawDate && currentDate >= drawDate) &&
    (round === "round_of_16"
      ? seededTeams.length === 8 && unseededTeams.length === 8
      : advancingTeams.length === requiredTeamCount);

  const conductDraw = () => {
    try {
      const nextDraw =
        round === "round_of_16"
          ? performContinentalRoundOf16Draw(
              competition,
              seasonYear,
              currentDate,
              seededTeams,
              unseededTeams
            )
          : performContinentalKnockoutDraw(
              competition,
              seasonYear,
              round,
              currentDate,
              advancingTeams
            );
      setAnimationDraw(nextDraw);
      setVisibleTieCount(0);
      setPhase("drawing");
      setError(null);
    } catch (drawError: unknown) {
      console.error(`Could not conduct the continental ${round} draw.`, drawError);
      setError(
        drawError instanceof Error
          ? drawError.message
          : t.europeanKnockoutDrawError ?? "The draw could not be completed."
      );
    }
  };
  const skipAnimation = () => {
    if (!animationDraw) return;
    setVisibleTieCount(animationDraw.ties.length);
    setPhase("complete");
  };

  const isUserClub = (clubName: string) =>
    Boolean(userClubName) &&
    normalizeFixtureClubName(clubName) ===
      normalizeFixtureClubName(userClubName ?? "");
  const roundLabel =
    round === "round_of_16"
      ? t.europeanRoundOf16 ?? "Round of 16"
      : round === "quarter_final"
        ? t.europeanQuarterFinal ?? "Quarter-finals"
        : t.europeanSemiFinal ?? "Semi-finals";
  const participantGroups =
    round === "round_of_16"
      ? [
          {
            title: t.europeanDirectRoundOf16 ?? "Direct qualifiers",
            teams: seededTeams,
            style: "text-emerald-300",
          },
          {
            title: t.europeanPlayoffWinners ?? "Play-off winners",
            teams: unseededTeams,
            style: "text-violet-300",
          },
        ]
      : [
          {
            title: `${roundLabel} ${t.europeanPlayoffWinners ?? "qualifiers"}`,
            teams: advancingTeams,
            style: "text-violet-300",
          },
        ];

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-4 overflow-y-auto rounded-menu border border-hairline bg-surface p-4">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-3">
        <div>
          <h3 className="text-sm font-extrabold text-ink">
            {competition.toUpperCase()} · {roundLabel} {t.drawCup ?? "Draw"}
          </h3>
          <p className="mt-1 text-xs text-ink-muted">
            {draw && phase !== "drawing"
              ? t.europeanKnockoutDrawComplete ?? "The draw is complete."
              : phase === "drawing"
                ? t.cupDrawInProgress ?? "Drawing ties one by one..."
                : round === "round_of_16"
                  ? t.europeanRoundOf16DrawWait ??
                    "The draw becomes available after all play-off winners are confirmed."
                  : `${t.europeanKnockoutDrawWait ?? "The draw becomes available after all previous-round results are confirmed."} (${advancingTeams.length}/${requiredTeamCount})`}
          </p>
        </div>
        {drawDate && (
          <span className="rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink-muted">
            {roundLabel} {t.europeanRoundOf16DrawDate ?? "draw date"}: {drawDate}
          </span>
        )}
      </header>

      {draw ? (
        <section className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {(phase === "drawing"
            ? animationDraw?.ties.slice(0, visibleTieCount) ?? []
            : draw.ties
          ).map((tie, index) => (
            <article
              key={tie.id}
              className="rounded-menu border border-hairline bg-elevated/50 p-3"
            >
              <div className="mb-2 text-[10px] font-bold uppercase tracking-wide text-ink-muted">
                {t.europeanPlayoffTie ?? "Tie"} {index + 1}
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_2rem_minmax(0,1fr)] items-center gap-2 text-xs font-semibold text-ink">
                <span
                  className={`min-w-0 truncate ${
                    isUserClub(tie.seededTeam.club)
                      ? "text-accent-bright"
                      : ""
                  }`}
                >
                  {tie.seededTeam.pos}. {tie.seededTeam.club}
                </span>
                <span className="text-center text-accent-bright">vs</span>
                <span
                  className={`min-w-0 truncate text-right ${
                    isUserClub(tie.unseededTeam.club)
                      ? "text-accent-bright"
                      : ""
                  }`}
                >
                  {tie.unseededTeam.pos}. {tie.unseededTeam.club}
                </span>
              </div>
            </article>
          ))}
          </div>
          <div className="flex justify-end gap-2">
            {phase === "drawing" ? (
              <>
                <button
                  type="button"
                  disabled
                  className="cursor-wait rounded-menu bg-emerald-700 px-3.5 py-1.5 text-xs font-extrabold text-white"
                >
                  {t.cupDrawInProgress ?? "Drawing..."}
                </button>
                <button
                  type="button"
                  onClick={skipAnimation}
                  className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3.5 py-1.5 text-xs font-bold text-ink-muted hover:text-ink"
                >
                  {t.skipCupDraw ?? "Skip Drawing"}
                </button>
              </>
            ) : (
              <span className="rounded-menu border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
                {t.cupDrawComplete ?? "Draw complete"}
              </span>
            )}
          </div>
        </section>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {participantGroups.map((group) => (
              <section
                key={group.title}
                className="rounded-menu border border-hairline bg-elevated/40 p-3"
              >
                <h4 className={`mb-2 text-xs font-extrabold ${group.style}`}>
                  {group.title} · {group.teams.length}/
                  {round === "round_of_16" ? 8 : requiredTeamCount}
                </h4>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {group.teams.map((team) => (
                    <div
                      key={team.club}
                      className={`rounded-menu border border-hairline bg-surface px-3 py-2 text-xs font-semibold ${
                        isUserClub(team.club)
                          ? "text-accent-bright"
                          : "text-ink"
                      }`}
                    >
                      <span className="tabular mr-2 text-ink-muted">
                        {team.pos}
                      </span>
                      {team.club}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
          {error && (
            <p className="text-xs text-red-300" role="alert">
              {error}
            </p>
          )}
          <div className="flex justify-end">
            <button
              type="button"
              disabled={!canDraw}
              onClick={conductDraw}
              className="cursor-pointer rounded-menu bg-violet-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t.europeanConductKnockoutDraw ?? "Conduct Draw"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
