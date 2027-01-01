import { useEffect, useMemo, useState } from "react";
import {
  getEuropeanLeaguePhasePots,
  getEuropeanLeaguePhaseScheduleAsync,
  getStoredEuropeanLeaguePhaseSchedule,
  saveEuropeanLeaguePhaseSchedule,
  EUROPEAN_LEAGUE_PHASE_DRAW_UPDATED_EVENT,
  type EuropeanLeaguePhaseCompetition,
  type EuropeanLeaguePhaseMatch,
} from "../../../../../competitionLogic/europe/europeanLeaguePhaseLogic";
import type { CupDrawTeamRosterEntry } from "../../cup_draw/cupDrawLogic";
import { useTranslation } from "../../../../../i18n/useTranslation";

const COMPETITIONS: EuropeanLeaguePhaseCompetition[] = ["ucl", "uel", "uecl"];
const COMPETITION_NAMES: Record<EuropeanLeaguePhaseCompetition, string> = {
  ucl: "UEFA Champions League",
  uel: "UEFA Europa League",
  uecl: "UEFA Conference League",
};

interface EuropeanLeaguePhaseDrawPageProps {
  seasonYear: number;
  drawDate: string;
  teamRoster: CupDrawTeamRosterEntry[];
}

export function EuropeanLeaguePhaseDrawPage({
  seasonYear,
  drawDate,
  teamRoster,
}: EuropeanLeaguePhaseDrawPageProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [competition, setCompetition] =
    useState<EuropeanLeaguePhaseCompetition>("ucl");
  const [revision, setRevision] = useState(0);
  const [drawing, setDrawing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => setRevision((value) => value + 1);
    window.addEventListener(EUROPEAN_LEAGUE_PHASE_DRAW_UPDATED_EVENT, refresh);
    return () =>
      window.removeEventListener(
        EUROPEAN_LEAGUE_PHASE_DRAW_UPDATED_EVENT,
        refresh
      );
  }, []);

  const pots = useMemo(
    () => getEuropeanLeaguePhasePots(competition, teamRoster),
    [competition, teamRoster]
  );
  const savedSchedule = getStoredEuropeanLeaguePhaseSchedule(
    competition,
    teamRoster,
    seasonYear
  );
  const isComplete = COMPETITIONS.every((cup) =>
    getStoredEuropeanLeaguePhaseSchedule(cup, teamRoster, seasonYear)
  );

  const conductDraw = async () => {
    setDrawing(true);
    setError(null);
    try {
      const schedules = await Promise.all(
        COMPETITIONS.map(async (cup) => ({
          competition: cup,
          schedule: await getEuropeanLeaguePhaseScheduleAsync(
            cup,
            teamRoster,
            seasonYear
          ),
        }))
      );
      for (const { competition: cup, schedule } of schedules) {
        saveEuropeanLeaguePhaseSchedule(cup, teamRoster, seasonYear, schedule);
      }
    } catch (drawError) {
      const message =
        drawError instanceof Error ? drawError.message : String(drawError);
      console.error("Could not conduct European League Phase draws.", drawError);
      setError(message);
    } finally {
      setDrawing(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-4 rounded-menu border border-hairline bg-surface p-4">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3">
        <div>
          <h3 className="text-sm font-extrabold text-ink">
            {t.europeanLeaguePhaseDrawTitle ?? "European League Phase Draw"}
          </h3>
          <p className="text-xs text-ink-muted">
            {(t.europeanLeaguePhaseDrawDate ?? "Scheduled {date}, after qualifying is complete")
              .replace("{date}", drawDate)}
          </p>
        </div>
        <button
          type="button"
          disabled={drawing || isComplete}
          onClick={() => void conductDraw()}
          className="cursor-pointer rounded-menu bg-accent px-4 py-2 text-xs font-extrabold text-canvas hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-50"
        >
          {drawing
            ? t.europeanLeaguePhaseDrawing ?? "Drawing..."
            : isComplete
              ? t.europeanLeaguePhaseDrawComplete ?? "Draw complete"
              : t.europeanLeaguePhaseConductDraw ?? "Conduct League Phase Draw"}
        </button>
      </header>

      {error && (
        <p className="rounded-menu border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200" role="alert">
          {error}
        </p>
      )}

      <nav className="flex flex-wrap gap-2" aria-label="European competitions">
        {COMPETITIONS.map((cup) => (
          <button
            key={cup}
            type="button"
            onClick={() => setCompetition(cup)}
            className={`rounded-menu border px-3 py-1.5 text-xs font-bold ${
              competition === cup
                ? "border-accent bg-accent text-canvas"
                : "border-hairline bg-elevated text-ink-muted hover:text-ink"
            }`}
          >
            {cup.toUpperCase()}
          </button>
        ))}
      </nav>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <h4 className="mb-2 text-sm font-bold text-accent-bright">
          {COMPETITION_NAMES[competition]} · {t.europeanLeaguePhasePots ?? "Draw pots"}
        </h4>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {pots.map((pot, index) => (
            <section
              key={`${competition}-pot-${index + 1}`}
              className="rounded-menu border border-hairline bg-elevated/30 p-3"
            >
              <h5 className="mb-2 text-xs font-extrabold text-ink">
                {(t.europeanLeaguePhasePot ?? "Pot {pot}").replace(
                  "{pot}",
                  String(index + 1)
                )}
              </h5>
              <ol className="space-y-1">
                {pot.map((club) => (
                  <li
                    key={club.club_name}
                    className="truncate rounded border border-hairline bg-surface px-2 py-1 text-[11px] text-ink"
                    title={`${club.club_name} · ${club.country}`}
                  >
                    {club.club_name}
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>

        {savedSchedule && (
          <section className="mt-5">
            <h4 className="mb-3 text-sm font-bold text-accent-bright">
              {t.europeanLeaguePhaseOpponents ?? "League Phase fixtures"}
            </h4>
            <div className="grid gap-3 lg:grid-cols-2">
              {savedSchedule.map((round, roundIndex) => (
                <div
                  key={`${competition}-matchday-${roundIndex + 1}`}
                  className="rounded-menu border border-hairline bg-elevated/30 p-3"
                >
                  <h5 className="mb-2 text-xs font-extrabold text-ink">
                    {(t.europeanLeaguePhaseMatchday ?? "Week {week}").replace(
                      "{week}",
                      String(roundIndex + 1)
                    )}
                  </h5>
                  <div className="grid gap-1 sm:grid-cols-2">
                    {round.map((match: EuropeanLeaguePhaseMatch, index) => (
                      <p
                        key={`${competition}-${roundIndex}-${index}`}
                        className="truncate rounded border border-hairline bg-surface px-2 py-1 text-[10px] text-ink-muted"
                      >
                        <span className="mr-1 text-accent-bright">
                          P{match.pot}
                        </span>
                        {match.home} – {match.away}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
      <span className="sr-only" aria-live="polite">
        {revision}
      </span>
    </div>
  );
}
