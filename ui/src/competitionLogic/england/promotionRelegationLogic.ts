import {
  PROMOTION_RELEGATION_RULES,
  TIER_7_DIVISIONS,
  type EnglandLeagueId,
  type EnglandRegion,
  type LeagueDestination,
  type Tier7PoolId,
} from "./promotionRelegationRules";
import regionalAssignmentSeed from "../../../../databases/england_region_seed.json";

export interface FinalLeagueStanding {
  teamId: string;
  club: string;
  position: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
}

export interface ClubMovementMetadata {
  region?: EnglandRegion | null;
  regionOverride?: EnglandRegion | null;
  targetTier7Pool?: Tier7PoolId | null;
  basedCity?: string | null;
}

export interface PlayoffTie {
  league: EnglandLeagueId;
  stage: "eliminator" | "semi_final" | "final";
  homeTeamId: string;
  awayTeamId: string;
  winnerTeamId: string;
}

export interface SeasonMovement {
  teamId: string;
  club: string;
  fromLeague: EnglandLeagueId;
  toLeague: LeagueDestination | Tier7PoolId;
  movement: "promotion" | "relegation";
  position: number;
  reason: "automatic" | "playoff" | "regional_assignment";
}

export interface SeasonMovementResult {
  movements: SeasonMovement[];
  playoffTies: PlayoffTie[];
}

export interface DivisionTeamForSimulation {
  teamId: string;
  club: string;
  rating: number;
}

function normalizeCity(city: string): string {
  return city
    .toLowerCase()
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/[^a-z0-9 -]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function inferClubRegion(
  league: EnglandLeagueId,
  metadata: ClubMovementMetadata
): EnglandRegion | undefined {
  if (metadata.regionOverride) return metadata.regionOverride;
  if (metadata.region) return metadata.region;
  if (league === "national_league_north") return "NORTH";
  if (league === "national_league_south") return "SOUTH";
  const city = normalizeCity(metadata.basedCity ?? "");
  if (!city) return undefined;
  return (regionalAssignmentSeed.northCities as string[]).includes(city)
    ? "NORTH"
    : "SOUTH";
}

export function inferTier7Pool(
  league: EnglandLeagueId,
  metadata: ClubMovementMetadata
): Tier7PoolId | undefined {
  if (metadata.targetTier7Pool) return metadata.targetTier7Pool;
  if (league === "national_league_north") {
    return "northern_premier_league";
  }
  const city = normalizeCity(metadata.basedCity ?? "");
  const cityPools = regionalAssignmentSeed.tier7PoolByCity as Record<
    string,
    Tier7PoolId
  >;
  if (city && cityPools[city]) return cityPools[city];
  const region = inferClubRegion(league, metadata);
  if (region === "NORTH") return "northern_premier_league";
  if (region === "SOUTH") {
    return regionalAssignmentSeed.southDefaultTier7Pool as Tier7PoolId;
  }
  return undefined;
}

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createRandom(seed: string): () => number {
  let state = hashSeed(seed) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function sampleGoals(expectedGoals: number, random: () => number): number {
  const threshold = Math.exp(-expectedGoals);
  let product = 1;
  let goals = 0;
  do {
    goals += 1;
    product *= random();
  } while (product > threshold);
  return goals - 1;
}

export function simulateDivisionFinalTable(
  teams: DivisionTeamForSimulation[],
  seed: string
): FinalLeagueStanding[] {
  if (teams.length < 2) {
    throw new Error("A division needs at least two clubs to simulate a season.");
  }
  const teamIds = new Set<string>();
  for (const team of teams) {
    if (!team.teamId || teamIds.has(team.teamId)) {
      throw new Error(`Division contains a missing or duplicate team ID: ${team.teamId}.`);
    }
    if (!Number.isFinite(team.rating)) {
      throw new Error(`Club ${team.club} has an invalid rating.`);
    }
    teamIds.add(team.teamId);
  }
  const stats = new Map(
    teams.map((team) => [
      team.teamId,
      {
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0,
      },
    ])
  );

  const play = (
    home: DivisionTeamForSimulation,
    away: DivisionTeamForSimulation,
    fixtureSeed: string
  ) => {
    const random = createRandom(fixtureSeed);
    const ratingDifference = home.rating - away.rating;
    const homeGoals = sampleGoals(
      Math.max(0.35, 1.25 + ratingDifference * 0.035 + 0.2),
      random
    );
    const awayGoals = sampleGoals(
      Math.max(0.35, 1.25 - ratingDifference * 0.035 - 0.12),
      random
    );
    const homeStats = stats.get(home.teamId)!;
    const awayStats = stats.get(away.teamId)!;
    homeStats.played += 1;
    awayStats.played += 1;
    homeStats.goalsFor += homeGoals;
    homeStats.goalsAgainst += awayGoals;
    awayStats.goalsFor += awayGoals;
    awayStats.goalsAgainst += homeGoals;
    if (homeGoals > awayGoals) {
      homeStats.won += 1;
      awayStats.lost += 1;
      homeStats.points += 3;
    } else if (homeGoals < awayGoals) {
      awayStats.won += 1;
      homeStats.lost += 1;
      awayStats.points += 3;
    } else {
      homeStats.drawn += 1;
      awayStats.drawn += 1;
      homeStats.points += 1;
      awayStats.points += 1;
    }
  };

  for (let homeIndex = 0; homeIndex < teams.length; homeIndex += 1) {
    for (
      let awayIndex = homeIndex + 1;
      awayIndex < teams.length;
      awayIndex += 1
    ) {
      const home = teams[homeIndex];
      const away = teams[awayIndex];
      play(home, away, `${seed}-${home.teamId}-${away.teamId}-home`);
      play(away, home, `${seed}-${home.teamId}-${away.teamId}-away`);
    }
  }

  return teams
    .map((team) => ({
      teamId: team.teamId,
      club: team.club,
      position: 0,
      ...stats.get(team.teamId)!,
    }))
    .sort((a, b) => {
      const goalDifference = b.goalsFor - b.goalsAgainst -
        (a.goalsFor - a.goalsAgainst);
      return (
        b.points - a.points ||
        goalDifference ||
        b.goalsFor - a.goalsFor ||
        a.club.localeCompare(b.club)
      );
    })
    .map((row, index) => ({ ...row, position: index + 1 }));
}

function pickWinner(
  league: EnglandLeagueId,
  stage: PlayoffTie["stage"],
  home: FinalLeagueStanding,
  away: FinalLeagueStanding,
  ratings: Map<string, number>,
  seed: string
): PlayoffTie {
  const ratingDifference =
    (ratings.get(home.teamId) ?? 50) - (ratings.get(away.teamId) ?? 50);
  const randomThreshold = (hashSeed(seed) % 3001) / 100 - 15;
  const winnerTeamId =
    ratingDifference + (stage === "final" ? 0 : 2) >= randomThreshold
      ? home.teamId
      : away.teamId;
  return {
    league,
    stage,
    homeTeamId: home.teamId,
    awayTeamId: away.teamId,
    winnerTeamId,
  };
}

function resolvePlayoff(
  league: EnglandLeagueId,
  standings: FinalLeagueStanding[],
  ratings: Map<string, number>,
  seed: string,
  recordedTies: PlayoffTie[] = []
): { winner?: FinalLeagueStanding; ties: PlayoffTie[] } {
  const rules = PROMOTION_RELEGATION_RULES[league];
  if (rules.playoffPositions.length === 0) return { ties: [] };
  const entrants = rules.playoffPositions.map((position) => {
    const team = standings.find((standing) => standing.position === position);
    if (!team) {
      throw new Error(
        `Missing position ${position} for ${rules.name} playoff entrants.`
      );
    }
    return team;
  });
  const ties: PlayoffTie[] = [];
  const play = (
    home: FinalLeagueStanding,
    away: FinalLeagueStanding,
    stage: PlayoffTie["stage"],
    tieSeed: string
  ) => {
    const recorded = recordedTies.find(
      (tie) =>
        tie.league === league &&
        tie.stage === stage &&
        tie.homeTeamId === home.teamId &&
        tie.awayTeamId === away.teamId
    );
    const tie = recorded ?? pickWinner(league, stage, home, away, ratings, tieSeed);
    if (
      tie.winnerTeamId !== home.teamId &&
      tie.winnerTeamId !== away.teamId
    ) {
      throw new Error(
        `Recorded playoff winner ${tie.winnerTeamId} is not in the ${rules.name} tie.`
      );
    }
    ties.push(tie);
    return standings.find((standing) => standing.teamId === tie.winnerTeamId)!;
  };

  let finalHome: FinalLeagueStanding;
  let finalAway: FinalLeagueStanding;
  if (entrants.length === 4) {
    const [first, second, third, fourth] = entrants;
    const firstWinner = play(first, fourth, "semi_final", `${seed}-semi-1`);
    const secondWinner = play(second, third, "semi_final", `${seed}-semi-2`);
    finalHome = firstWinner;
    finalAway = secondWinner;
  } else if (entrants.length === 6) {
    const [second, third, fourth, fifth, sixth, seventh] = entrants;
    const firstEliminator = play(
      fourth,
      seventh,
      "eliminator",
      `${seed}-elim-1`
    );
    const secondEliminator = play(
      fifth,
      sixth,
      "eliminator",
      `${seed}-elim-2`
    );
    const firstSemi = play(
      second,
      secondEliminator,
      "semi_final",
      `${seed}-semi-1`
    );
    const secondSemi = play(
      third,
      firstEliminator,
      "semi_final",
      `${seed}-semi-2`
    );
    finalHome = firstSemi;
    finalAway = secondSemi;
  } else {
    throw new Error(
      `${rules.name} playoff requires four or six entrants; got ${entrants.length}.`
    );
  }

  const finalWinner = play(finalHome, finalAway, "final", `${seed}-final`);
  return {
    winner: standings.find(
      (standing) => standing.teamId === finalWinner.teamId
    ),
    ties,
  };
}

export function calculateSeasonMovements(
  finalTables: Partial<Record<EnglandLeagueId, FinalLeagueStanding[]>>,
  metadataByTeamId: Map<string, ClubMovementMetadata>,
  ratingsByTeamId: Map<string, number>,
  seed: string,
  recordedPlayoffTies: Partial<Record<EnglandLeagueId, PlayoffTie[]>> = {}
): SeasonMovementResult {
  const movements: SeasonMovement[] = [];
  const playoffTies: PlayoffTie[] = [];
  const regionalNationalLeagueAssignments = { NORTH: 0, SOUTH: 0 };
  const move = (
    league: EnglandLeagueId,
    team: FinalLeagueStanding,
    destination: LeagueDestination | Tier7PoolId,
    movement: SeasonMovement["movement"],
    reason: SeasonMovement["reason"]
  ) => {
    movements.push({
      teamId: team.teamId,
      club: team.club,
      fromLeague: league,
      toLeague: destination,
      movement,
      position: team.position,
      reason,
    });
  };

  for (const [league, rules] of Object.entries(
    PROMOTION_RELEGATION_RULES
  ) as [EnglandLeagueId, (typeof PROMOTION_RELEGATION_RULES)[EnglandLeagueId]][]) {
    const standings = finalTables[league];
    if (!standings) {
      throw new Error(`Missing final standings for ${rules.name}.`);
    }
    const playoff = resolvePlayoff(
      league,
      standings,
      ratingsByTeamId,
      `${seed}-${league}`,
      recordedPlayoffTies[league]
    );
    playoffTies.push(...playoff.ties);

    if (rules.promotionDestination) {
      for (const position of rules.automaticPromotionPositions) {
        const team = standings.find((row) => row.position === position);
        if (!team) {
          throw new Error(
            `Missing position ${position} in ${rules.name} final standings.`
          );
        }
        move(
          league,
          team,
          rules.promotionDestination,
          "promotion",
          "automatic"
        );
      }
      if (rules.playoffPromotionSpots > 0 && playoff.winner) {
        move(
          league,
          playoff.winner,
          rules.promotionDestination,
          "promotion",
          "playoff"
        );
      }
    }

    if (!rules.relegationDestination || rules.relegationCount === 0) continue;
    const relegated = standings
      .filter(
        (row) => row.position > rules.teamCount - rules.relegationCount
      )
      .sort((a, b) => a.position - b.position);
    if (relegated.length !== rules.relegationCount) {
      throw new Error(
        `${rules.name} has ${relegated.length} relegation candidates; expected ${rules.relegationCount}.`
      );
    }
    for (const team of relegated) {
      let destination: LeagueDestination | Tier7PoolId =
        rules.relegationDestination;
      let reason: SeasonMovement["reason"] = "automatic";
      if (rules.relegationDestination === "regional_national_league") {
        const preferredRegion = inferClubRegion(
          league,
          metadataByTeamId.get(team.teamId) ?? {}
        );
        if (!preferredRegion) {
          throw new Error(
            `Cannot assign ${team.club} to National League North/South without regional metadata.`
          );
        }
        const basedCity = normalizeCity(
          metadataByTeamId.get(team.teamId)?.basedCity ?? ""
        );
        let region =
          basedCity === "tamworth" || basedCity === "solihull"
            ? "SOUTH"
            : preferredRegion;
        if (regionalNationalLeagueAssignments[region] >= 2) {
          region = region === "NORTH" ? "SOUTH" : "NORTH";
        }
        if (regionalNationalLeagueAssignments[region] >= 2) {
          region = regionalNationalLeagueAssignments.NORTH < 2 ? "NORTH" : "SOUTH";
        }
        if (regionalNationalLeagueAssignments[region] >= 2) {
          throw new Error("Could not balance National League relegations 2-2.");
        }
        regionalNationalLeagueAssignments[region] += 1;
        destination =
          region === "NORTH" ? "national_league_north" : "national_league_south";
        reason = "regional_assignment";
      } else if (rules.relegationDestination === "regional_tier_7") {
        const pool = inferTier7Pool(
          league,
          metadataByTeamId.get(team.teamId) ?? {}
        );
        if (!pool || !TIER_7_DIVISIONS[pool]) {
          throw new Error(
            `Cannot assign ${team.club} to a Tier 7 regional league.`
          );
        }
        destination = pool;
        reason = "regional_assignment";
      }
      move(league, team, destination, "relegation", reason);
    }
  }

  for (const [league, rules] of Object.entries(
    PROMOTION_RELEGATION_RULES
  ) as [EnglandLeagueId, (typeof PROMOTION_RELEGATION_RULES)[EnglandLeagueId]][]) {
    const promotions = movements.filter(
      (movement) =>
        movement.fromLeague === league && movement.movement === "promotion"
    );
    const expectedCount =
      rules.automaticPromotionPositions.length + rules.playoffPromotionSpots;
    if (promotions.length !== expectedCount) {
      throw new Error(
        `${rules.name} produced ${promotions.length} promotions; expected ${expectedCount}.`
      );
    }

    for (const position of rules.automaticPromotionPositions) {
      if (!promotions.some((movement) => movement.position === position)) {
        throw new Error(
          `${rules.name} champion/promotion position ${position} was not promoted.`
        );
      }
    }
    if (
      rules.playoffPromotionSpots > 0 &&
      !promotions.some((movement) => movement.reason === "playoff")
    ) {
      throw new Error(`${rules.name} playoff winner was not promoted.`);
    }
  }

  return { movements, playoffTies };
}
