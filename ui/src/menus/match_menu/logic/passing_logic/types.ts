export type TeamSide = "home" | "away";

export type PassKind =
  | "short"
  | "long"
  | "progressive"
  | "through_ball"
  | "short_through"
  | "long_through"
  | "switch"
  | "cross"
  | "cutback"
  | "one_two"
  | "clearance";

export type FocusArea = "left" | "middle" | "right" | "wings";
export type Directness = "short" | "mixed" | "direct";
export type Tempo = "low" | "standard" | "high";

export interface Vec2 {
  x: number;
  y: number;
}

export interface PlayerAttributes {
  passing: number;
  vision: number;
  technique: number;
  composure: number;
  firstTouch: number;
  anticipation: number;
  interceptions: number;
  weakFoot: number;
}

export interface MatchPlayer {
  id: string;
  team: TeamSide;
  number: number;
  isGk: boolean;
  pos: Vec2;
  vel: Vec2;
  facingDeg: number;
  stamina: number;
  pressure: number;
  offsideLineX: number;
  attrs: PlayerAttributes;
  preferredFoot: "L" | "R";
}

export interface TeamTactics {
  directness: Directness;
  tempo: Tempo;
  focusArea: FocusArea;
  workBallIntoBox: boolean;
  playOutFromDefence: boolean;
  moreRiskyPasses: boolean;
  takeFewerRisks: boolean;
  offsideEnabled: boolean;
  focusWeight?: number;
  crossBias?: number;
  cutbackBias?: number;
}

export interface PassCandidate {
  id: string;
  passerId: string;
  receiverId: string | null;
  kind: PassKind;
  targetPos: Vec2;
  distance: number;
  laneClearance: number;
  closestDefenderDist: number;
  interceptRisk: number;
  progressionGain: number;
  inFinalThird: boolean;
  inBox: boolean;
  isOffsideSnapshot: boolean;
  usesWeakFoot: boolean;
}

export interface ScoredPassCandidate extends PassCandidate {
  score: number;
  expectedCompletion: number;
  estimatedXa: number;
  breakdown: {
    safety: number;
    progression: number;
    xa: number;
    tacticalBias: number;
  };
}

export interface PassExecutionEvent {
  tick: number;
  passerId: string;
  receiverId: string | null;
  kind: PassKind;
  startPos: Vec2;
  aimPos: Vec2;
  actualEndPos: Vec2;
  speed: number;
  zPeak: number;
  curve: number;
  offsideTriggered: boolean;
  offsidePlayerId: string | null;
  isThroughBall: boolean;
}

export type ReceptionOutcome =
  | "controlled"
  | "heavy_touch"
  | "intercepted"
  | "deflected"
  | "out_of_bounds";

export interface PassReceptionResult {
  tick: number;
  outcome: ReceptionOutcome;
  ownerId: string | null;
  team: TeamSide | null;
  ballPos: Vec2;
  firstTouchQuality: number;
  passAndMoveFlag: boolean;
  interceptorId: string | null;
  deflectorId: string | null;
}

export interface PassingMetricsState {
  attempts: number;
  completed: number;
  keyPasses: number;
  progressivePasses: number;
  totalXa: number;
  edgeCounts: Record<string, number>;
}
