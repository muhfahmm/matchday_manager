import { useEffect, useMemo, useState } from "react";
import {
  getEuropeanPlayoffDrawDate,
  UCL_LEAGUE_PHASE_RULES,
  type EuropeanCompetitionId,
} from "../../../../competitionLogic/europe/europeanScheduleLogic";
import { useTranslation } from "../../../../i18n/useTranslation";
import {
  getRecordedFixtureResult,
  normalizeFixtureClubName,
} from "../fixtures/fixturesData";
import { UserClubMarker } from "../UserClubMarker";
import type { StandingRow } from "./standingsData";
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
  const [drawVersion, setDrawVersion] = useState(0);
  const [drawError, setDrawError] = useState<string | null>(null);
  useEffect(() => {
    const refreshDraw = () => setDrawVersion((version) => version + 1);
    window.addEventListener(CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT, refreshDraw);
    return () =>
      window.removeEventListener(
        CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
        refreshDraw
      );
  }, []);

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
                                —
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
        <div className="flex flex-col gap-3 rounded-menu border border-hairline bg-elevated/40 p-4">
          <p className="text-sm font-semibold text-ink">
            {t.europeanPlayoffDrawDateLabel ?? "Play-off draw date"}:{" "}
            <span className="tabular text-accent-bright">{drawDate}</span>
          </p>
          <p className="text-xs text-ink-muted">
            {t.europeanPlayoffDrawWait ??
              "Opponent pairings stay hidden until the scheduled draw is conducted."}
          </p>
          {drawError && (
            <p className="text-xs text-red-300" role="alert">
              {drawError}
            </p>
          )}
          {canDraw && (
            <button
              type="button"
              onClick={performDraw}
              className="w-fit cursor-pointer rounded-menu bg-accent px-4 py-2 text-xs font-bold text-canvas hover:brightness-110"
            >
              {t.europeanConductPlayoffDraw ?? "Conduct play-off draw"}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
