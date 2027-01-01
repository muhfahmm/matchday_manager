import type {
  PlayerStaminaState,
  StaminaTeamInput,
  StaminaTickResult,
  StaminaWorldState,
} from "./types.ts";

const DEFAULT_STAMINA = 95;
const MAX_PROCESSED_TICKS = 4096;

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function clamp(value: number, minimum = 0, maximum = 100): number {
  return Math.min(maximum, Math.max(minimum, Number.isFinite(value) ? value : minimum));
}

function normalizePlayerState(
  state: Partial<PlayerStaminaState> | undefined,
  updatedAt: string
): PlayerStaminaState {
  return {
    currentStamina: clamp(state?.currentStamina ?? DEFAULT_STAMINA),
    matchFitness: clamp(state?.matchFitness ?? state?.currentStamina ?? DEFAULT_STAMINA),
    fatigueDebt: clamp(state?.fatigueDebt ?? 0),
    lastMatchDate:
      typeof state?.lastMatchDate === "string" ? state.lastMatchDate : null,
    updatedAt:
      typeof state?.updatedAt === "string" ? state.updatedAt : updatedAt,
  };
}

function createEmptyStaminaWorldState(
  saveId: string,
  asOfDate: string
): StaminaWorldState {
  if (!saveId.trim()) throw new Error("A stamina save ID is required.");
  if (!isValidDate(asOfDate)) throw new Error("A valid stamina date is required.");
  return { saveId, asOfDate, players: {}, processedTickKeys: [] };
}

function normalizeWorldState(
  state: StaminaWorldState | null | undefined,
  fallbackDate: string
): StaminaWorldState {
  if (!state) return createEmptyStaminaWorldState("simulation", fallbackDate);
  if (
    typeof state.saveId !== "string" ||
    !state.saveId.trim() ||
    !isValidDate(state.asOfDate) ||
    !state.players ||
    typeof state.players !== "object" ||
    !Array.isArray(state.processedTickKeys)
  ) {
    throw new Error("Stamina world state has an invalid shape.");
  }
  const players: Record<string, PlayerStaminaState> = {};
  for (const [playerId, playerState] of Object.entries(state.players)) {
    if (!playerId) continue;
    players[playerId] = normalizePlayerState(playerState, state.asOfDate);
  }
  return { ...state, players };
}

function addTickKey(existing: readonly string[], tickKey: string): string[] {
  return [...existing.filter((key) => key !== tickKey), tickKey].slice(
    -MAX_PROCESSED_TICKS
  );
}

export function getPlayerStaminaState(
  playerId: string | null | undefined,
  worldState: StaminaWorldState | null | undefined,
  fallbackDate = "2026-07-01"
): PlayerStaminaState {
  if (!playerId) return normalizePlayerState(undefined, fallbackDate);
  return normalizePlayerState(worldState?.players[playerId], worldState?.asOfDate ?? fallbackDate);
}

export function getStaminaRiskBand(
  stamina: number
): "optimal" | "caution" | "high_risk" | "critical" {
  const value = clamp(stamina);
  if (value >= 75) return "optimal";
  if (value >= 50) return "caution";
  if (value >= 25) return "high_risk";
  return "critical";
}

export function applyPostMatchStaminaForAllTeams(
  teams: readonly (StaminaTeamInput | null | undefined)[] | null | undefined,
  worldState: StaminaWorldState | null | undefined,
  matchId: string,
  matchDate: string
): StaminaTickResult {
  const state = normalizeWorldState(worldState, matchDate);
  if (!matchId.trim() || !isValidDate(matchDate)) {
    throw new Error("Match stamina update requires a match ID and valid date.");
  }
  const tickKey = `match:${matchId}`;
  if (state.processedTickKeys.includes(tickKey)) {
    return { worldState: state, updatedPlayerIds: [], skippedTeamIds: [] };
  }

  const players = { ...state.players };
  const updatedPlayerIds: string[] = [];
  const skippedTeamIds: string[] = [];
  const seenPlayerIds = new Set<string>();

  for (const team of teams ?? []) {
    const teamId = team?.teamId?.trim();
    const roster = Array.isArray(team?.players) ? team.players : [];
    if (!teamId || roster.length === 0) {
      if (teamId) skippedTeamIds.push(teamId);
      continue;
    }

    for (const participant of roster) {
      const playerId = participant?.playerId?.trim();
      if (!playerId || seenPlayerIds.has(playerId)) continue;
      seenPlayerIds.add(playerId);
      const previous = normalizePlayerState(players[playerId], state.asOfDate);
      const minutes = clamp(participant.minutesPlayed ?? 0, 0, 120);
      const age = clamp(participant.age ?? 25, 16, 45);
      const fatigueAdded = minutes > 0
        ? minutes * 0.24 + Math.max(0, age - 28) * (minutes / 90) * 0.5
        : 0;
      const matchCost = minutes * 0.32 + Math.max(0, age - 28) * (minutes / 90) * 0.6;
      const idleRecovery = participant.isInjured ? 1 : 3;
      const currentStamina = minutes > 0
        ? clamp(previous.currentStamina - matchCost)
        : clamp(previous.currentStamina + idleRecovery);
      const fatigueDebt = minutes > 0
        ? clamp(previous.fatigueDebt + fatigueAdded)
        : clamp(previous.fatigueDebt - (participant.isInjured ? 1 : 2));
      players[playerId] = {
        currentStamina,
        matchFitness: clamp(currentStamina - fatigueDebt * 0.2),
        fatigueDebt,
        lastMatchDate: minutes > 0 ? matchDate : previous.lastMatchDate,
        updatedAt: matchDate,
      };
      updatedPlayerIds.push(playerId);
    }
  }

  return {
    worldState: {
      ...state,
      asOfDate: matchDate > state.asOfDate ? matchDate : state.asOfDate,
      players,
      processedTickKeys: addTickKey(state.processedTickKeys, tickKey),
    },
    updatedPlayerIds,
    skippedTeamIds,
  };
}

export function recoverStaminaByDays(
  days: number,
  worldState: StaminaWorldState | null | undefined,
  injuredPlayerIds: ReadonlySet<string> = new Set()
): StaminaTickResult {
  const state = normalizeWorldState(worldState, "2026-07-01");
  if (!Number.isInteger(days) || days < 0 || days > 366) {
    throw new Error("Stamina recovery days must be an integer from 0 to 366.");
  }
  if (days === 0) {
    return { worldState: state, updatedPlayerIds: [], skippedTeamIds: [] };
  }
  const tickKey = `recovery:${state.asOfDate}:${days}`;
  if (state.processedTickKeys.includes(tickKey)) {
    return { worldState: state, updatedPlayerIds: [], skippedTeamIds: [] };
  }
  const nextDate = addDays(state.asOfDate, days);
  const players: Record<string, PlayerStaminaState> = {};
  for (const [playerId, player] of Object.entries(state.players)) {
    let currentStamina = player.currentStamina;
    let matchFitness = player.matchFitness;
    let fatigueDebt = player.fatigueDebt;
    for (let day = 0; day < days; day += 1) {
      const debtRate = fatigueDebt >= 40 ? 0.45 : fatigueDebt >= 20 ? 0.7 : 1;
      const injuryRate = injuredPlayerIds.has(playerId) ? 0.55 : 1;
      const recovery = 11 * debtRate * injuryRate;
      currentStamina = clamp(currentStamina + recovery);
      matchFitness = clamp(matchFitness + recovery * 0.85);
      fatigueDebt = clamp(fatigueDebt - 4);
    }
    players[playerId] = {
      ...player,
      currentStamina,
      matchFitness,
      fatigueDebt,
      updatedAt: nextDate,
    };
  }
  return {
    worldState: {
      ...state,
      asOfDate: nextDate,
      players,
      processedTickKeys: addTickKey(state.processedTickKeys, tickKey),
    },
    updatedPlayerIds: Object.keys(players),
    skippedTeamIds: [],
  };
}
