export type PenaltyFixtureComp =
  | "league"
  | "cup"
  | "continental"
  | "playoff";

export function requiresPenaltyShootoutForFixture(fixture: {
  comp: PenaltyFixtureComp;
  cupLeg?: 1 | 2;
  europeanKnockoutRound?: string;
}): boolean {
  if (fixture.comp === "league") return false;
  if (fixture.comp === "continental") {
    return fixture.europeanKnockoutRound === "final";
  }
  if (fixture.comp === "cup") {
    return fixture.cupLeg === undefined;
  }
  return fixture.comp === "playoff";
}

export function getCupPenaltyShootoutScore(options: {
  fixtureId: string;
  cupId: string;
  seasonYear: number;
  roundLegCount: 1 | 2;
  leg?: 1 | 2;
  homeScore: number;
  awayScore: number;
  homeClub?: string;
  awayClub?: string;
  firstLeg?: {
    homeClub: string;
    awayClub: string;
    homeScore: number;
    awayScore: number;
  };
}): { home: number; away: number } | undefined {
  const {
    fixtureId,
    cupId,
    seasonYear,
    roundLegCount,
    leg,
    homeScore,
    awayScore,
    homeClub,
    awayClub,
    firstLeg,
  } = options;

  if (roundLegCount === 1) {
    if (homeScore !== awayScore) return undefined;
  } else {
    if (leg !== 2 || !firstLeg || !homeClub || !awayClub) {
      return undefined;
    }

    const normalize = (club: string) =>
      club.toLowerCase().replace(/[^a-z0-9]/g, "");
    const firstLegTotals = new Map<string, number>([
      [normalize(firstLeg.homeClub), firstLeg.homeScore],
      [normalize(firstLeg.awayClub), firstLeg.awayScore],
    ]);
    const homeTotal =
      firstLegTotals.get(normalize(homeClub)) ?? Number.NaN;
    const awayTotal =
      firstLegTotals.get(normalize(awayClub)) ?? Number.NaN;
    if (
      Number.isNaN(homeTotal) ||
      Number.isNaN(awayTotal) ||
      homeTotal + homeScore !== awayTotal + awayScore
    ) {
      return undefined;
    }
  }

  const seed = Array.from(`${cupId}-${seasonYear}-${fixtureId}`).reduce(
    (value, char) =>
      Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0,
    2166136261
  );
  const home = 3 + (seed % 3);
  let away = 3 + ((seed >>> 5) % 3);
  if (home === away) away = (away % 5) + 1;
  return { home, away };
}

export function formatScoreWithPenalties(
  score: string,
  penalties?: { home: number; away: number }
): string {
  return penalties ? `${score} (${penalties.home}-${penalties.away}p)` : score;
}
