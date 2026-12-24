/** Membaca situasi di lapangan: jarak, sudut, penghalang, dan jenis tembakan. */
import type { MatchSimState, PlayerSimState } from "../simTypes";
import { GOAL_BOTTOM_Y, GOAL_TOP_Y, distance, distanceToSegment, goalCenter, toDepth, PITCH_LENGTH } from "../simMath";
import type { ShotType } from "./shotTypes";

export interface ShotContext {
  type: ShotType;
  distance: number;
  /** Lebar sudut gawang yang terlihat (radian). */
  angle: number;
  blockers: PlayerSimState[];
  pressure: number;
}

export function goalAngle(from: { x: number; y: number }, goalX: number): number {
  const top = Math.atan2(GOAL_TOP_Y - from.y, Math.abs(goalX - from.x));
  const bottom = Math.atan2(GOAL_BOTTOM_Y - from.y, Math.abs(goalX - from.x));
  return Math.abs(bottom - top);
}

export function readShotContext(state: MatchSimState, shooter: PlayerSimState): ShotContext {
  const team = shooter.teamIndex;
  const goal = goalCenter(team);
  const range = distance(shooter.pos, goal);
  const angle = goalAngle(shooter.pos, goal.x);
  const opponents = state.players.filter((p) => p.teamIndex !== team);
  const outfield = opponents.filter((p) => p.role !== "GK");
  const depth = toDepth(shooter.pos.x, team);
  const blockers = outfield.filter(
    (p) => toDepth(p.pos.x, team) > depth && distanceToSegment(p.pos, shooter.pos, goal) < 1.5
  );
  const pressure = outfield.filter((p) => distance(p.pos, shooter.pos) < 3).length;
  const keeper = opponents.find((p) => p.role === "GK");
  const isClear = !outfield.some(
    (p) => toDepth(p.pos.x, team) > depth && Math.abs(p.pos.y - shooter.pos.y) < 9
  );
  const inBox = depth > PITCH_LENGTH - 16.5 && Math.abs(shooter.pos.y - goal.y) < 20.16;
  const chance = state.chance && state.chance.teamIndex === team && state.chance.until >= state.elapsedSeconds
    ? state.chance.source : null;

  let type: ShotType = inBox ? "insideBox" : "outsideBox";
  if (angle < 0.25 && range < 22) type = "tightAngle";
  else if (chance === "rebound" && range < 14) type = "rebound";
  else if (chance === "corner" && inBox) type = "header";
  else if (chance === "clearance" && range < 25) type = "volley";
  else if (isClear && keeper && distance(keeper.pos, goal) > 8 && range >= 16 && range < 35) type = "chip";
  else if (isClear && range < 25) type = "oneOnOne";

  return { type, distance: range, angle, blockers, pressure };
}
