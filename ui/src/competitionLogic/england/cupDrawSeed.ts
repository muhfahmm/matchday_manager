import type { CupCompetitionId } from "./rulesLogic";

function hashString(value: string): number {
  let hash = 2166136261;
  for (const character of value) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  }
  return hash >>> 0;
}

export function getCupDrawSeed(
  competitionId: CupCompetitionId,
  seasonYear: number,
  seasonSeed: number,
  roundNumber: number
): number {
  return hashString(
    `${seasonYear}-${seasonSeed}-${competitionId}-${roundNumber}`
  );
}

export function seededShuffle<T>(items: T[], seed: number): T[] {
  const shuffled = [...items];
  let currentSeed = seed || 1;
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    currentSeed =
      (Math.imul(currentSeed, 1664525) + 1013904223) >>> 0;
    const swapIndex = currentSeed % (index + 1);
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }
  return shuffled;
}
