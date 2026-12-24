import type { TeamIndex, Vec2 } from "../simTypes";

export type ShotType =
  | "oneOnOne" | "insideBox" | "penalty" | "directFreeKick" | "outsideBox"
  | "header" | "volley" | "rebound" | "chip" | "tightAngle" | "ownGoal";

export type ShotOutcome = "goal" | "save" | "block" | "miss" | "woodwork";
export type ShootingInstruction = "normal" | "work_ball_into_box" | "shoot_on_sight";
/** Asal peluang, karena mesin 2D belum punya ketinggian bola. */
export type ChanceSource = "corner" | "rebound" | "clearance";

export interface ActiveShot {
  outcome: ShotOutcome;
  teamIndex: TeamIndex;
  /** Titik sasaran di garis gawang. */
  target: Vec2;
  /** Kedalaman (dari gawang penyerang sendiri) tempat hasil diterapkan. */
  stopDepth: number;
  xg: number;
  type: ShotType;
}
