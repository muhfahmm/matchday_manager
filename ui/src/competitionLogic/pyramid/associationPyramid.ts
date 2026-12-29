import associationPyramidRules from "../../../../databases/association_pyramid_rules.json";

/**
 * Promosi/degradasi untuk asosiasi di luar Inggris.
 * Inggris tetap memakai england/promotionRelegationLogic.ts.
 *
 * Angka di bawah adalah aturan permainan yang disederhanakan dari format tiap
 * liga; cocokkan dengan regulasi federasi bila ingin persis.
 * Jumlah klub tidak dikunci: yang naik selalu sama dengan yang turun.
 * Tier terbawah yang ada di data tidak pernah degradasi.
 */
export interface BoundaryRule {
  /** Jumlah klub yang naik (dan turun) otomatis. */
  direct: number;
  /** Play-off di divisi bawah; pemenangnya langsung promosi. */
  promotionPlayoff?: [number, number];
  /**
   * Play-off di divisi bawah; pemenangnya lalu melawan klub divisi atas
   * yang berada tepat di atas zona degradasi otomatis.
   */
  barragePlayoff?: [number, number];
}

interface RawBoundaryRule {
  direct: number;
  promotionPlayoff?: number[];
  barragePlayoff?: number[];
}

const rawAssociationPyramids: Record<string, RawBoundaryRule[]> =
  associationPyramidRules;

function getPlayoffRange(
  country: string,
  field: "promotionPlayoff" | "barragePlayoff",
  range: number[]
): [number, number] {
  if (
    range.length !== 2 ||
    !range.every((position) => Number.isInteger(position) && position > 0)
  ) {
    throw new Error(`${country} has an invalid ${field} range.`);
  }
  return [range[0], range[1]];
}

/** Indeks 0 = batas tier 1/2, indeks 1 = batas tier 2/3. */
export const ASSOCIATION_PYRAMIDS: Record<string, BoundaryRule[]> =
  Object.fromEntries(
    Object.entries(rawAssociationPyramids).map(([country, rules]) => [
      country,
      rules.map((rule) => ({
        direct: rule.direct,
        ...(rule.promotionPlayoff
          ? {
              promotionPlayoff: getPlayoffRange(
                country,
                "promotionPlayoff",
                rule.promotionPlayoff
              ),
            }
          : {}),
        ...(rule.barragePlayoff
          ? {
              barragePlayoff: getPlayoffRange(
                country,
                "barragePlayoff",
                rule.barragePlayoff
              ),
            }
          : {}),
      })),
    ])
  );

export const PYRAMID_COUNTRIES = Object.keys(ASSOCIATION_PYRAMIDS);

export interface PyramidStanding {
  teamId: string;
  club: string;
  position: number;
}

export interface PyramidDivision {
  tier: number;
  league: string;
  standings: PyramidStanding[];
}

export interface AssociationMovement {
  country: string;
  teamId: string;
  club: string;
  fromLeague: string;
  toLeague: string;
  fromTier: number;
  toTier: number;
  movement: "promotion" | "relegation";
  position: number;
  reason: "automatic" | "playoff";
}

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  }
  return hash >>> 0;
}

/** true bila klub pertama (tuan rumah / unggulan) menang. */
function firstWins(
  first: PyramidStanding,
  second: PyramidStanding,
  ratings: Map<string, number>,
  seed: string
): boolean {
  const difference =
    (ratings.get(first.teamId) ?? 50) - (ratings.get(second.teamId) ?? 50);
  return difference + 2 >= (hashSeed(seed) % 3001) / 100 - 15;
}

/** Sistem gugur: unggulan teratas melawan terbawah; ganjil = unggulan bye. */
function knockout(
  entrants: PyramidStanding[],
  ratings: Map<string, number>,
  seed: string
): PyramidStanding | undefined {
  let alive = [...entrants].sort((a, b) => a.position - b.position);
  for (let round = 1; alive.length > 1; round += 1) {
    const next = alive.length % 2 === 1 ? [alive.shift()!] : [];
    while (alive.length > 1) {
      const high = alive.shift()!;
      const low = alive.pop()!;
      next.push(
        firstWins(high, low, ratings, `${seed}-${round}-${high.teamId}`)
          ? high
          : low
      );
    }
    alive = next.sort((a, b) => a.position - b.position);
  }
  return alive[0];
}

export function calculateAssociationMovements(input: {
  country: string;
  divisions: PyramidDivision[];
  ratingsByTeamId: Map<string, number>;
  seed: string;
}): AssociationMovement[] {
  const { country, ratingsByTeamId: ratings, seed } = input;
  const rules = ASSOCIATION_PYRAMIDS[country];
  if (!rules) return [];
  const divisions = [...input.divisions].sort((a, b) => a.tier - b.tier);
  if (new Set(divisions.map((d) => d.tier)).size !== divisions.length) {
    throw new Error(`${country} has more than one league on the same tier.`);
  }

  const movements: AssociationMovement[] = [];
  for (let index = 0; index + 1 < divisions.length; index += 1) {
    const upper = divisions[index];
    const lower = divisions[index + 1];
    const rule = rules[index];
    if (!rule || upper.tier + 1 !== lower.tier) continue;

    const table = (division: PyramidDivision) =>
      [...division.standings].sort((a, b) => a.position - b.position);
    const upperTable = table(upper);
    const lowerTable = table(lower);
    const playoffLast =
      (rule.promotionPlayoff ?? rule.barragePlayoff)?.[1] ?? rule.direct;
    if (
      lowerTable.length < playoffLast ||
      upperTable.length <= rule.direct + 1
    ) {
      throw new Error(
        `${country}: ${upper.league}/${lower.league} has too few clubs for its movement rules.`
      );
    }

    const up: [PyramidStanding, AssociationMovement["reason"]][] = lowerTable
      .slice(0, rule.direct)
      .map((team) => [team, "automatic"]);
    const down: [PyramidStanding, AssociationMovement["reason"]][] = upperTable
      .slice(-rule.direct)
      .map((team) => [team, "automatic"]);

    const range = rule.promotionPlayoff ?? rule.barragePlayoff;
    if (range) {
      const tieSeed = `${seed}-${country}-${lower.tier}`;
      const winner = knockout(
        lowerTable.slice(range[0] - 1, range[1]),
        ratings,
        tieSeed
      )!;
      const defender = upperTable[upperTable.length - rule.direct - 1];
      if (rule.promotionPlayoff) {
        up.push([winner, "playoff"]);
        down.push([defender, "automatic"]);
      } else if (!firstWins(defender, winner, ratings, `${tieSeed}-barrage`)) {
        up.push([winner, "playoff"]);
        down.push([defender, "playoff"]);
      }
    }

    for (const [team, reason] of up) {
      movements.push({
        country,
        teamId: team.teamId,
        club: team.club,
        fromLeague: lower.league,
        toLeague: upper.league,
        fromTier: lower.tier,
        toTier: upper.tier,
        movement: "promotion",
        position: team.position,
        reason,
      });
    }
    for (const [team, reason] of down) {
      movements.push({
        country,
        teamId: team.teamId,
        club: team.club,
        fromLeague: upper.league,
        toLeague: lower.league,
        fromTier: upper.tier,
        toTier: lower.tier,
        movement: "relegation",
        position: team.position,
        reason,
      });
    }
  }
  if (new Set(movements.map((m) => m.teamId)).size !== movements.length) {
    throw new Error(`${country}: a club was both promoted and relegated.`);
  }
  return movements;
}