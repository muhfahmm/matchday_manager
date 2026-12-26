// /match_menu/logic/playstyleFamiliarity.ts
import { clamp } from "./simMath";

const DEFAULT_FAMILIARITY = 50;
const BASE_GAIN = 4.5;

const familiarityStore = new Map<string, number>();

export function getPlayerFamiliarity(playerId: string): number {
  return Math.round(familiarityStore.get(playerId) ?? DEFAULT_FAMILIARITY);
}

export function getAverageFamiliarity(playerIds: string[]): number {
  if (playerIds.length === 0) return 0;
  const total = playerIds.reduce((sum, id) => sum + getPlayerFamiliarity(id), 0);
  return Math.round(total / playerIds.length);
}

export interface MatchFamiliarityInput {
  playerId: string;
  minutesPlayed: number;
  matchRating: number;
  roleMatchMult?: number;
  tacticSwitched?: boolean;
}

/**
 * Memperbarui kecocokan gaya main pemain (50 -> 100) dengan kurva diminishing returns.
 * Pemain yang tidak bermain (minutesPlayed === 0) atau ganti taktik drastis mengalami decay ringan.
 */
export function updateMatchFamiliarity(input: MatchFamiliarityInput): number {
  const current = familiarityStore.get(input.playerId) ?? DEFAULT_FAMILIARITY;
  if (input.minutesPlayed <= 0) {
    const decayed = clamp(current - (input.tacticSwitched ? 1.5 : 0.5), 35, 100);
    familiarityStore.set(input.playerId, decayed);
    return Math.round(decayed);
  }

  const progressFactor = (100 - current) / 50;
  const minutesFactor = clamp(input.minutesPlayed / 90, 0.1, 1.0);
  const ratingFactor = clamp((input.matchRating - 5.5) / 2.0, 0.5, 1.35);
  const roleMult = input.roleMatchMult ?? 1.0;
  const switchPenalty = input.tacticSwitched ? 0.65 : 1.0;

  const delta = BASE_GAIN * progressFactor * minutesFactor * ratingFactor * roleMult * switchPenalty;
  const next = clamp(current + delta, 35, 100);
  familiarityStore.set(input.playerId, next);
  return Math.round(next);
}
