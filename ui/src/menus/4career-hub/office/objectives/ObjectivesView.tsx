import { useTranslation } from "../../../../i18n/useTranslation";
import {
  type BoardObjective,
  type ObjectivesOverview,
  type ObjectiveStatus,
} from "./objectivesLogic";

interface ObjectivesViewProps {
  hasTeam: boolean;
  overview: ObjectivesOverview;
  highFatiguePlayerCount: number;
}

function getObjectiveTitle(
  objective: BoardObjective,
  t: Record<string, string>
): string {
  return (
    t[`objective${objective.id[0].toUpperCase()}${objective.id.slice(1)}Title`] ??
    objective.id
  );
}

function getStatusLabel(
  status: ObjectiveStatus,
  t: Record<string, string>
): string {
  return t[`objectiveStatus_${status}`] ?? status;
}

export function ObjectivesView({
  hasTeam,
  overview,
  highFatiguePlayerCount,
}: ObjectivesViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;

  const getProgress = (objective: BoardObjective) => {
    if (objective.id === "league") {
      if (objective.position === undefined || objective.targetPosition === undefined) {
        return t.objectiveProgressUnavailable ?? "—";
      }
      return (t.objectiveLeagueProgress ?? "Position {position} · target {target}")
        .replace("{position}", String(objective.position))
        .replace("{target}", String(objective.targetPosition));
    }
    return (t.objectiveWinsProgress ?? "{value} / {target} wins")
      .replace("{value}", String(objective.value))
      .replace("{target}", String(objective.target));
  };

  return (
    <section className="flex flex-col gap-4">
      <header className="rounded-menu border border-hairline bg-surface p-5">
        <h2 className="mb-1 text-sm font-bold text-accent-bright">
          {t.objectivesTitle ?? "Objectives"}
        </h2>
        <p className="text-xs text-ink-muted">
          {t.objectivesSubtitle ??
            "Season targets based on recorded league, cup, and European results."}
        </p>
      </header>
      {highFatiguePlayerCount > 0 && (
        <p
          role="status"
          className="rounded-menu border border-amber-500/30 bg-amber-500/10 p-4 text-xs font-semibold text-amber-100"
        >
          {(t.fatigueSquadWarning ??
            "{count} players are at elevated fatigue risk.")
            .replace("{count}", String(highFatiguePlayerCount))}
        </p>
      )}

      {!hasTeam ? (
        <p className="rounded-menu border border-hairline bg-surface p-5 text-sm text-ink-muted">
          {t.objectiveNoClub ?? "Select an active club to view board objectives."}
        </p>
      ) : (
        <>
          <section className="rounded-menu border border-hairline bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-ink-muted">
                  {t.objectiveBoardTrust ?? "Board trust"}
                </p>
                <p className="mt-1 text-2xl font-bold text-ink">
                  {overview.trust}%
                </p>
              </div>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                  overview.security === "pressure"
                    ? "border-red-500/30 bg-red-500/10 text-red-200"
                    : overview.security === "watch"
                      ? "border-amber-500/30 bg-amber-500/10 text-amber-200"
                      : "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                }`}
              >
                {t[`objectiveSecurity_${overview.security}`] ??
                  overview.security}
              </span>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-elevated">
              <div
                className="h-full rounded-full bg-accent-bright transition-all"
                style={{ width: `${overview.trust}%` }}
              />
            </div>
            <p className="mt-3 text-xs text-ink-muted">
              {overview.security === "pressure"
                ? t.objectiveBoardWarning ??
                  "The board is concerned about current results. No automatic dismissal is triggered."
                : t.objectiveTrustNote ??
                  "Trust is estimated from tracked competition objectives and current league position."}
            </p>
          </section>

          <section className="rounded-menu border border-hairline bg-surface p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
              <h3 className="text-sm font-bold text-ink">
                {t.objectiveSeasonTargets ?? "Season objectives"}
              </h3>
              <span className="text-xs text-ink-muted">
                {(t.objectivesCompletedCount ?? "{completed} / {total} completed")
                  .replace("{completed}", String(overview.completedObjectives))
                  .replace("{total}", String(overview.objectives.length))}
              </span>
            </div>
            {overview.objectives.length === 0 ? (
              <p className="text-sm text-ink-muted">
                {t.objectiveNoCompetitions ??
                  "Competition objectives will appear when this club's fixtures are available."}
              </p>
            ) : (
              <ul className="space-y-3">
                {overview.objectives.map((objective) => (
                  <li
                    key={objective.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-menu border border-hairline bg-elevated p-4"
                  >
                    <div className="min-w-[12rem] flex-1">
                      <p className="text-sm font-semibold text-ink">
                        {getObjectiveTitle(objective, t)}
                      </p>
                      <p className="mt-1 text-xs text-ink-muted">
                        {objective.id === "league" &&
                        objective.targetPosition !== undefined
                          ? (t.objectiveLeagueTarget ??
                              "Finish in position {target} or higher.")
                              .replace("{target}", String(objective.targetPosition))
                          : t[`objective${objective.id[0].toUpperCase()}${objective.id.slice(1)}Description`] ??
                            ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-medium text-ink">
                        {getProgress(objective)}
                      </p>
                      <span className="mt-1 inline-block text-xs text-ink-muted">
                        {getStatusLabel(objective.status, t)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <p className="rounded-menu border border-dashed border-hairline p-4 text-xs text-ink-muted">
            {t.objectiveUnsupported ??
              "Financial, youth, commercial, and club-culture objectives are not shown because those metrics are not tracked by this save yet."}
          </p>
        </>
      )}
    </section>
  );
}
