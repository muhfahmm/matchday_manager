import type { InjuryRecord, InjuryWorldState } from "./types.ts";

export const PLAYER_INJURIES_UPDATED_EVENT = "matchday-player-injuries-updated";

export interface InjuryStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function storageKey(saveId: string): string {
  if (!saveId.trim()) throw new Error("An injury save ID is required.");
  return `matchday_player_injuries_v1:${saveId}`;
}

export function isInjuryRecord(value: unknown): value is InjuryRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.injuryId === "string" &&
    typeof record.saveId === "string" &&
    typeof record.playerId === "string" &&
    typeof record.playerName === "string" &&
    typeof record.teamId === "string" &&
    (record.matchId === null || typeof record.matchId === "string") &&
    typeof record.tickKey === "string" &&
    typeof record.injuryType === "string" &&
    typeof record.startsAt === "string" &&
    typeof record.endsAt === "string" &&
    Number.isInteger(record.daysRemaining) &&
    typeof record.isActive === "boolean" &&
    Number.isFinite(record.attributePenalty) &&
    Number.isFinite(record.staminaPenalty) &&
    typeof record.createdAt === "string" &&
    ["knock", "minor", "moderate", "severe", "long_term"].includes(
      String(record.severity)
    ) &&
    ["match", "training", "congestion", "fatigue"].includes(
      String(record.source)
    )
  );
}

export function createEmptyInjuryWorldState(
  saveId: string,
  asOfDate: string
): InjuryWorldState {
  if (!saveId.trim()) throw new Error("An injury save ID is required.");
  return {
    saveId,
    asOfDate,
    injuries: [],
    processedTickKeys: [],
    recoveryLog: [],
    archivedSeasonYears: [],
  };
}

export function loadInjuryWorldState(
  storage: InjuryStorage,
  saveId: string,
  fallbackDate: string
): InjuryWorldState {
  const raw = storage.getItem(storageKey(saveId));
  if (raw === null) return createEmptyInjuryWorldState(saveId, fallbackDate);
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Saved injury state is not valid JSON.");
  }
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Saved injury state has an invalid shape.");
  }
  const state = parsed as Record<string, unknown>;
  if (
    state.saveId !== saveId ||
    typeof state.asOfDate !== "string" ||
    !Array.isArray(state.injuries) ||
    !state.injuries.every(isInjuryRecord) ||
    !Array.isArray(state.processedTickKeys) ||
    !state.processedTickKeys.every((key) => typeof key === "string") ||
    !Array.isArray(state.recoveryLog) ||
    !Array.isArray(state.archivedSeasonYears)
  ) {
    throw new Error("Saved injury state has an invalid shape.");
  }
  return state as unknown as InjuryWorldState;
}

export function saveInjuryWorldState(
  storage: InjuryStorage,
  saveId: string,
  worldState: InjuryWorldState
): void {
  if (worldState.saveId !== saveId) {
    throw new Error("Injury state cannot be saved under a different save ID.");
  }
  storage.setItem(storageKey(saveId), JSON.stringify(worldState));
  if (typeof window !== "undefined" && storage === window.localStorage) {
    window.dispatchEvent(new Event(PLAYER_INJURIES_UPDATED_EVENT));
  }
}

export function mergeInjuryWorldStates(
  current: InjuryWorldState,
  incoming: InjuryWorldState
): InjuryWorldState {
  if (current.saveId !== incoming.saveId) {
    throw new Error("Injury states from different saves cannot be merged.");
  }
  const records = new Map(current.injuries.map((record) => [record.injuryId, record]));
  for (const record of incoming.injuries) {
    if (!records.has(record.injuryId)) records.set(record.injuryId, record);
  }
  return {
    ...current,
    injuries: [...records.values()],
    processedTickKeys: [
      ...new Set([...current.processedTickKeys, ...incoming.processedTickKeys]),
    ],
    recoveryLog: [
      ...new Map(
        [...current.recoveryLog, ...incoming.recoveryLog].map((event) => [
          event.injuryId,
          event,
        ])
      ).values(),
    ],
    archivedSeasonYears: [
      ...new Set([
        ...current.archivedSeasonYears,
        ...incoming.archivedSeasonYears,
      ]),
    ].sort((a, b) => a - b),
  };
}
