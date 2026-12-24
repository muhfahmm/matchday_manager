/** Menentukan hasil tembakan saat dilepas, agar lintasan bola cocok dengan hasilnya. */
import type { MatchSimState, PlayerSimState, Vec2 } from "../simTypes";
import {
  CENTER, GOAL_BOTTOM_Y, GOAL_TOP_Y, PITCH_LENGTH, clamp, goalCenter, nextRandom, toDepth,
} from "../simMath";
import type { ShotContext } from "./shotContext";
import type { ActiveShot, ShotOutcome } from "./shotTypes";

const WOODWORK_CHANCE = 0.03;

export function resolveShot(state: MatchSimState, shooter: PlayerSimState, context: ShotContext, xg: number): ActiveShot {
  const team = shooter.teamIndex;
  const blocker = [...context.blockers].sort((a, b) => toDepth(a.pos.x, team) - toDepth(b.pos.x, team))[0];
  // Tahap 1: diblok, tepat sasaran, atau meleset. Tahap 2: gol atau diselamatkan.
  const blockChance = blocker ? clamp(0.2 + context.blockers.length * 0.1, 0, 0.45) : 0;
  const onTargetChance = clamp(Math.max(xg + 0.1, 0.45 - context.distance * 0.005), 0, 1 - blockChance);
  const roll = nextRandom(state);
  let outcome: ShotOutcome;
  if (roll < xg) outcome = "goal";
  else if (roll < onTargetChance) outcome = "save";
  else if (roll < onTargetChance + blockChance) outcome = "block";
  else outcome = nextRandom(state) < WOODWORK_CHANCE / Math.max(0.1, 1 - xg) ? "woodwork" : "miss";

  const keeper = state.players.find((p) => p.teamIndex !== team && p.role === "GK");
  if (outcome === "save" && !keeper) outcome = "goal";
  const side = nextRandom(state) < 0.5 ? -1 : 1;
  const post = side < 0 ? GOAL_TOP_Y : GOAL_BOTTOM_Y;
  let y = CENTER.y + (nextRandom(state) - 0.5) * 6.4;
  if (outcome === "woodwork") y = post;
  if (outcome === "miss") y = post + side * (0.6 + nextRandom(state) * 5);
  const target: Vec2 = { x: goalCenter(team).x, y };

  let stopDepth = PITCH_LENGTH;
  if (outcome === "woodwork") stopDepth = PITCH_LENGTH - 0.3;
  if (outcome === "save" && keeper) stopDepth = Math.max(toDepth(shooter.pos.x, team), toDepth(keeper.pos.x, team));
  if (outcome === "block" && blocker) stopDepth = toDepth(blocker.pos.x, team);
  return { outcome, teamIndex: team, target, stopDepth: Math.min(stopDepth, PITCH_LENGTH), xg, type: context.type };
}
