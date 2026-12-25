import type { PlayerSimState, TeamIndex, Vec2 } from "../simTypes";

export type SetPieceKind = "KickOff" | "ThrowIn" | "GoalKick" | "CornerKick" | "FreeKick" | "IndirectFreeKick" | "Penalty" | "DroppedBall";
export type MatchPhase = "Playing" | "SetPiece" | "VarReview" | "HalfTime" | "PenaltyShootout" | "FullTime";
export type CardKind = "Yellow" | "SecondYellow" | "DirectRed";
export type CornerRoutine = "NearPost" | "FarPost" | "Short" | "EdgeOfBox";

export type RuleEvent =
  | { type: "offside"; playerId: string; lineX: number }
  | { type: "foul"; offenderId: string; victimId: string; inBox: boolean; severity: "careless" | "reckless" | "serious" }
  | { type: "handball"; playerId: string; inBox: boolean }
  | { type: "card"; playerId: string; kind: CardKind }
  | { type: "restart"; kind: SetPieceKind; spot: Vec2; takerId: string; routine?: CornerRoutine }
  | { type: "advantage"; teamIndex: TeamIndex }
  | { type: "var"; subject: "goal" | "penalty" | "redCard"; overturned: boolean }
  | { type: "substitution"; teamIndex: TeamIndex; outId: string; inId: string }
  | { type: "shootoutKick"; teamIndex: TeamIndex; takerId: string; scored: boolean }
  | { type: "phase"; phase: MatchPhase };

export interface CompetitionConfig {
  offsideEnabled: boolean;
  varEnabled: boolean;
  yellowCardBanThreshold: number;
  benchSize: number;
  maxSubs: number;
  subWindows: number;
  awayGoalsRule: boolean;
  extraTimeEnabled: boolean;
  shootoutEnabled: boolean;
  /** Skor leg pertama dari sudut pandang tim 0 dan tim 1 pada laga ini. */
  firstLeg: [number, number] | null;
  /** Peluang wasit salah mengambil keputusan penting (0..1). */
  refereeErrorRate: number;
}

export const LEAGUE_CONFIG: CompetitionConfig = {
  offsideEnabled: true,
  varEnabled: true,
  yellowCardBanThreshold: 5,
  benchSize: 9,
  maxSubs: 5,
  subWindows: 3,
  awayGoalsRule: false,
  extraTimeEnabled: false,
  shootoutEnabled: false,
  firstLeg: null,
  refereeErrorRate: 0.08,
};

export interface PlayerRuleAttributes {
  composure: number;
  penaltyTaking: number;
  gkDiving: number;
  fatigue: number;
  heading?: number;
  longShots?: number;
  freeKick?: number;
  technique?: number;
  anticipation?: number;
  finishing?: number;
}

export interface PendingRestart {
  kind: SetPieceKind;
  teamIndex: TeamIndex;
  spot: Vec2;
  takerId: string;
  timer: number;
  routine?: CornerRoutine;
}

export interface VarCheck {
  subject: "goal" | "penalty" | "redCard";
  overturned: boolean;
  timer: number;
  teamIndex: TeamIndex;
  spot: Vec2;
  playerId: string;
}

export interface RulesState {
  config: CompetitionConfig;
  phase: MatchPhase;
  period: 1 | 2 | 3 | 4;
  /** Detik simulasi pada babak berjalan; 1 detik = 1 menit pertandingan. */
  periodElapsed: number;
  stoppage: number;
  breakTimer: number;
  restart: PendingRestart | null;
  varCheck: VarCheck | null;
  /** Posisi offside yang direkam saat bola dilepas. */
  pendingOffside: { teamIndex: TeamIndex; playerIds: string[]; lineX: number } | null;
  advantage: { teamIndex: TeamIndex; spot: Vec2; timer: number } | null;
  yellowCards: Record<string, number>;
  sentOff: PlayerSimState[];
  subsUsed: [number, number];
  windowsUsed: [number, number];
  /** Penanda penghentian agar beberapa pergantian sekaligus hanya memakai satu window. */
  stoppageId: number;
  lastWindowStoppage: [number, number];
  substitutedOut: string[];
  attributes: Record<string, PlayerRuleAttributes>;
  shootout: { scores: [number, number]; taken: [number, number]; next: TeamIndex; timer: number } | null;
  winner: TeamIndex | null;
}

export function createRulesState(config: CompetitionConfig = LEAGUE_CONFIG): RulesState {
  return {
    config, phase: "Playing", period: 1, periodElapsed: 0, stoppage: 0, breakTimer: 0,
    restart: null, varCheck: null, pendingOffside: null, advantage: null,
    yellowCards: {}, sentOff: [], subsUsed: [0, 0], windowsUsed: [0, 0],
    stoppageId: 0, lastWindowStoppage: [-1, -1], substitutedOut: [], attributes: {},
    shootout: null, winner: null,
  };
}
