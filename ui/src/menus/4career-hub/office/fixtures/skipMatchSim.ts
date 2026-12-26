import type { FixtureItem } from "./fixturesData";

const RATING_WEIGHT = 0.045;

export interface SkipMatchOptions {
  saveSeed?: string | number;
  myRating?: number;
  oppRating?: number;
  oppRestDays?: number;
  requiresWinner?: boolean;
}

export interface SkipMatchResult {
  homeScore: number;
  awayScore: number;
  penalties?: { home: number; away: number };
  winner?: "home" | "away";
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: number): () => number {
  let s = seed || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function sampleGoals(lambda: number, rand: () => number): number {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rand();
  } while (p > L && k < 7);
  return k - 1;
}

function restModifier(restDays: number): number {
  if (restDays >= 5) return 0.12;
  if (restDays <= 2) return -0.15;
  return 0;
}

function simulatePenalties(rand: () => number): { myPen: number; oppPen: number } {
  let myPen = 0;
  let oppPen = 0;
  for (let i = 0; i < 5; i++) {
    if (rand() < 0.76) myPen++;
    if (rand() < 0.76) oppPen++;
  }
  while (myPen === oppPen) {
    const myHit = rand() < 0.74;
    const oppHit = rand() < 0.74;
    if (myHit) myPen++;
    if (oppHit) oppPen++;
  }
  return { myPen, oppPen };
}

/**
 * Simulates a skipped match with symmetric home advantage, rest modifiers,
 * team OVR rating difference, and optional knockout penalty shootout.
 */
export function simulateSkippedMatch(
  fixture: FixtureItem,
  options: SkipMatchOptions = {}
): SkipMatchResult {
  const {
    saveSeed = Math.floor(Math.random() * 0xffffffff),
    myRating = 75,
    oppRating = 75,
    oppRestDays = 4,
    requiresWinner = false,
  } = options;

  const rand = createRng(hashString(`${saveSeed}-${fixture.id}-${fixture.date}`));
  const ratingDiff = myRating - oppRating;

  const myHomeMod = fixture.isHome ? 0.22 : -0.12;
  const oppHomeMod = fixture.isHome ? -0.12 : 0.22;

  const myXg = Math.max(
    0.35,
    1.25 + ratingDiff * RATING_WEIGHT + myHomeMod + restModifier(fixture.restDays)
  );
  const oppXg = Math.max(
    0.35,
    1.25 - ratingDiff * RATING_WEIGHT + oppHomeMod + restModifier(oppRestDays)
  );

  const myGoals = sampleGoals(myXg, rand);
  const oppGoals = sampleGoals(oppXg, rand);

  let homeScore = fixture.isHome ? myGoals : oppGoals;
  let awayScore = fixture.isHome ? oppGoals : myGoals;

  if (requiresWinner && homeScore === awayScore) {
    const { myPen, oppPen } = simulatePenalties(rand);
    const penalties = fixture.isHome
      ? { home: myPen, away: oppPen }
      : { home: oppPen, away: myPen };
    const winner: "home" | "away" =
      penalties.home > penalties.away ? "home" : "away";
    return { homeScore, awayScore, penalties, winner };
  }

  const winner: "home" | "away" | undefined =
    homeScore > awayScore ? "home" : awayScore > homeScore ? "away" : undefined;

  return { homeScore, awayScore, winner };
}
