import { useSyncExternalStore } from "react";
import { sanitizeTeamInstructions } from "./resolveInstructions";
import { DEFAULT_TEAM_INSTRUCTIONS, type TeamInstructions } from "./types";

// Sumber tunggal instruksi tim user, agar tetap hidup saat menu taktik ditutup.
let current: TeamInstructions = { ...DEFAULT_TEAM_INSTRUCTIONS };
const listeners = new Set<() => void>();

export const getTeamInstructions = (): TeamInstructions => current;

export function updateTeamInstructions(patch: Partial<Record<keyof TeamInstructions, string | boolean>>): void {
  current = sanitizeTeamInstructions({ ...current, ...patch });
  listeners.forEach((notify) => notify());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useTeamInstructions = (): TeamInstructions =>
  useSyncExternalStore(subscribe, getTeamInstructions, getTeamInstructions);
