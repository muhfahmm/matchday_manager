import { useEffect, useMemo, useState } from "react";
import {
  getEuropeanPlayoffDrawDate,
  getEuropeanPlayoffMatchDates,
  UCL_LEAGUE_PHASE_RULES,
  type EuropeanCompetitionId,
} from "../../../../../competitionLogic/europe/europeanScheduleLogic";
import { getActiveLang, useTranslation } from "../../../../../i18n/useTranslation";
import {
  EUROPEAN_PLAYOFF_RESULT_UPDATED_EVENT,
  getEuropeanPlayoffFixtureId,
  getEuropeanPlayoffPenaltyShootoutScore,
  getRecordedFixtureResult,
  normalizeFixtureClubName,
} from "../../fixtures/fixturesData";
import { UserClubMarker } from "../../UserClubMarker";
import type { StandingRow } from "../shared/standingsData";
import {
  buildContinentalPlayoffBracket,
  CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
  performContinentalPlayoffDraw,
} from "./continentalPlayoffBracketLogic";

interface ContinentalPlayoffBracketProps {
  competition: EuropeanCompetitionId;
  rows: StandingRow[];
  userClubName?: string;
  currentDate: string;
  seasonYear: number;
}

export function ContinentalPlayoffBracket({
  competition,
  rows,
  userClubName,
  currentDate,
  seasonYear,
}: ContinentalPlayoffBracketProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const dateFormatter = new Intl.DateTimeFormat(
    getActiveLang() === "id" ? "id-ID" : "en-GB",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }
  );
  const [drawVersion, setDrawVersion] = useState(0);
  const [drawError, setDrawError] = useState<string | null>(null);
  useEffect(() => {
    const refreshDraw = () => setDrawVersion((version) => version + 1);
    window.addEventListener(CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT, refreshDraw);
    window.addEventListener(
      EUROPEAN_PLAYOFF_RESULT_UPDATED_EVENT,
      refreshDraw
    );
    return () =>
      {
        window.removeEventListener(
          CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
          refreshDraw
        );
        window.removeEventListener(
          EUROPEAN_PLAYOFF_RESULT_UPDATED_EVENT,
          refreshDraw
        );
      };
  }, []);

  const bracket = useMemo(
    () => buildContinentalPlayoffBracket(competition, seasonYear, rows),
    [competition, drawVersion, rows, seasonYear]
  );
  const drawDate = getEuropeanPlayoffDrawDate(competition, seasonYear);
  const matchDates = getEuropeanPlayoffMatchDates(competition, seasonYear);
  const phaseComplete =
    rows.length === UCL_LEAGUE_PHASE_RULES.teamCount &&
    rows.every((row) => row.played >= UCL_LEAGUE_PHASE_RULES.matchdayCount);
  const canDraw = Boolean(drawDate && currentDate >= drawDate);

  if (!bracket || !phaseComplete || !drawDate) {
    return (
      <p className="rounded-menu border border-hairline bg-elevated/50 px-3 py-4 text-center text-sm text-ink-muted">
        {t.europeanBracketWaitingForLeaguePhase ??
          "The play-off draw will be available after all 8 matchdays are complete."}
      </p>
    );
  }

  const isUserClub = (clubName: string) =>
    Boolean(userClubName) &&
    normalizeFixtureClubName(clubName) ===
      normalizeFixtureClubName(userClubName ?? "");

  const performDraw = () => {
    try {
      performContinentalPlayoffDraw(
        competition,
        seasonYear,
        currentDate,
        rows
      );
      setDrawError(null);
      setDrawVersion((version) => version + 1);
    } catch (error) {
      console.error("Could not conduct the European playoff draw.", error);
      setDrawError(
        t.europeanPlayoffDrawError ??
          "The play-off draw failed. Try again."
      );
    }
  };

  const draw = bracket.draw;
  const playoffParticipants = rows.filter(
    (row) =>
      row.pos > 8 &&
      row.pos <= UCL_LEAGUE_PHASE_RULES.knockoutPlayoffPositions
  );
  const drawGroups = bracket.seedGroups.map((group) => ({
    ...group,
    ties: draw?.ties.filter(
      (tie) =>
        group.seededTeams.some((team) => team.pos === tie.seededTeam.pos)
    ) ?? [],
  }));
  const getLegScores = (tieId: string) => {
    const firstLeg = getRecordedFixtureResult(
      getEuropeanPlayoffFixtureId(competition, seasonYear, tieId, 1)
    );
    const secondLeg = getRecordedFixtureResult(
      getEuropeanPlayoffFixtureId(competition, seasonYear, tieId, 2)
    );
    return { firstLeg, secondLeg };
  };
  const formatMatchDate = (date: string | undefined) =>
    date ? dateFormatter.format(new Date(`${date}T00:00:00Z`)) : "—";

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-extrabold text-ink">
          {t.europeanPlayoffBracketTitle ?? "Knockout play-off bracket"} ·{" "}
          {competition.toUpperCase()}
        </h3>
        <p className="text-[11px] text-ink-muted">
          {draw
            ? (t.europeanPlayoffBracketDrawComplete ??
                "The draw is complete. Two-leg ties are scheduled in the calendar.")
            : (t.europeanPlayoffBracketDrawPending ??
                "The draw is scheduled two days after the final league-phase matchday. Opponents will be set on draw day.")}
        </p>
      </div>

      {draw ? (
        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-max gap-4">
            {drawGroups.map((group) => (
              <div key={group.id} className="flex w-56 shrink-0 flex-col gap-3">
                <div className="border-b border-hairline pb-1.5 text-xs font-extrabold text-accent-bright">
                  {t.europeanPlayoffPath ?? "Play-off path"} {group.id.slice(-1)}
                </div>
                <div className="flex flex-1 flex-col justify-around gap-2.5">
                  {group.ties.map((tie) => {
                    const { firstLeg, secondLeg } = getLegScores(tie.id);
                    const firstLegGoals = firstLeg?.score.match(/^(\d+)-(\d+)/);
                    const secondLegGoals = secondLeg?.score.match(/^(\d+)-(\d+)/);
                    const aggregateTied =
                      firstLegGoals &&
                      secondLegGoals &&
                      Number(firstLegGoals[1]) + Number(secondLegGoals[2]) ===
                        Number(firstLegGoals[2]) + Number(secondLegGoals[1]);
                    const storedShootout =
                      secondLeg && /\((\d+)-(\d+)p\)/.exec(secondLeg.score);
                    let shootout = storedShootout
                      ? `${storedShootout[1]}-${storedShootout[2]}p`
                      : undefined;
                    if (!shootout && aggregateTied) {
                      const penalties = getEuropeanPlayoffPenaltyShootoutScore(
                        getEuropeanPlayoffFixtureId(
                          competition,
                          seasonYear,
                          tie.id,
                          2
                        )
                      );
                      shootout = `${penalties.home}-${penalties.away}p`;
                    }
                    const displayedSecondLegScore =
                      secondLeg?.score && shootout && !storedShootout
                        ? `${secondLeg.score} (${shootout})`
                        : secondLeg?.score;
                    return (
                      <div
                        key={tie.id}
                        className="rounded-menu border border-hairline bg-elevated p-2 text-xs"
                      >
                        {[tie.unseededTeam, tie.seededTeam].map((club) => {
                          const isUser = isUserClub(club.club);
                          const isUnseeded =
                            club.pos === tie.unseededTeam.pos;
                          const aggregateScore = firstLegGoals
                            ? Number(firstLegGoals[isUnseeded ? 1 : 2]) +
                              (secondLegGoals
                                ? Number(
                                    secondLegGoals[isUnseeded ? 2 : 1]
                                  )
                                : 0)
                            : undefined;
                          return (
                            <div
                              key={club.club}
                              className={`flex items-center justify-between gap-2 py-0.5 ${
                                isUser
                                  ? "font-bold text-accent-bright"
                                  : "font-semibold text-ink"
                              }`}
                            >
                              <span className="flex min-w-0 items-center gap-1.5">
                                <span className="shrink-0 text-[10px] text-ink-muted">
                                  {club.pos}.
                                </span>
                                <span className="truncate">{club.club}</span>
                                {isUser && (
                                  <UserClubMarker
                                    label={t.cupDrawUserTeam ?? "Your club in this draw"}
                                  />
                                )}
                              </span>
                              <span className="tabular text-[11px] font-bold text-ink-muted">
                                {aggregateScore ?? "—"}
                              </span>
                            </div>
                          );
                        })}
                        <div className="my-1 border-t border-hairline/50" />
                        <div className="flex items-center justify-between text-[10px] font-medium text-ink-muted">
                          <span className="whitespace-nowrap">
                            {t.europeanFirstLeg ?? "Leg 1"}:{" "}
                            {firstLeg?.score ?? formatMatchDate(matchDates?.[0])}
                          </span>
                          <span className="whitespace-nowrap">
                            {t.europeanSecondLeg ?? "Leg 2"}:{" "}
                            {displayedSecondLegScore ??
                              formatMatchDate(matchDates?.[1])}
                          </span>
                        </div>
                        <div className="pt-1 text-center text-[10px] font-medium text-ink-muted">
                          {t.europeanTwoLegPlayoff ??
                            "Two legs · winner advances to Round of 16"}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="flex w-56 shrink-0 flex-col gap-3">
              <div className="border-b border-hairline pb-1.5 text-xs font-extrabold text-emerald-300">
                {t.europeanDirectRoundOf16Title ?? "Direct to Round of 16"}
              </div>
              <div className="flex flex-1 flex-col justify-around gap-2.5">
                {bracket.directRoundOf16Teams.map((club) => {
                  const isUser = isUserClub(club.club);
                  return (
                    <div
                      key={club.club}
                      className="rounded-menu border border-hairline bg-elevated p-2 text-xs"
                    >
                      <div
                        className={`flex items-center justify-between gap-2 py-0.5 ${
                          isUser
                            ? "font-bold text-accent-bright"
                            : "font-semibold text-ink"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span className="shrink-0 text-[10px] text-ink-muted">
                            {club.pos}.
                          </span>
                          <span className="truncate">{club.club}</span>
                          {isUser && (
                            <UserClubMarker
                              label={t.cupDrawUserTeam ?? "Your club in this draw"}
                            />
                          )}
                        </span>
                        <span className="tabular text-[11px] text-emerald-300">
                          {t.europeanR16Badge ?? "R16"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          <section className="flex flex-col gap-3 rounded-menu border border-hairline bg-elevated/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-ink">
                  {t.europeanPlayoffDrawDateLabel ?? "Play-off draw date"}:{" "}
                  <span className="tabular text-accent-bright">{drawDate}</span>
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {t.europeanPlayoffDrawWait ??
                    "Opponent pairings stay hidden until the scheduled draw is conducted."}
                </p>
              </div>
              <button
                type="button"
                disabled={!canDraw}
                onClick={performDraw}
                className="cursor-pointer rounded-menu bg-accent px-4 py-2 text-xs font-extrabold text-canvas hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t.continueToDrawing ?? "Continue to Drawing"}
              </button>
            </div>
            {drawError && (
              <p className="text-xs text-red-300" role="alert">
                {drawError}
              </p>
            )}
            <div className="rounded-menu border border-hairline bg-surface/70 p-3">
              <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-accent-bright">
                {t.skipCupDrawingParticipants ?? "Participating Teams"}
              </h4>
              <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {playoffParticipants.map((club) => {
                  const isUser = isUserClub(club.club);
                  return (
                    <div
                      key={club.club}
                      className={`flex min-w-0 items-center gap-2 rounded px-2 py-1.5 text-xs ${
                        isUser
                          ? "font-bold text-accent-bright"
                          : "font-semibold text-ink"
                      }`}
                    >
                      <span className="w-7 shrink-0 text-right tabular text-ink-muted">
                        {club.pos}.
                      </span>
                      <span className="truncate">{club.club}</span>
                      {isUser && (
                        <UserClubMarker
                          label={t.cupDrawUserTeam ?? "Your club in this draw"}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </>
      )}
    </section>
  );
}
