// /match_menu/logic/simTypes.ts
import type { RuleEvent, RulesState } from "./rules_logic/ruleTypes";

export interface Vec2 {
  x: number;
  y: number;
}

export type TeamIndex = 0 | 1; // 0 = Home (menyerang ke x = 105), 1 = Away
export type Mentality = "cautious" | "balanced" | "attacking";
export type Shout = "encourage" | "focus" | "demand";
export type PlayerRole = "GK" | "DF" | "MF" | "FW";

export interface BallState {
  pos: Vec2;
  vel: Vec2;
  ownerId: string | null;
}

export interface PlayerSimState {
  id: string;
  teamIndex: TeamIndex;
  role: PlayerRole;
  basePos: Vec2;
  pos: Vec2;
  vel: Vec2;
  playstyleFit?: number;
  positionFit?: number;
  ovr?: number;
}

export type MatchEventType = "pass" | "shot" | "goal" | "save" | "tackle" | "interception";

export type MatchEvent =
  | { type: MatchEventType; teamIndex: TeamIndex; playerId: string; at: Vec2 }
  | RuleEvent;

export interface MatchSimState {
  /** Identitas stabil satu laga untuk memori simulasi antar tick. */
  memoryKey: object;
  ball: BallState;
  players: PlayerSimState[];
  homeScore: number;
  awayScore: number;
  userTeamIndex: TeamIndex;
  randomSeed: number;
  elapsedSeconds: number;
  /** Jeda sebelum pembawa bola boleh mengambil keputusan atau direbut. */
  holdSeconds: number;
  /** Jeda agar penendang tidak langsung mengambil bolanya sendiri. */
  kickerId: string | null;
  kickerLockSeconds: number;
  chance?: { source: string; teamIndex: TeamIndex; until: number } | null;
  activeShot?: {
    shooterId: string;
    teamIndex: TeamIndex;
    outcome: string;
    target: Vec2;
    stopDepth: number;
    xg?: number;
    type?: string;
    isOwnGoal?: boolean;
  } | null;
  /** Penerima operan yang dituju; ia berlari menjemput bola. */
  passTargetId: string | null;
  /** Hanya berisi kejadian pada tick terakhir, untuk efek visual. */
  events: MatchEvent[];
  lastTouchTeam: TeamIndex;
  rules: RulesState;
}

export interface TeamTactics {
  /** Pergeseran garis tim dalam meter (positif = lebih tinggi). */
  lineShift: number;
  pressers: number;
  widthScale: number;
  holdSeconds: number;
  shootingRange: number;
  passError: number;
}
