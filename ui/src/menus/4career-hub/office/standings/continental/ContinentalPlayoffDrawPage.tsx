import { useEffect, useMemo, useState } from "react";
import {
  getEuropeanPlayoffDrawDate,
  UCL_LEAGUE_PHASE_RULES,
  type EuropeanCompetitionId,
} from "../../../../../competitionLogic/europe/europeanScheduleLogic";
import { useTranslation } from "../../../../../i18n/useTranslation";
import type { CupDrawTeamRosterEntry } from "../../cup_draw/cupDrawLogic";
import { normalizeFixtureClubName } from "../../fixtures/fixturesData";
import {
  getContinentalStandings,
  type ContinentalCompetitionTeam,
} from "../shared/standingsData";
import {
  CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
  getStoredContinentalPlayoffDraw,
  performContinentalPlayoffDraw,
} from "./continentalPlayoffBracketLogic";

interface ContinentalPlayoffDrawPageProps {
  competition: EuropeanCompetitionId;
  seasonYear: number;
  currentDate: string;
  userClubName?: string;
  teamRoster: CupDrawTeamRosterEntry[];
}

export function ContinentalPlayoffDrawPage({
  competition,
  seasonYear,
  currentDate,
  userClubName,
  teamRoster,
}: ContinentalPlayoffDrawPageProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [drawVersion, setDrawVersion] = useState(0);
  const [drawError, setDrawError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"participants" | "drawing" | "complete">(
    () =>
      getStoredContinentalPlayoffDraw(competition, seasonYear)
        ? "complete"
        : "participants"
  );
  const [animationDraw, setAnimationDraw] =
    useState<ReturnType<typeof performContinentalPlayoffDraw> | null>(null);
  const [visibleTieCount, setVisibleTieCount] = useState(0);
  useEffect(() => {
    const refreshDraw = () => setDrawVersion((version) => version + 1);
    window.addEventListener(CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT, refreshDraw);
    return () =>
      window.removeEventListener(
        CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
        refreshDraw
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
    [competition, continentalTeams, drawVersion]
  );
  const draw = getStoredContinentalPlayoffDraw(competition, seasonYear);
  const drawDate = getEuropeanPlayoffDrawDate(competition, seasonYear);
  const phaseComplete =
    rows.length === UCL_LEAGUE_PHASE_RULES.teamCount &&
    rows.every((row) => row.played >= UCL_LEAGUE_PHASE_RULES.matchdayCount);
  const eligibleTeams = rows.filter(
    (row) =>
      row.pos > UCL_LEAGUE_PHASE_RULES.directRoundOf16Positions &&
      row.pos <= UCL_LEAGUE_PHASE_RULES.knockoutPlayoffPositions
  );
  const seededTeams = eligibleTeams.filter((row) => row.pos <= 16);
  const unseededTeams = eligibleTeams.filter((row) => row.pos > 16);
  const canDraw = Boolean(
    !draw &&
      drawDate &&
      currentDate >= drawDate &&
      phaseComplete &&
      eligibleTeams.length === 16
  );

  const conductDraw = () => {
    try {
      const nextDraw = performContinentalPlayoffDraw(
        competition,
        seasonYear,
        currentDate,
        rows
      );
      setAnimationDraw(nextDraw);
      setVisibleTieCount(0);
      setPhase("drawing");
      setDrawError(null);
      setDrawVersion((version) => version + 1);
    } catch (error: unknown) {
      console.error("Could not conduct the European playoff draw.", error);
      setDrawError(
        error instanceof Error
          ? error.message
          : t.europeanPlayoffDrawError ?? "The play-off draw failed. Try again."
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
  const renderTeams = (
    heading: string,
    teams: typeof eligibleTeams,
    tone: string
  ) => (
    <section className="rounded-menu border border-hairline bg-elevated/40 p-3">
      <h4 className={`mb-2 text-xs font-extrabold ${tone}`}>{heading}</h4>
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {teams.map((team) => (
          <div
            key={team.club}
            className={`flex items-center justify-between rounded-menu border border-hairline bg-surface px-3 py-2 text-xs ${
              isUserClub(team.club) ? "font-bold text-accent-bright" : "text-ink"
            }`}
          >
            <span className="min-w-0 truncate">{team.club}</span>
            <span className="ml-2 shrink-0 tabular text-ink-muted">
              {team.pos}
            </span>
          </div>
        ))}
      </div>
    </section>
  );

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-4 overflow-y-auto rounded-menu border border-hairline bg-surface p-4">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-3">
        <div>
          <h3 className="text-sm font-extrabold text-ink">
            {t.europeanPlayoffDrawPageTitle ??
              `${competition.toUpperCase()} Play-off Draw`}
          </h3>
          <p className="mt-1 text-xs text-ink-muted">
            {draw && phase !== "drawing"
              ? t.europeanPlayoffDrawComplete ??
                "The play-off draw is complete."
              : phase === "drawing"
                ? t.cupDrawInProgress ?? "Drawing ties one by one..."
                : t.europeanPlayoffDrawParticipants ??
                  "Review the seeded and unseeded teams entering the play-off draw."}
          </p>
        </div>
        {drawDate && (
          <span className="rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink-muted">
            {t.europeanPlayoffDrawDateLabel ?? "Draw date"}: {drawDate}
          </span>
        )}
      </header>

      {draw ? (
        <section className="flex flex-col gap-2">
          <h4 className="text-xs font-extrabold text-accent-bright">
            {t.europeanPlayoffDrawResults ?? "Play-off draw results"}
          </h4>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {(phase === "drawing"
              ? animationDraw?.ties.slice(0, visibleTieCount) ?? []
              : draw.ties
            ).map((tie, index) => (
              <div
                key={tie.id}
                className="rounded-menu border border-hairline bg-elevated/50 p-3"
              >
                <div className="mb-2 text-[10px] font-bold uppercase tracking-wide text-ink-muted">
                  {t.europeanPlayoffTie ?? "Tie"} {index + 1}
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_2rem_minmax(0,1fr)] items-center gap-2 text-xs font-semibold text-ink">
                  <span className="min-w-0 truncate">
                    {tie.seededTeam.pos}. {tie.seededTeam.club}
                  </span>
                  <span className="text-center text-accent-bright">vs</span>
                  <span className="min-w-0 truncate text-right">
                    {tie.unseededTeam.pos}. {tie.unseededTeam.club}
                  </span>
                </div>
              </div>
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
          {!phaseComplete && (
            <p className="rounded-menu border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
              {t.europeanBracketWaitingForLeaguePhase ??
                "The draw is available after all 8 league-phase matchdays are complete."}
            </p>
          )}
          {renderTeams(
            t.europeanSeededTeams ?? "Seeded teams · Positions 9–16",
            seededTeams,
            "text-accent-bright"
          )}
          {renderTeams(
            t.europeanUnseededTeams ?? "Unseeded teams · Positions 17–24",
            unseededTeams,
            "text-amber-300"
          )}
          {drawError && (
            <p className="text-xs text-red-300" role="alert">
              {drawError}
            </p>
          )}
          <div className="flex justify-end">
            <button
              type="button"
              disabled={!canDraw}
              onClick={conductDraw}
              className="cursor-pointer rounded-menu bg-accent px-4 py-2 text-xs font-extrabold text-canvas hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t.europeanConductPlayoffDraw ?? "Conduct play-off draw"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
