import type { PlayerStaminaState, StaminaWorldState } from "./types.ts";

export const PLAYER_STAMINA_UPDATED_EVENT = "matchday-player-stamina-updated";

export interface StaminaStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function storageKey(saveId: string): string {
  if (!saveId.trim()) throw new Error("A stamina save ID is required.");
  return `matchday_player_stamina_v1:${saveId}`;
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isPlayerStaminaState(value: unknown): value is PlayerStaminaState {
  if (!value || typeof value !== "object") return false;
  const state = value as Record<string, unknown>;
  return (
    Number.isFinite(state.currentStamina) &&
    Number.isFinite(state.matchFitness) &&
    Number.isFinite(state.fatigueDebt) &&
    (state.lastMatchDate === null || typeof state.lastMatchDate === "string") &&
    typeof state.updatedAt === "string"
  );
}

export function createEmptyStaminaWorldState(
  saveId: string,
  asOfDate: string
): StaminaWorldState {
  if (!saveId.trim()) throw new Error("A stamina save ID is required.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOfDate)) {
    throw new Error("A valid stamina date is required.");
  }
  return { saveId, asOfDate, players: {}, processedTickKeys: [] };
}

export function loadStaminaWorldState(
  storage: StaminaStorage,
  saveId: string,
  fallbackDate: string
): StaminaWorldState {
  const raw = storage.getItem(storageKey(saveId));
  if (raw === null) return createEmptyStaminaWorldState(saveId, fallbackDate);
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Saved stamina state is not valid JSON.");
  }
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Saved stamina state has an invalid shape.");
  }
  const state = parsed as Record<string, unknown>;
  const rawPlayers = state.players;
  if (
    typeof state.saveId !== "string" ||
    state.saveId !== saveId ||
    typeof state.asOfDate !== "string" ||
    !isValidDate(state.asOfDate) ||
    !rawPlayers ||
    typeof rawPlayers !== "object" ||
    Array.isArray(rawPlayers) ||
    !Object.values(rawPlayers).every(isPlayerStaminaState) ||
    !Array.isArray(state.processedTickKeys) ||
    !state.processedTickKeys.every((key) => typeof key === "string")
  ) {
    throw new Error("Saved stamina state has an invalid shape.");
  }
  const players = Object.fromEntries(
    Object.entries(rawPlayers).map(([playerId, player]) => {
      const safe = player as PlayerStaminaState;
      return [
        playerId,
        {
          ...safe,
          currentStamina: Math.max(0, Math.min(100, safe.currentStamina)),
          matchFitness: Math.max(0, Math.min(100, safe.matchFitness)),
          fatigueDebt: Math.max(0, Math.min(100, safe.fatigueDebt)),
        },
      ];
    })
  );
  const processedTickKeys = state.processedTickKeys.filter(
    (key): key is string => typeof key === "string"
  );
  return {
    saveId: state.saveId,
    asOfDate: state.asOfDate,
    players,
    processedTickKeys,
  };
}

export function saveStaminaWorldState(
  storage: StaminaStorage,
  saveId: string,
  worldState: StaminaWorldState
): void {
  if (worldState.saveId !== saveId) {
    throw new Error("Stamina state cannot be saved under a different save ID.");
  }
  storage.setItem(storageKey(saveId), JSON.stringify(worldState));
  if (typeof window !== "undefined" && storage === window.localStorage) {
    window.dispatchEvent(new Event(PLAYER_STAMINA_UPDATED_EVENT));
  }
}

export function mergeStaminaWorldStates(
  current: StaminaWorldState,
  incoming: StaminaWorldState
): StaminaWorldState {
  if (current.saveId !== incoming.saveId) {
    throw new Error("Stamina states from different saves cannot be merged.");
  }
  const players = { ...current.players };
  for (const [playerId, player] of Object.entries(incoming.players)) {
    const saved = players[playerId];
    if (!saved || player.updatedAt >= saved.updatedAt) {
      players[playerId] = player;
    }
  }
  return {
    ...current,
    asOfDate: incoming.asOfDate > current.asOfDate
      ? incoming.asOfDate
      : current.asOfDate,
    players,
    processedTickKeys: [
      ...new Set([...current.processedTickKeys, ...incoming.processedTickKeys]),
    ],
  };
}
