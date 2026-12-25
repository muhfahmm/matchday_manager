// /match_menu/logic/simMath.ts
import type { MatchSimState, TeamIndex, Vec2 } from "./simTypes";

export const PITCH_LENGTH = 105;
export const PITCH_WIDTH = 68;
export const GOAL_TOP_Y = 30.34;
export const GOAL_BOTTOM_Y = 37.66;
export const CENTER: Vec2 = { x: PITCH_LENGTH / 2, y: PITCH_WIDTH / 2 };

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const distance = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
export const attackDirection = (team: TeamIndex) => (team === 0 ? 1 : -1);
/** Jarak dari gawang sendiri; konversi ini berlaku dua arah. */
export const toDepth = (x: number, team: TeamIndex) => (team === 0 ? x : PITCH_LENGTH - x);
export const goalCenter = (team: TeamIndex): Vec2 => ({
  x: team === 0 ? PITCH_LENGTH : 0,
  y: PITCH_WIDTH / 2,
});

export function isInsidePenaltyBox(pos: Vec2, team: TeamIndex): boolean {
  const depth = toDepth(pos.x, team);
  return depth >= 0 && depth <= 16.5 && pos.y >= 13.84 && pos.y <= 54.16;
}

export function distanceToSegment(point: Vec2, start: Vec2, end: Vec2): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return distance(point, start);
  const ratio = clamp(((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared, 0, 1);
  return distance(point, { x: start.x + ratio * dx, y: start.y + ratio * dy });
}

/** Generator ber-seed (mulberry32). Memutasi state salinan milik tick berjalan. */
export function nextRandom(state: MatchSimState): number {
  state.randomSeed = (state.randomSeed + 0x6d2b79f5) | 0;
  let t = Math.imul(state.randomSeed ^ (state.randomSeed >>> 15), 1 | state.randomSeed);
  t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}