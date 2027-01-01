export interface PlayerStaminaState {
  currentStamina: number;
  matchFitness: number;
  fatigueDebt: number;
  lastMatchDate: string | null;
  updatedAt: string;
}

export interface MatchStaminaInput {
  playerId?: string | null;
  minutesPlayed?: number | null;
  age?: number | null;
  isInjured?: boolean;
  recentMinutes?: number | null;
  daysSinceLastMatch?: number | null;
}

export interface StaminaTeamInput {
  teamId?: string | null;
  players?: readonly MatchStaminaInput[] | null;
}

export interface StaminaWorldState {
  saveId: string;
  asOfDate: string;
  players: Record<string, PlayerStaminaState>;
  processedTickKeys: string[];
}

export interface StaminaTickResult {
  worldState: StaminaWorldState;
  updatedPlayerIds: string[];
  skippedTeamIds: string[];
}
