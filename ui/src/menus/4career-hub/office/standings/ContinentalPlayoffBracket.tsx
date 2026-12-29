import { useEffect, useMemo, useRef, useState } from "react";
import {
  getEuropeanPlayoffDrawDate,
  getEuropeanPlayoffMatchDates,
  UCL_LEAGUE_PHASE_RULES,
  type EuropeanCompetitionId,
} from "../../../../competitionLogic/europe/europeanScheduleLogic";
import { getActiveLang, useTranslation } from "../../../../i18n/useTranslation";
import {
  getRecordedFixtureResult,
  normalizeFixtureClubName,
} from "../fixtures/fixturesData";
import { UserClubMarker } from "../UserClubMarker";
import type { StandingRow } from "./standingsData";
import {
  buildContinentalPlayoffBracket,
  CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
  getStoredContinentalPlayoffDraw,
  performContinentalPlayoffDraw,
} from "./continentalPlayoffBracketLogic";

type DrawPhase = "participants" | "ready" | "drawing" | "complete";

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
  const [drawVersion, setDrawVersion] = useState(0);
  const [drawError, setDrawError] = useState<string | null>(null);
  const [drawPhase, setDrawPhase] = useState<DrawPhase>(() =>
    getStoredContinentalPlayoffDraw(competition, seasonYear)
      ? "complete"
      : "participants"
  );
  const drawTimer = useRef<number | null>(null);
  useEffect(() => {
    const refreshDraw = () => {
      setDrawVersion((version) => version + 1);
      if (getStoredContinentalPlayoffDraw(competition, seasonYear)) {
        setDrawPhase("complete");
      }
    };
    window.addEventListener(CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT, refreshDraw);
    return () =>
      window.removeEventListener(
        CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
        refreshDraw
      );
  }, [competition, seasonYear]);
  useEffect(
    () => () => {
      if (drawTimer.current !== null) {
        window.clearTimeout(drawTimer.current);
      }
    },
    []
  );

  const bracket = useMemo(
    () => buildContinentalPlayoffBracket(competition, seasonYear, rows),
    [competition, drawVersion, rows, seasonYear]
  );
  const drawDate = getEuropeanPlayoffDrawDate(competition, seasonYear);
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
      setDrawPhase("complete");
      setDrawVersion((version) => version + 1);
    } catch (error) {
      console.error("Could not conduct the European playoff draw.", error);
      setDrawError(
        t.europeanPlayoffDrawError ??
          "The play-off draw failed. Try again."
      );
    }
  };
  const startDraw = () => {
    setDrawPhase("drawing");
    drawTimer.current = window.setTimeout(() => {
      drawTimer.current = null;
      performDraw();
    }, 900);
  };
  const skipDrawing = () => {
    if (drawTimer.current !== null) {
      window.clearTimeout(drawTimer.current);
      drawTimer.current = null;
    }
    performDraw();
  };

  const draw = bracket.draw;
  const drawGroups = bracket.seedGroups.map((group) => ({
    ...group,
    ties: draw?.ties.filter(
      (tie) =>
        group.seededTeams.some((team) => team.pos === tie.seededTeam.pos)
    ) ?? [],
  }));
  const getLegScores = (tieId: string) => {
    const firstLeg = getRecordedFixtureResult(
      `fix-euro-playoff-${competition}-${seasonYear}-${tieId}-leg1`
    );
    const secondLeg = getRecordedFixtureResult(
      `fix-euro-playoff-${competition}-${seasonYear}-${tieId}-leg2`
    );
    return { firstLeg, secondLeg };
  };
  const dateFormatter = new Intl.DateTimeFormat(
    getActiveLang() === "id" ? "id-ID" : "en-GB",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }
  );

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
                    const firstLegScore = firstLeg?.score
                      ? /^(\d+)-(\d+)/.exec(firstLeg.score)
                      : null;
                    const secondLegScore = secondLeg?.score
                      ? /^(\d+)-(\d+)/.exec(secondLeg.score)
                      : null;
                    const penalties = secondLeg?.score
                      ? /\((\d+)-(\d+)p\)/.exec(secondLeg.score)
                      : null;
                    const unseededAggregate =
                      firstLegScore || secondLegScore
                        ? Number(firstLegScore?.[1] ?? 0) +
                          Number(secondLegScore?.[2] ?? 0)
                        : undefined;
                    const seededAggregate =
                      firstLegScore || secondLegScore
                        ? Number(firstLegScore?.[2] ?? 0) +
                          Number(secondLegScore?.[1] ?? 0)
                        : undefined;
                    const playoffMatchDates = getEuropeanPlayoffMatchDates(
                      competition,
                      seasonYear,
                      tie.unseededTeam.club,
                      tie.seededTeam.club
                    );
                    const firstLegDate = playoffMatchDates?.[0];
                    const secondLegDate = playoffMatchDates?.[1];
                    const formattedFirstLegDate = firstLegDate
                      ? dateFormatter.format(
                          new Date(`${firstLegDate}T00:00:00Z`)
                        )
                      : null;
                    const formattedSecondLegDate = secondLegDate
                      ? dateFormatter.format(
                          new Date(`${secondLegDate}T00:00:00Z`)
                        )
                      : null;
                    return (
                      <div
                        key={tie.id}
                        className="rounded-menu border border-hairline bg-elevated p-2 text-xs"
                      >
                        {[tie.unseededTeam, tie.seededTeam].map((club) => {
                          const isUser = isUserClub(club.club);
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
                              <span className="tabular text-[11px] text-ink-muted">
                                {club.pos === tie.unseededTeam.pos
                                  ? unseededAggregate ?? "—"
                                  : seededAggregate ?? "—"}
                              </span>
                            </div>
                          );
                        })}
                        <div className="my-1 border-t border-hairline/50" />
                        <div className="flex items-center justify-between text-[10px] font-medium text-ink-muted">
                          <span>
                            {t.europeanFirstLeg ?? "Leg 1"}:{" "}
                            {firstLeg?.score ?? "—"}
                          </span>
                          <span>
                            {t.europeanSecondLeg ?? "Leg 2"}:{" "}
                            {secondLeg?.score ?? "—"}
                          </span>
                        </div>
                        {penalties && (
                          <div className="mt-1 text-center text-[10px] font-bold text-accent-bright">
                            Pens {penalties[1]}-{penalties[2]}
                          </div>
                        )}
                        <div className="mt-1 border-t border-hairline/50 pt-1 text-center text-[10px] font-medium text-ink-muted">
                          {t.europeanTwoLegPlayoff ??
                            "Two legs · winner advances to Round of 16"}
                        </div>
                        {(formattedFirstLegDate || formattedSecondLegDate) && (
                          <div className="mt-1 border-t border-hairline/50 pt-1.5 text-center text-[10px] font-medium text-ink-muted">
                            {formattedFirstLegDate && (
                              <div>
                                {t.europeanFirstLeg ?? "Leg 1"} ·{" "}
                                {formattedFirstLegDate}
                              </div>
                            )}
                            {formattedSecondLegDate && (
                              <div>
                                {t.europeanSecondLeg ?? "Leg 2"} ·{" "}
                                {formattedSecondLegDate}
                              </div>
                            )}
                          </div>
                        )}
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
        <div className="flex min-h-0 flex-1 flex-col gap-3 rounded-menu border border-hairline bg-elevated/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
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
                  onClick={skipDrawing}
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
          {drawPhase === "participants" && (
            <section className="min-h-0 flex-1 overflow-y-auto rounded-menu border border-hairline bg-surface p-3">
              <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-accent-bright">
                {t.cupDrawParticipantTitle ?? "Participating Teams"}
              </h4>
              <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
                {rows
                  .filter((row) => row.pos >= 9 && row.pos <= 24)
                  .sort((a, b) => a.pos - b.pos)
                  .map((row) => (
                    <div
                      key={row.club}
                      className="flex items-center gap-2 text-xs"
                    >
                      <span className="w-5 text-right tabular text-ink-muted">
                        {row.pos}.
                      </span>
                      <span
                        className={`truncate ${
                          isUserClub(row.club)
                            ? "font-bold text-accent-bright"
                            : "font-semibold text-ink"
                        }`}
                      >
                        {row.club}
                      </span>
                      {isUserClub(row.club) && (
                        <UserClubMarker
                          label={t.cupDrawUserTeam ?? "Your club in this draw"}
                        />
                      )}
                    </div>
                  ))}
              </div>
            </section>
          )}
          {drawPhase === "ready" && (
            <div className="flex flex-1 items-center justify-center rounded-menu border border-hairline bg-surface p-6 text-center text-sm text-ink-muted">
              {t.europeanPlayoffDrawReady ??
                "The seeded and unseeded teams are ready. Start the draw to reveal the play-off ties."}
            </div>
          )}
          {drawPhase === "drawing" && (
            <div className="flex flex-1 items-center justify-center rounded-menu border border-hairline bg-surface p-6 text-center text-sm font-bold text-accent-bright">
              {t.cupDrawInProgress ?? "Drawing..."}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
