// /match_menu/logic/ballSafety.ts
const PITCH_LENGTH = 105;
/** Sapuan hanya sah bila pembawa bola berada di bawah kedalaman ini (meter dari gawang sendiri). */
const CLEARANCE_MAX_DEPTH = 45;
/** Titik terjauh operan terobosan, agar bola tidak bergulir keluar garis gawang. */
const LEAD_PASS_MAX_DEPTH = 96;
/** Hanya sebagian tembakan yang diblok yang berbelok ke belakang menjadi sepak pojok. */
const BLOCK_CORNER_CHANCE = 0.3;
const BLOCK_FORWARD_SPEED = 12;
const BLOCK_CORNER_SPEED = 14;
const BLOCK_SIDE_SPREAD = 14;

export const isClearanceAllowed = (depth: number): boolean => depth < CLEARANCE_MAX_DEPTH;

export function clampLeadX(x: number, direction: 1 | -1): number {
  const depth = direction === 1 ? x : PITCH_LENGTH - x;
  const safeDepth = Math.max(2, Math.min(LEAD_PASS_MAX_DEPTH, depth));
  return direction === 1 ? safeDepth : PITCH_LENGTH - safeDepth;
}

/** `direction` adalah arah serang tim bek; dua nilai acak berasal dari RNG ber-seed. */
export function blockDeflection(direction: 1 | -1, cornerRoll: number, sideRoll: number): { x: number; y: number } {
  const isTowardOwnLine = cornerRoll < BLOCK_CORNER_CHANCE;
  return {
    x: isTowardOwnLine ? -direction * BLOCK_CORNER_SPEED : direction * BLOCK_FORWARD_SPEED,
    y: (sideRoll - 0.5) * BLOCK_SIDE_SPREAD,
  };
}
