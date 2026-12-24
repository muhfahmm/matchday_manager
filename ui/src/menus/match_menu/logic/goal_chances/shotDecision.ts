/** Kapan AI menembak: dipengaruhi instruksi dan mentalitas. */
import type { Mentality } from "../simTypes";
import type { ShootingInstruction } from "./shotTypes";

const MIN_XG: Record<ShootingInstruction, number> = {
  work_ball_into_box: 0.08,
  normal: 0.035,
  shoot_on_sight: 0.018,
};
const MENTALITY_FACTOR: Record<Mentality, number> = { cautious: 1.2, balanced: 1, attacking: 0.85 };
export const MAX_SHOT_DISTANCE = 35;
const BASE_RATE = 4;
const XG_RATE = 40;

export const minShotXg = (instruction: ShootingInstruction, mentality: Mentality) =>
  MIN_XG[instruction] * MENTALITY_FACTOR[mentality];

/** Peluang menembak per detik; makin bagus peluang, makin cepat dieksekusi. */
export const shotUrgency = (xg: number) => BASE_RATE + xg * XG_RATE;
