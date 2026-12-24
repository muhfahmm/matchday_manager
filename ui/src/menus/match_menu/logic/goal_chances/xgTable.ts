import type { ShotType } from "./shotTypes";

/** Kisaran xG dari PRD [minimum, maksimum]. Ubah di sini saat tuning. */
export const XG_RANGE: Record<ShotType, readonly [number, number]> = {
  oneOnOne: [0.35, 0.65],
  insideBox: [0.12, 0.45],
  penalty: [0.75, 0.8],
  directFreeKick: [0.05, 0.14],
  outsideBox: [0.02, 0.08],
  header: [0.05, 0.22],
  volley: [0.03, 0.16],
  rebound: [0.15, 0.4],
  chip: [0.15, 0.35],
  tightAngle: [0.02, 0.06],
  ownGoal: [0.005, 0.02],
};
