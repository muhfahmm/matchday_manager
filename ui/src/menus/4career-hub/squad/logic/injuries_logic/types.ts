export type InjurySeverity =
  | "knock"
  | "minor"
  | "moderate"
  | "severe"
  | "long_term";

export type InjuryCause = "match" | "training" | "congestion" | "fatigue";

export interface InjuryCatalogEntry {
  id: string;
  severity: InjurySeverity;
  minimumDays: number;
  maximumDays: number;
  attributePenalty: number;
  staminaPenalty: number;
  riskWeight: number;
  baseRisk: number;
  probabilityCap: number;
}

export interface InjuryRollContext {
  minutesPlayed: number;
  trainingLoad: number;
  currentStamina: number;
  matchFitness: number;
  fatigueDebt: number;
  recentMinutes: number;
  age: number;
  daysSinceLastMatch: number;
  daysSinceInjury: number;
}

export interface InjuryRecord {
  injuryId: string;
  saveId: string;
  playerId: string;
  playerName: string;
  teamId: string;
  matchId: string | null;
  tickKey: string;
  severity: InjurySeverity;
  injuryType: string;
  startsAt: string;
  endsAt: string;
  daysRemaining: number;
  isActive: boolean;
  source: InjuryCause;
  attributePenalty: number;
  staminaPenalty: number;
  createdAt: string;
}

export interface PlayerInjuryState {
  playerId: string;
  teamId: string;
  activeInjury: InjuryRecord | null;
  history: InjuryRecord[];
}

export interface InjuryRecoveryEvent {
  playerId: string;
  injuryId: string;
  recoveredAt: string;
  message: string;
}

export interface InjuryWorldState {
  saveId: string;
  asOfDate: string;
  injuries: InjuryRecord[];
  processedTickKeys: string[];
  recoveryLog: InjuryRecoveryEvent[];
  archivedSeasonYears: number[];
}

export interface InjuryParticipant {
  playerId?: string | null;
  playerName?: string | null;
  minutesPlayed?: number | null;
  recentMinutes?: number | null;
  stamina?: number | null;
  currentStamina?: number | null;
  matchFitness?: number | null;
  fatigueDebt?: number | null;
  trainingLoad?: number | null;
  age?: number | null;
  daysSinceLastMatch?: number | null;
  daysSinceInjury?: number | null;
}

export interface InjuryTeamInput {
  teamId?: string | null;
  players?: readonly InjuryParticipant[] | null;
}

export interface InjuryTickResult {
  worldState: InjuryWorldState;
  newInjuries: InjuryRecord[];
  mergedInjuries: InjuryRecord[];
  recoveredInjuries: InjuryRecoveryEvent[];
  skippedTeamIds: string[];
}
