export interface MatchScoreSimulation {
  homeScore: number;
  awayScore: number;
  penalties?: { home: number; away: number };
}

export function simulateMatchScore(
  seed: string,
  myXg: number,
  opponentXg: number,
  isHome: boolean,
  requiresWinner: boolean
): MatchScoreSimulation {
  const random = createRng(hashString(seed));
  const myGoals = sampleGoals(myXg, random);
  const opponentGoals = sampleGoals(opponentXg, random);
  const homeScore = isHome ? myGoals : opponentGoals;
  const awayScore = isHome ? opponentGoals : myGoals;
  const penalties =
    requiresWinner && homeScore === awayScore
      ? simulatePenalties(random, isHome)
      : undefined;

  return { homeScore, awayScore, penalties };
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  }
  return hash >>> 0;
}

function createRng(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function sampleGoals(lambda: number, random: () => number): number {
  const threshold = Math.exp(-lambda);
  let count = 0;
  let probability = 1;
  do {
    count += 1;
    probability *= random();
  } while (probability > threshold && count < 7);
  return count - 1;
}

function simulatePenalties(
  random: () => number,
  isHome: boolean
): { home: number; away: number } {
  let myPenalties = 0;
  let opponentPenalties = 0;
  for (let index = 0; index < 5; index += 1) {
    if (random() < 0.76) myPenalties += 1;
    if (random() < 0.76) opponentPenalties += 1;
  }
  while (myPenalties === opponentPenalties) {
    if (random() < 0.74) myPenalties += 1;
    if (random() < 0.74) opponentPenalties += 1;
  }
  return isHome
    ? { home: myPenalties, away: opponentPenalties }
    : { home: opponentPenalties, away: myPenalties };
}
