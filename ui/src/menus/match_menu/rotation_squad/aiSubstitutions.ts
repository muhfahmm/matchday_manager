import type { PlayerRow } from "../../4career-hub/home/HomeTab";
import type { TeamLineup } from "../matchLineup.ts";
import { isPlayerCompatibleWithSlot } from "../matchLineup.ts";

export const AI_SUBSTITUTION_MINUTE = 60;
export const AI_SUBSTITUTION_STAMINA_THRESHOLD = 55;
export const AI_SUBSTITUTION_RATING_THRESHOLD = 6;
export const AI_SUBSTITUTION_MIN = 3;
export const AI_SUBSTITUTION_MAX = 5;
const AI_MIN_SUBSTITUTION_MINUTE = 75;
const MAX_BENCH_SIZE = 9;

export interface QuickSubstitution {
  outPlayerId: string;
  inPlayerId: string;
  minute: number;
  position: string;
}

export interface QuickSubstitutionResult {
  lineup: TeamLineup;
  substitutions: QuickSubstitution[];
  qualityDelta: number;
}

function hashSeed(seed: string | number): number {
  const value = String(seed);
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619) >>> 0;
  }
  return hash || 1;
}

function seededRandom(seed: string | number): () => number {
  let value = hashSeed(seed);
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

export function simulateQuickSubstitutions(
  lineup: TeamLineup,
  seed: string | number,
  recentMinutes: ReadonlyMap<string, number> = new Map(),
  seasonMinutes: ReadonlyMap<string, number> = new Map()
): QuickSubstitutionResult {
  const random = seededRandom(seed);
  const starters = lineup.starters.map((entry) => ({ ...entry }));
  const substitutes = lineup.substitutes.slice(0, MAX_BENCH_SIZE);
  const available = new Set(substitutes.map((entry) => entry.player.id));
  const teamAverage =
    starters.reduce((total, entry) => total + entry.player.ovr, 0) /
    Math.max(1, starters.length);
  const candidates = starters
    .map((entry, slotIndex) => {
      const workload = recentMinutes.get(entry.player.id) ?? 0;
      const stamina = Math.max(
        35,
        Math.min(100, 100 - 30 - workload * 0.08 + random() * 12)
      );
      const rating =
        6.5 +
        (entry.player.ovr - teamAverage) * 0.025 +
        (random() * 1.6 - 0.8);
      return {
        entry,
        slotIndex,
        stamina,
        rating,
        score: stamina + Math.max(0, rating - 6) * 4,
      };
    });

  const substitutions: QuickSubstitution[] = [];
  let qualityDelta = 0;
  const substitutedSlots = new Set<number>();
  while (substitutions.length < AI_SUBSTITUTION_MAX) {
    const options = candidates
      .filter(
        ({ entry, slotIndex, stamina, rating }) =>
          !substitutedSlots.has(slotIndex) &&
          substitutes.some(
            ({ player }) =>
              available.has(player.id) &&
              isPlayerCompatibleWithSlot(player, entry.slot)
          ) &&
          (substitutions.length < AI_SUBSTITUTION_MIN ||
            stamina < AI_SUBSTITUTION_STAMINA_THRESHOLD ||
            rating < AI_SUBSTITUTION_RATING_THRESHOLD)
      )
      .map((candidate) => {
        const leastUsedReserveMinutes = Math.min(
          ...substitutes
            .filter(
              ({ player }) =>
                available.has(player.id) &&
                isPlayerCompatibleWithSlot(player, candidate.entry.slot)
            )
            .map(
              ({ player }) => seasonMinutes.get(player.id) ?? 0
            )
        );
        return { ...candidate, leastUsedReserveMinutes };
      })
      .sort(
        (first, second) =>
          first.leastUsedReserveMinutes - second.leastUsedReserveMinutes ||
          first.score - second.score
      );
    const candidate = options[0];
    if (!candidate) break;

    const replacement = substitutes
      .filter(
        ({ player }) =>
          available.has(player.id) &&
          isPlayerCompatibleWithSlot(player, candidate.entry.slot)
      )
      .sort((first, second) => {
        const firstSeasonMinutes = seasonMinutes.get(first.player.id) ?? 0;
        const secondSeasonMinutes = seasonMinutes.get(second.player.id) ?? 0;
        const firstMinutes = recentMinutes.get(first.player.id) ?? 0;
        const secondMinutes = recentMinutes.get(second.player.id) ?? 0;
        return (
          firstSeasonMinutes - secondSeasonMinutes ||
          firstMinutes - secondMinutes ||
          second.player.ovr - first.player.ovr
        );
      })[0];
    if (!replacement) {
      substitutedSlots.add(candidate.slotIndex);
      continue;
    }

    available.delete(replacement.player.id);
    substitutedSlots.add(candidate.slotIndex);
    starters[candidate.slotIndex] = {
      ...candidate.entry,
      player: replacement.player,
      shirt: replacement.shirt,
      isCaptain: candidate.entry.isCaptain,
    };
    substitutions.push({
      outPlayerId: candidate.entry.player.id,
      inPlayerId: replacement.player.id,
      minute:
        candidate.stamina >= AI_SUBSTITUTION_STAMINA_THRESHOLD &&
        candidate.rating >= AI_SUBSTITUTION_RATING_THRESHOLD
          ? AI_MIN_SUBSTITUTION_MINUTE
          : AI_SUBSTITUTION_MINUTE,
      position: candidate.entry.slot.slot,
    });
    qualityDelta += replacement.player.ovr - candidate.entry.player.ovr;
  }

  return {
    lineup: {
      ...lineup,
      starters,
      substitutes: lineup.substitutes.filter(({ player }) =>
        available.has(player.id)
      ),
    },
    substitutions,
    qualityDelta: qualityDelta / Math.max(1, starters.length),
  };
}
