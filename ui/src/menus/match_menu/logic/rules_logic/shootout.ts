import type { MatchSimState, PlayerSimState, TeamIndex } from "../simTypes";
import { clamp, nextRandom } from "../simMath";
import { opponentOf } from "./restarts";
import type { PlayerRuleAttributes } from "./ruleTypes";

const KICK_INTERVAL = 1.5;
const BEST_OF = 5;
const DEFAULT_ATTRIBUTES: PlayerRuleAttributes = { composure: 10, penaltyTaking: 10, gkDiving: 10, fatigue: 0 };

/** Atribut skala 1..20, fatigue 0..1. */
export function penaltyConversionChance(taker: PlayerRuleAttributes, keeper: PlayerRuleAttributes): number {
  const skill = (taker.composure + taker.penaltyTaking) / 2;
  return clamp(0.76 + (skill - 10) * 0.012 - (keeper.gkDiving - 10) * 0.01 - taker.fatigue * 0.1, 0.4, 0.95);
}

function decidedWinner(scores: [number, number], taken: [number, number]): TeamIndex | null {
  for (const team of [0, 1] as const) {
    const other = opponentOf(team);
    const otherRemaining = Math.max(0, BEST_OF - taken[other]);
    if (taken[0] <= BEST_OF && taken[1] <= BEST_OF && scores[team] > scores[other] + otherRemaining) return team;
  }
  const isSuddenDeathRoundDone = taken[0] > BEST_OF && taken[0] === taken[1];
  if (isSuddenDeathRoundDone && scores[0] !== scores[1]) return scores[0] > scores[1] ? 0 : 1;
  return null;
}

export function updateShootout(state: MatchSimState, dt: number): void {
  const shootout = state.rules.shootout;
  if (!shootout) return;
  if (shootout.timer - dt > 0) {
    state.rules.shootout = { ...shootout, timer: shootout.timer - dt };
    return;
  }
  const team = shootout.next;
  const takers = state.players.filter((p) => p.teamIndex === team);
  const taker: PlayerSimState | undefined = takers[takers.length - 1 - (shootout.taken[team] % Math.max(1, takers.length))];
  const keeper = state.players.find((p) => p.teamIndex !== team && p.role === "GK");
  if (!taker) return;
  const attributesOf = (id: string | undefined) => (id ? state.rules.attributes[id] : undefined) ?? DEFAULT_ATTRIBUTES;
  const scored = nextRandom(state) < penaltyConversionChance(attributesOf(taker.id), attributesOf(keeper?.id));
  const scores: [number, number] = [...shootout.scores];
  const taken: [number, number] = [...shootout.taken];
  taken[team] += 1;
  if (scored) scores[team] += 1;
  state.events.push({ type: "shootoutKick", teamIndex: team, takerId: taker.id, scored });
  state.rules.shootout = { scores, taken, next: opponentOf(team), timer: KICK_INTERVAL };
  const winner = decidedWinner(scores, taken);
  if (winner === null) return;
  state.rules.winner = winner;
  state.rules.phase = "FullTime";
}
