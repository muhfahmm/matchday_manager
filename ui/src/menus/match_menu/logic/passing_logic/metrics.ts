import type { PassExecutionEvent, PassingMetricsState, PassReceptionResult, ScoredPassCandidate } from "./types";

export function createPassingMetrics(): PassingMetricsState {
  return {
    attempts: 0,
    completed: 0,
    keyPasses: 0,
    progressivePasses: 0,
    totalXa: 0,
    edgeCounts: {},
  };
}

export function recordPassMetrics(
  state: PassingMetricsState,
  team: "home" | "away",
  chosen: ScoredPassCandidate,
  exec: PassExecutionEvent,
  reception: PassReceptionResult,
  leadsToShotWithinWindow: boolean
): void {
  state.attempts += 1;

  const completed = reception.outcome === "controlled" || reception.outcome === "heavy_touch";
  if (!completed) return;

  state.completed += 1;

  if (chosen.progressionGain >= 10 && !chosen.inBox) {
    state.progressivePasses += 1;
  }

  if (leadsToShotWithinWindow) {
    state.keyPasses += 1;
    state.totalXa += chosen.estimatedXa;
  }

  if (exec.receiverId) {
    const key = `${team}:${exec.passerId}->${exec.receiverId}`;
    state.edgeCounts[key] = (state.edgeCounts[key] ?? 0) + 1;
  }
}
