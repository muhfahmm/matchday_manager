import { generatePassCandidates } from "./candidates";
import { executePass } from "./execution";
import { recordPassMetrics } from "./metrics";
import { resolvePassReception } from "./reception";
import { createSeededRng } from "./rng";
import { scorePassCandidates } from "./scoring";
import type { MatchPlayer, PassingMetricsState, TeamTactics } from "./types";

export * from "./types";
export { createPassingMetrics } from "./metrics";

export function runPassingTick(params: {
  matchSeed: number;
  tick: number;
  passer: MatchPlayer;
  teammates: MatchPlayer[];
  opponents: MatchPlayer[];
  tactics: TeamTactics;
  metrics: PassingMetricsState;
  leadsToShotWithinWindow?: boolean;
}) {
  const rng = createSeededRng(params.matchSeed ^ Math.imul(params.tick + 1, 2654435761));
  const candidates = generatePassCandidates(params.passer, params.teammates, params.opponents, params.tactics);
  const scored = scorePassCandidates(params.passer, candidates, params.tactics);
  const topScore = scored[0].score;
  const nearTop = scored.filter((c) => c.kind !== "clearance" && topScore - c.score <= 0.08).slice(0, 3);
  const chosen = nearTop.length > 1 ? nearTop[Math.floor(rng.next() * nearTop.length)] : scored[0];

  const execution = executePass(params.tick, params.passer, chosen, params.tactics, rng);
  const receiver = params.teammates.find((p) => p.id === execution.receiverId) ?? null;
  const reception = resolvePassReception(execution, receiver, params.opponents, rng);

  recordPassMetrics(
    params.metrics,
    params.passer.team,
    chosen,
    execution,
    reception,
    Boolean(params.leadsToShotWithinWindow)
  );

  return { candidates: scored, chosen, execution, reception };
}
