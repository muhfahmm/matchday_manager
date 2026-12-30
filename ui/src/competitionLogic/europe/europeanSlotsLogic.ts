export type EuropeanCompetition = "ucl" | "uel" | "uecl";
export type EuropeanCompetitionStage =
  | "league_phase"
  | "playoff"
  | "qualifying";
export type EuropeanQualificationRound = 1 | 2 | 3;
export type EuropeanQualificationPath = "champions" | "league";

export interface EuropeanLeagueRow {
  club: string;
  pos: number;
}

export interface EuropeanSlotAllocation {
  ucl: string[];
  uel: string[];
  uecl: string[];
  stageByClub: Record<string, EuropeanCompetitionStage>;
}

export interface EuropeanQualificationEntry {
  country: string;
  club: string;
  position: number;
  stage: EuropeanCompetitionStage;
  qualifyingRound?: EuropeanQualificationRound;
  qualificationEntryRound?: number;
  qualificationPath?: EuropeanQualificationPath;
  qualificationStatus?: "direct" | "qualified" | "eliminated";
  qualificationResults?: EuropeanQualificationMatchResult[];
  qualificationByes?: EuropeanQualificationBye[];
}

export interface EuropeanQualificationBye {
  round: number;
  id: string;
  fromMatchId?: string;
}

export interface EuropeanQualificationMatchResult {
  round: number;
  matchId?: string;
  path?: EuropeanQualificationPath;
  fromMatchId?: string;
  matchIndex?: number;
  opponent: string;
  score: string;
  result: "W" | "L";
  isHome?: boolean;
  firstLegScore?: string;
  secondLegScore?: string;
  penalties?: { home: number; away: number };
}

export interface EuropeanQualificationMatch {
  id: string;
  competition: EuropeanCompetition;
  round: number;
  path?: EuropeanQualificationPath;
  home: string;
  away: string;
  homeFromMatchId?: string;
  awayFromMatchId?: string;
  matchIndex: number;
  homeScore: number;
  awayScore: number;
  firstLegScore: string;
  secondLegScore: string;
  penalties?: { home: number; away: number };
  winner: string;
}

export interface EuropeanQualificationPlayoffMatch {
  id: string;
  home: string;
  away: string;
  isBye?: boolean;
  winner?: string;
  fallbackReason?: string;
}

export interface EuropeanQualificationPlayoffDraw {
  competition: EuropeanCompetition;
  seasonYear: number;
  matches: EuropeanQualificationPlayoffMatch[];
  fallbackReason?: string;
}

export type EuropeanQualificationEntries = Record<
  EuropeanCompetition,
  EuropeanQualificationEntry[]
>;

export interface EuropeanSlotTierSummary {
  tier: 1 | 2 | 3 | 4 | 5;
  countryCount: number;
  ucl: number;
  uel: number;
  uecl: number;
  total: number;
}

export interface EuropeanQualificationSimulation {
  entries: EuropeanQualificationEntries;
  matches: EuropeanQualificationMatch[];
}

export interface EuropeanQualificationFixture {
  competition: EuropeanCompetition;
  round: number;
  path: EuropeanQualificationPath;
  matchIndex: number;
  leg: 1 | 2;
  home: string;
  away: string;
  opponent: string;
  isHome: boolean;
  homeScore: number;
  awayScore: number;
  penalties?: { home: number; away: number };
}

export interface EuropeanSeasonSlotOverrides {
  uclSlots?: number;
  uclDirectSlots?: number;
  uclPlayoffSlots?: number;
  uelLeagueSlots?: number;
  uelDirectSlots?: number;
  ueclLeagueSlots?: number;
  ueclStage?: "playoff" | "qualifying";
  domesticCupTarget?: "uel" | "uecl";
  leagueCupTarget?: "uecl";
}

export interface EuropeanAssociationProfile {
  country: string;
  coefficientRank: number;
  tier: 1 | 2 | 3 | 4 | 5;
  uclSlots: number;
  uclDirectSlots: number;
  uclPlayoffSlots?: number;
  uelLeagueSlots: number;
  uelDirectSlots: number;
  ueclLeagueSlots: number;
  ueclStage: "playoff" | "qualifying";
  domesticCupTarget: "uel" | "uecl";
  leagueCupTarget?: "uecl";
}

const ASSOCIATION_PROFILES: Record<string, EuropeanAssociationProfile> = {
  England: {
    country: "England",
    coefficientRank: 1,
    tier: 1,
    uclSlots: 4,
    uclDirectSlots: 4,
    uelLeagueSlots: 2,
    uelDirectSlots: 2,
    ueclLeagueSlots: 2,
    ueclStage: "playoff",
    domesticCupTarget: "uel",
    leagueCupTarget: "uecl",
  },
  Spain: {
    country: "Spain",
    coefficientRank: 2,
    tier: 1,
    uclSlots: 4,
    uclDirectSlots: 4,
    uelLeagueSlots: 2,
    uelDirectSlots: 2,
    ueclLeagueSlots: 1,
    ueclStage: "playoff",
    domesticCupTarget: "uel",
  },
  Italy: {
    country: "Italy",
    coefficientRank: 3,
    tier: 1,
    uclSlots: 4,
    uclDirectSlots: 4,
    uelLeagueSlots: 2,
    uelDirectSlots: 2,
    ueclLeagueSlots: 1,
    ueclStage: "playoff",
    domesticCupTarget: "uel",
  },
  Germany: {
    country: "Germany",
    coefficientRank: 4,
    tier: 1,
    uclSlots: 4,
    uclDirectSlots: 4,
    uelLeagueSlots: 2,
    uelDirectSlots: 2,
    ueclLeagueSlots: 1,
    ueclStage: "playoff",
    domesticCupTarget: "uel",
  },
  France: {
    country: "France",
    coefficientRank: 5,
    tier: 1,
    uclSlots: 4,
    uclDirectSlots: 3,
    uelLeagueSlots: 2,
    uelDirectSlots: 2,
    ueclLeagueSlots: 1,
    ueclStage: "playoff",
    domesticCupTarget: "uel",
  },
  Netherlands: {
    country: "Netherlands",
    coefficientRank: 6,
    tier: 1,
    uclSlots: 3,
    uclDirectSlots: 2,
    uelLeagueSlots: 2,
    uelDirectSlots: 2,
    ueclLeagueSlots: 1,
    ueclStage: "playoff",
    domesticCupTarget: "uel",
  },
};

const UCL_QUALIFYING_ROUND_1_COUNTRIES = new Set([
  "Albania",
  "Andorra",
  "Armenia",
  "Bosnia and Herzegovina",
  "Cyprus",
  "Finland",
  "Georgia",
  "Gibraltar",
  "Kazakhstan",
  "Latvia",
  "Lithuania",
  "Slovenia",
]);
const UCL_QUALIFYING_ROUND_2_COUNTRIES = new Set([
  "Poland",
  "Croatia",
  "Serbia",
  "Hungary",
  "Sweden",
  "Romania",
  "Azerbaijan",
  "Slovakia",
  "Bulgaria",
  "Ukraine",
  "Turkey",
  "Czechia",
  "Austria",
  "Scotland",
  "Switzerland",
  "Norway",
  "Denmark",
  "Greece",
  "Israel",
]);

function addProfile(
  country: string,
  coefficientRank: number,
  tier: 2 | 3 | 4 | 5,
  uclSlots: number,
  uclDirectSlots: number,
  uelLeagueSlots: number,
  uelDirectSlots: number,
  ueclLeagueSlots: number,
  ueclStage: "playoff" | "qualifying",
  domesticCupTarget: "uel" | "uecl",
  uclPlayoffSlots?: number
): void {
  ASSOCIATION_PROFILES[country] = {
    country,
    coefficientRank,
    tier,
    uclSlots,
    uclDirectSlots,
    uclPlayoffSlots,
    uelLeagueSlots,
    uelDirectSlots,
    ueclLeagueSlots,
    ueclStage,
    domesticCupTarget,
  };
}

const TIER_2_COUNTRIES: Record<string, number> = {
  Turkey: 9,
  Czechia: 10,
  Austria: 12,
  Scotland: 11,
  Switzerland: 13,
  Norway: 14,
  Denmark: 15,
  Greece: 15,
  Israel: 15,
};
for (const [country, rank] of Object.entries(TIER_2_COUNTRIES)) {
  const uclDirectSlots = country === "Turkey" || country === "Czechia" ? 1 : 0;
  addProfile(
    country,
    rank,
    2,
    2,
    uclDirectSlots,
    2,
    1,
    1,
    "qualifying",
    "uel",
    uclDirectSlots === 0 ? 1 : undefined
  );
}

const TIER_3_COUNTRY_RANKS: Record<string, number> = {
  Poland: 16,
  Croatia: 17,
  Serbia: 18,
  Hungary: 19,
  Sweden: 20,
  Romania: 21,
  Azerbaijan: 22,
  Slovakia: 23,
  Slovenia: 24,
  Bulgaria: 25,
  Cyprus: 26,
  Finland: 27,
  Kazakhstan: 28,
  Ukraine: 29,
};
for (const [country, rank] of Object.entries(TIER_3_COUNTRY_RANKS)) {
  addProfile(country, rank, 3, 1, 0, 1, 0, 2, "qualifying", "uel");
}

const TIER_4_COUNTRY_RANKS: Record<string, number> = {
  Albania: 30,
  Andorra: 32,
  Armenia: 31,
  "Bosnia and Herzegovina": 34,
  Georgia: 37,
  Latvia: 35,
  Lithuania: 36,
  Gibraltar: 51,
};
for (const [country, rank] of Object.entries(TIER_4_COUNTRY_RANKS)) {
  addProfile(
    country,
    rank,
    4,
    1,
    0,
    country === "Albania" ? 1 : 0,
    0,
    country === "Gibraltar" ? 2 : country === "Albania" ? 2 : 3,
    "qualifying",
    country === "Albania" ? "uel" : "uecl"
  );
}

const TIER_5_COUNTRY_RANKS: Record<string, number> = {
  Belarus: 33,
  "Faroe Islands": 38,
  Iceland: 39,
  "Northern Ireland": 40,
  Luxembourg: 41,
  Kosovo: 42,
  Montenegro: 43,
  "North Macedonia": 44,
  Wales: 45,
  Estonia: 46,
  "Republic of Ireland": 47,
  Malta: 48,
  Moldova: 49,
  "San Marino": 50,
};
for (const [country, rank] of Object.entries(TIER_5_COUNTRY_RANKS)) {
  addProfile(
    country,
    rank,
    5,
    1,
    0,
    1,
    0,
    2,
    "qualifying",
    country === "Belarus" ? "uel" : "uecl"
  );
}

// These associations have individual cup-destination and entry-stage rules.
ASSOCIATION_PROFILES.Portugal = {
  country: "Portugal",
  coefficientRank: 7,
  tier: 1,
  uclSlots: 2,
  uclDirectSlots: 1,
  uelLeagueSlots: 2,
  uelDirectSlots: 2,
  ueclLeagueSlots: 1,
  ueclStage: "playoff",
  domesticCupTarget: "uel",
};
ASSOCIATION_PROFILES.Belgium = {
  country: "Belgium",
  coefficientRank: 8,
  tier: 1,
  uclSlots: 2,
  uclDirectSlots: 1,
  uelLeagueSlots: 2,
  uelDirectSlots: 2,
  ueclLeagueSlots: 1,
  ueclStage: "playoff",
  domesticCupTarget: "uel",
};
ASSOCIATION_PROFILES.Austria = {
  country: "Austria",
  coefficientRank: 12,
  tier: 2,
  uclSlots: 2,
  uclDirectSlots: 0,
  uclPlayoffSlots: 1,
  uelLeagueSlots: 2,
  uelDirectSlots: 1,
  ueclLeagueSlots: 1,
  ueclStage: "qualifying",
  domesticCupTarget: "uel",
};
ASSOCIATION_PROFILES.Denmark = {
  country: "Denmark",
  coefficientRank: 15,
  tier: 2,
  uclSlots: 2,
  uclDirectSlots: 0,
  uclPlayoffSlots: 1,
  uelLeagueSlots: 2,
  uelDirectSlots: 1,
  ueclLeagueSlots: 1,
  ueclStage: "qualifying",
  domesticCupTarget: "uel",
};

export function getEuropeanAssociationProfile(
  country?: string
): EuropeanAssociationProfile | undefined {
  if (!country) return undefined;
  return ASSOCIATION_PROFILES[country];
}

export function getEuropeanAssociationSlotSummary(): EuropeanSlotTierSummary[] {
  const summary = new Map<number, EuropeanSlotTierSummary>();
  for (const profile of Object.values(ASSOCIATION_PROFILES)) {
    const tier = profile.tier;
    const row = summary.get(tier) ?? {
      tier,
      countryCount: 0,
      ucl: 0,
      uel: 0,
      uecl: 0,
      total: 0,
    };
    row.countryCount += 1;
    row.ucl += profile.uclSlots;
    row.uel += profile.uelLeagueSlots;
    row.uecl += profile.ueclLeagueSlots;
    row.total +=
      profile.uclSlots + profile.uelLeagueSlots + profile.ueclLeagueSlots;
    summary.set(tier, row);
  }
  return [...summary.values()].sort((first, second) => first.tier - second.tier);
}

function qualificationHash(value: string): number {
  return Array.from(value).reduce(
    (hash, char) =>
      Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0,
    2166136261
  );
}

function compareQualificationSeed(
  first: EuropeanQualificationEntry,
  second: EuropeanQualificationEntry
): number {
  const firstRank =
    getEuropeanAssociationProfile(first.country)?.coefficientRank ??
    Number.MAX_SAFE_INTEGER;
  const secondRank =
    getEuropeanAssociationProfile(second.country)?.coefficientRank ??
    Number.MAX_SAFE_INTEGER;
  return (
    firstRank - secondRank ||
    first.position - second.position ||
    first.country.localeCompare(second.country, "en", { sensitivity: "base" }) ||
    first.club.localeCompare(second.club, "en", { sensitivity: "base" })
  );
}

function getQualificationPath(
  entry: EuropeanQualificationEntry
): EuropeanQualificationPath {
  return entry.qualificationPath ?? (entry.position === 1 ? "champions" : "league");
}

function getQualificationEntryRound(
  competition: EuropeanCompetition,
  entry: EuropeanQualificationEntry
): number {
  if (entry.stage === "playoff") return 4;
  return competition === "ucl" ? entry.qualifyingRound ?? 1 : 1;
}

function countQualificationSurvivors(
  entries: EuropeanQualificationEntry[],
  places: number,
  entryRounds: Map<string, number>
): number {
  let activeCount = 0;
  for (let round = 1; round <= 4; round += 1) {
    activeCount += entries.filter(
      (entry) =>
        entryRounds.get(normalizeEuropeanClubName(entry.club)) === round
    ).length;
    if (activeCount > places) {
      activeCount -= Math.min(
        Math.floor(activeCount / 2),
        activeCount - places
      );
    }
  }
  return activeCount;
}

function allocateQualificationPathPlaces(
  competition: EuropeanCompetition,
  entries: EuropeanQualificationEntry[],
  totalPlaces: number
): {
  places: Record<EuropeanQualificationPath, number>;
  entryRounds: Map<string, number>;
} {
  const paths = ["champions", "league"] as const;
  const pathEntries = {
    champions: entries.filter(
      (entry) => getQualificationPath(entry) === "champions"
    ),
    league: entries.filter((entry) => getQualificationPath(entry) === "league"),
  };
  const activePaths = paths.filter((path) => pathEntries[path].length > 0);
  const entryRounds = new Map(
    entries.map((entry) => [
      normalizeEuropeanClubName(entry.club),
      getQualificationEntryRound(competition, entry),
    ])
  );

  if (totalPlaces === 0 && entries.length === 0) {
    return { places: { champions: 0, league: 0 }, entryRounds };
  }

  if (activePaths.length === 1) {
    const path = activePaths[0];
    if (
      !path ||
      countQualificationSurvivors(pathEntries[path], totalPlaces, entryRounds) !==
        totalPlaces
    ) {
      throw new Error(
        `${competition.toUpperCase()} qualification entry rounds cannot fill ${totalPlaces} places.`
      );
    }
    return {
      places: { champions: path === "champions" ? totalPlaces : 0, league: path === "league" ? totalPlaces : 0 },
      entryRounds,
    };
  }

  const findAllocation = () => {
    const feasible: Array<{
      champions: number;
      league: number;
      distance: number;
    }> = [];
    const proportionalChampionsPlaces =
      (totalPlaces * pathEntries.champions.length) / entries.length;
    for (let champions = 1; champions < totalPlaces; champions += 1) {
      const league = totalPlaces - champions;
      if (
        countQualificationSurvivors(
          pathEntries.champions,
          champions,
          entryRounds
        ) === champions &&
        countQualificationSurvivors(pathEntries.league, league, entryRounds) ===
          league
      ) {
        feasible.push({
          champions,
          league,
          distance: Math.abs(champions - proportionalChampionsPlaces),
        });
      }
    }
    feasible.sort(
      (first, second) =>
        first.distance - second.distance || first.champions - second.champions
    );
    return feasible[0];
  };

  let allocation = findAllocation();
  if (!allocation && competition === "ucl") {
    const leaguePathLateEntrants = pathEntries.league
      .filter((entry) => entryRounds.get(normalizeEuropeanClubName(entry.club)) === 3)
      .sort((first, second) => compareQualificationSeed(second, first));
    for (const entry of leaguePathLateEntrants) {
      entryRounds.set(normalizeEuropeanClubName(entry.club), 2);
      allocation = findAllocation();
      if (allocation) break;
    }
  }
  if (!allocation) {
    throw new Error(
      `${competition.toUpperCase()} Champions and League paths cannot fill ${totalPlaces} places with the configured entries.`
    );
  }
  return {
    places: {
      champions: allocation.champions,
      league: allocation.league,
    },
    entryRounds,
  };
}

function pairCountryProtectedQualificationEntries(
  entries: EuropeanQualificationEntry[],
  matchCount: number,
  competition: EuropeanCompetition,
  round: number,
  path: EuropeanQualificationPath
): {
  pairs: Array<[EuropeanQualificationEntry, EuropeanQualificationEntry]>;
  byes: EuropeanQualificationEntry[];
} {
  const groupsByCountry = new Map<
    string,
    { country: string; entries: EuropeanQualificationEntry[] }
  >();
  for (const entry of entries) {
    const countryKey = entry.country.trim().toLocaleLowerCase("en");
    const group = groupsByCountry.get(countryKey) ?? {
      country: entry.country,
      entries: [],
    };
    group.entries.push(entry);
    groupsByCountry.set(countryKey, group);
  }
  for (const group of groupsByCountry.values()) {
    group.entries.sort(compareQualificationSeed);
  }

  const pairs: Array<[EuropeanQualificationEntry, EuropeanQualificationEntry]> =
    [];
  for (let index = 0; index < matchCount; index += 1) {
    const groups = Array.from(groupsByCountry.values())
      .filter((group) => group.entries.length > 0)
      .sort(
        (first, second) =>
          second.entries.length - first.entries.length ||
          first.country.localeCompare(second.country, "en", {
            sensitivity: "base",
          })
      );
    const firstGroup = groups[0];
    const secondGroup = groups.find(
      (group) => group.country !== firstGroup?.country
    );
    const home = firstGroup?.entries.shift();
    const away = secondGroup?.entries.shift();
    if (!home || !away) {
      throw new Error(
        `${competition.toUpperCase()} ${path} path round ${round} cannot be drawn without a same-association tie.`
      );
    }
    pairs.push([home, away]);
  }
  return {
    pairs,
    byes: Array.from(groupsByCountry.values())
      .flatMap((group) => group.entries)
      .sort(compareQualificationSeed),
  };
}

function simulateQualificationMatch(
  competition: EuropeanCompetition,
  seasonYear: number,
  round: number,
  path: EuropeanQualificationPath | undefined,
  home: EuropeanQualificationEntry,
  away: EuropeanQualificationEntry,
  matchIndex: number,
  homeFromMatchId?: string,
  awayFromMatchId?: string
): EuropeanQualificationMatch {
  const id =
    `${competition}-${seasonYear}-qualification-r${round}-${path ?? "mixed"}-` +
    `${normalizeEuropeanClubName(home.club)}-${normalizeEuropeanClubName(away.club)}`;
  const firstLegSeed = qualificationHash(`${id}-leg1`);
  const firstLegHomeScore = firstLegSeed % 4;
  const firstLegAwayScore = (firstLegSeed >>> 8) % 4;
  const secondLegSeed = qualificationHash(`${id}-leg2`);
  const secondLegHomeHostScore = secondLegSeed % 4;
  const secondLegAwayHostScore = (secondLegSeed >>> 8) % 4;
  const secondLegHomeScore = secondLegAwayHostScore;
  const secondLegAwayScore = secondLegHomeHostScore;
  const homeScore = firstLegHomeScore + secondLegHomeScore;
  const awayScore = firstLegAwayScore + secondLegAwayScore;
  let penalties: EuropeanQualificationMatch["penalties"];
  let winner: string;
  if (homeScore !== awayScore) {
    winner = homeScore > awayScore ? home.club : away.club;
  } else {
    const penaltySeed = qualificationHash(`${id}-penalties`);
    const penaltyHome = 3 + (penaltySeed % 3);
    let penaltyAway = 3 + ((penaltySeed >>> 5) % 3);
    if (penaltyHome === penaltyAway) penaltyAway = (penaltyAway % 5) + 1;
    penalties = { home: penaltyHome, away: penaltyAway };
    winner = penaltyHome > penaltyAway ? home.club : away.club;
  }
  return {
    id,
    competition,
    round,
    path,
    home: home.club,
    away: away.club,
    homeFromMatchId,
    awayFromMatchId,
    matchIndex,
    homeScore,
    awayScore,
    firstLegScore: `${firstLegHomeScore}-${firstLegAwayScore}`,
    secondLegScore: `${secondLegHomeScore}-${secondLegAwayScore}`,
    penalties,
    winner,
  };
}

function reverseQualificationLegScore(score: string): string {
  const parsed = /^(\d+)-(\d+)$/.exec(score);
  if (!parsed) throw new Error(`Invalid qualification leg score: ${score}`);
  return `${parsed[2]}-${parsed[1]}`;
}

function formatQualificationScore(
  match: EuropeanQualificationMatch,
  homePerspective: boolean
): string {
  const score = homePerspective
    ? `${match.homeScore}-${match.awayScore}`
    : `${match.awayScore}-${match.homeScore}`;
  if (!match.penalties) return score;
  const penalties = homePerspective
    ? `${match.penalties.home}-${match.penalties.away}`
    : `${match.penalties.away}-${match.penalties.home}`;
  return `${score} (${penalties}p)`;
}

export function simulateEuropeanQualificationEntries(
  entries: EuropeanQualificationEntries,
  seasonYear: number,
  leaguePhaseCapacity = 36
): EuropeanQualificationSimulation {
  const simulatedEntries: EuropeanQualificationEntries = {
    ucl: [],
    uel: [],
    uecl: [],
  };
  const allMatches: EuropeanQualificationMatch[] = [];

  for (const competition of ["ucl", "uel", "uecl"] as const) {
    const competitionEntries: EuropeanQualificationEntry[] =
      entries[competition].map((entry) => ({
        ...entry,
        qualificationPath: getQualificationPath(entry),
        qualificationStatus: undefined,
        qualificationResults: [],
        qualificationByes: [],
      }));
    const clubs = competitionEntries.map((entry) =>
      normalizeEuropeanClubName(entry.club)
    );
    if (new Set(clubs).size !== clubs.length) {
      throw new Error(
        `${competition.toUpperCase()} qualification contains duplicate clubs.`
      );
    }
    const directEntries = competitionEntries.filter(
      (entry) => entry.stage === "league_phase"
    );
    const directNames = new Set(
      directEntries.map((entry) => normalizeEuropeanClubName(entry.club))
    );
    const qualifiers = competitionEntries
      .filter((entry) => !directNames.has(normalizeEuropeanClubName(entry.club)))
      .sort(compareQualificationSeed);
    const qualifierPlaces = leaguePhaseCapacity - directEntries.length;
    if (
      qualifierPlaces < 0 ||
      qualifiers.length < qualifierPlaces ||
      competitionEntries.length < leaguePhaseCapacity
    ) {
      throw new Error(
        `${competition.toUpperCase()} qualification has ${competitionEntries.length} entrants (${directEntries.length} direct); it cannot fill ${leaguePhaseCapacity} League Phase places.`
      );
    }

    const entryByClub = new Map(
      competitionEntries.map((entry) => [
        normalizeEuropeanClubName(entry.club),
        entry,
      ])
    );
    directEntries.forEach((entry) => {
      entry.qualificationStatus = "direct";
    });
    qualifiers.forEach((entry) => {
      entry.qualificationStatus = "eliminated";
    });

    const { places: pathPlaces, entryRounds } =
      allocateQualificationPathPlaces(competition, qualifiers, qualifierPlaces);
    for (const entry of qualifiers) {
      entry.qualificationEntryRound = entryRounds.get(
        normalizeEuropeanClubName(entry.club)
      );
    }

    for (const path of ["champions", "league"] as const) {
      const pathEntries = qualifiers.filter(
        (entry) => getQualificationPath(entry) === path
      );
      const places = pathPlaces[path];
      if (places === 0) continue;
      let active: EuropeanQualificationEntry[] = [];
      let advancementNodeByClub = new Map<string, string>();

      for (let round = 1; round <= 4; round += 1) {
        const entrants = pathEntries.filter(
          (entry) =>
            entryRounds.get(normalizeEuropeanClubName(entry.club)) === round
        );
        active = [...active, ...entrants].sort(compareQualificationSeed);
        if (active.length <= places) continue;

        const matchCount = Math.min(
          Math.floor(active.length / 2),
          active.length - places
        );
        const { pairs, byes } = pairCountryProtectedQualificationEntries(
          active,
          matchCount,
          competition,
          round,
          path
        );
        const roundMatches: EuropeanQualificationMatch[] = [];
        const nextAdvancementNodeByClub = new Map<string, string>();
        for (const entry of byes) {
          const clubKey = normalizeEuropeanClubName(entry.club);
          const byeId =
            `${competition}-${seasonYear}-qualification-r${round}-${path}-bye-` +
            clubKey;
          entry.qualificationByes?.push({
            round,
            id: byeId,
            fromMatchId: advancementNodeByClub.get(clubKey),
          });
          entry.qualificationStatus = "qualified";
          nextAdvancementNodeByClub.set(clubKey, byeId);
        }

        for (const [matchIndex, [home, away]] of pairs.entries()) {
          const homeKey = normalizeEuropeanClubName(home.club);
          const awayKey = normalizeEuropeanClubName(away.club);
          const match = simulateQualificationMatch(
            competition,
            seasonYear,
            round,
            path,
            home,
            away,
            matchIndex,
            advancementNodeByClub.get(homeKey),
            advancementNodeByClub.get(awayKey)
          );
          roundMatches.push(match);
          const homeEntry = entryByClub.get(homeKey);
          const awayEntry = entryByClub.get(awayKey);
          if (!homeEntry || !awayEntry) {
            throw new Error(
              `Could not record a ${competition.toUpperCase()} qualification result.`
            );
          }
          homeEntry.qualificationResults?.push({
            round,
            matchId: match.id,
            path,
            fromMatchId: match.homeFromMatchId,
            opponent: away.club,
            score: formatQualificationScore(match, true),
            result: match.winner === home.club ? "W" : "L",
            isHome: true,
            matchIndex: match.matchIndex,
            firstLegScore: match.firstLegScore,
            secondLegScore: match.secondLegScore,
            penalties: match.penalties,
          });
          awayEntry.qualificationResults?.push({
            round,
            matchId: match.id,
            path,
            fromMatchId: match.awayFromMatchId,
            opponent: home.club,
            score: formatQualificationScore(match, false),
            result: match.winner === away.club ? "W" : "L",
            isHome: false,
            matchIndex: match.matchIndex,
            firstLegScore: reverseQualificationLegScore(match.firstLegScore),
            secondLegScore: reverseQualificationLegScore(match.secondLegScore),
            penalties: match.penalties
              ? {
                  home: match.penalties.away,
                  away: match.penalties.home,
                }
              : undefined,
          });
          homeEntry.qualificationStatus =
            match.winner === home.club ? "qualified" : "eliminated";
          awayEntry.qualificationStatus =
            match.winner === away.club ? "qualified" : "eliminated";
          const winnerKey = normalizeEuropeanClubName(match.winner);
          const winner = entryByClub.get(winnerKey);
          if (!winner) {
            throw new Error(
              `Could not resolve a ${competition.toUpperCase()} qualification winner.`
            );
          }
          winner.qualificationStatus = "qualified";
          nextAdvancementNodeByClub.set(winnerKey, match.id);
        }

        active = [
          ...byes,
          ...roundMatches.map((match) => {
            const winner = entryByClub.get(
              normalizeEuropeanClubName(match.winner)
            );
            if (!winner) {
              throw new Error(
                `Could not resolve a ${competition.toUpperCase()} qualification winner.`
              );
            }
            return winner;
          }),
        ].sort(compareQualificationSeed);
        advancementNodeByClub = nextAdvancementNodeByClub;
        allMatches.push(...roundMatches);
      }

      if (active.length !== places) {
        throw new Error(
          `${competition.toUpperCase()} ${path} path produced ${active.length} qualifiers for ${places} places.`
        );
      }
      active.forEach((entry) => {
        entry.qualificationStatus = "qualified";
      });
    }
    simulatedEntries[competition] = competitionEntries;
  }

  return { entries: simulatedEntries, matches: allMatches };
}

export function getEuropeanQualificationFixturesForClub(
  entries: EuropeanQualificationEntries | null | undefined,
  clubName: string
): EuropeanQualificationFixture[] {
  const clubKey = normalizeEuropeanClubName(clubName);
  if (!entries || !clubKey) return [];

  const fixtures: EuropeanQualificationFixture[] = [];
  for (const competition of ["ucl", "uel", "uecl"] as const) {
    const entry = entries[competition].find(
      (candidate) => normalizeEuropeanClubName(candidate.club) === clubKey
    );
    for (const result of entry?.qualificationResults ?? []) {
      const aggregateScore =
        /^(\d+)-(\d+)(?: \((\d+)-(\d+)p\))?$/.exec(result.score);
      if (!aggregateScore) {
        throw new Error(
          `Invalid ${competition.toUpperCase()} qualification score for ${clubName}: ${result.score}`
        );
      }

      const clubTotal = Number(aggregateScore[1]);
      const opponentTotal = Number(aggregateScore[2]);
      const parseLegScore = (score: string | undefined) => {
        if (!score) return undefined;
        const parsed = /^(\d+)-(\d+)$/.exec(score);
        if (!parsed) {
          throw new Error(
            `Invalid ${competition.toUpperCase()} qualification leg score for ${clubName}: ${score}`
          );
        }
        return [Number(parsed[1]), Number(parsed[2])] as const;
      };
      const firstLeg =
        parseLegScore(result.firstLegScore) ??
        ([Math.floor(clubTotal / 2), Math.floor(opponentTotal / 2)] as const);
      const secondLeg =
        parseLegScore(result.secondLegScore) ??
        ([
          clubTotal - firstLeg[0],
          opponentTotal - firstLeg[1],
        ] as const);
      const clubIsFirstLegHome = result.isHome ?? true;
      const penalties = result.penalties ??
        (aggregateScore[3] && aggregateScore[4]
          ? {
              home: Number(aggregateScore[3]),
              away: Number(aggregateScore[4]),
            }
          : undefined);
      const matchIndex = result.matchIndex ?? 0;

      ([firstLeg, secondLeg] as const).forEach(
        ([clubScore, opponentScore], legIndex) => {
          const isHome =
            legIndex === 0 ? clubIsFirstLegHome : !clubIsFirstLegHome;
          fixtures.push({
            competition,
            round: result.round,
            path:
              result.path ??
              (entry ? getQualificationPath(entry) : "league"),
            matchIndex,
            leg: (legIndex + 1) as 1 | 2,
            home: isHome ? clubName : result.opponent,
            away: isHome ? result.opponent : clubName,
            opponent: result.opponent,
            isHome,
            homeScore: isHome ? clubScore : opponentScore,
            awayScore: isHome ? opponentScore : clubScore,
            penalties:
              legIndex === 1 && penalties
                ? {
                    home: isHome ? penalties.home : penalties.away,
                    away: isHome ? penalties.away : penalties.home,
                  }
                : undefined,
          });
        }
      );
    }
  }
  return fixtures;
}

export function getEuropeanQualificationRound(
  competition: EuropeanCompetition,
  country: string,
  position: number,
  stage: EuropeanCompetitionStage
): EuropeanQualificationRound | undefined {
  if (competition !== "ucl" || stage !== "qualifying") return undefined;
  if (UCL_QUALIFYING_ROUND_1_COUNTRIES.has(country)) return 1;
  if (
    (country === "France" && position === 4) ||
    (country === "Netherlands" && position === 3) ||
    ((country === "Portugal" || country === "Belgium") && position === 2)
  ) {
    return 3;
  }
  if (UCL_QUALIFYING_ROUND_2_COUNTRIES.has(country)) return 2;
  return 1;
}

export function sanitizeEuropeanClubName(name: string): string {
  return name.replace(/\?+$/g, "").trim();
}

export function normalizeEuropeanClubName(name: string): string {
  return sanitizeEuropeanClubName(name)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function buildEuropeanQualificationEntriesFromRoster(
  roster: Array<{
    country: string;
    league: string;
    club_name: string;
    ovr: number;
    tier?: number;
    ucl?: boolean;
    uel?: boolean;
    uecl?: boolean;
  }>
): EuropeanQualificationEntries {
  const divisions = new Map<
    string,
    Map<string, { tier: number; clubs: typeof roster }>
  >();
  for (const club of roster) {
    if (!getEuropeanAssociationProfile(club.country)) continue;
    const countryDivisions = divisions.get(club.country) ?? new Map();
    const division = countryDivisions.get(club.league) ?? {
      tier: club.tier ?? 1,
      clubs: [],
    };
    division.tier = Math.min(division.tier, club.tier ?? 1);
    division.clubs.push(club);
    countryDivisions.set(club.league, division);
    divisions.set(club.country, countryDivisions);
  }

  const entries: EuropeanQualificationEntries = { ucl: [], uel: [], uecl: [] };
  for (const [country, countryDivisions] of divisions) {
    const divisionsByTier = [...countryDivisions.values()].sort(
      (first, second) =>
        first.tier - second.tier ||
        second.clubs.length - first.clubs.length
    );
    const topDivision = divisionsByTier[0];
    if (!topDivision) continue;
    const leagueRows = [...topDivision.clubs]
      .sort(
        (first, second) =>
          second.ovr - first.ovr ||
          first.club_name.localeCompare(second.club_name)
      )
      .map((club, index) => ({ club: club.club_name, pos: index + 1 }));
    const countryEntries = calculateEuropeanQualificationEntries(
      country,
      leagueRows
    );
    for (const competition of ["ucl", "uel", "uecl"] as const) {
      entries[competition].push(...countryEntries[competition]);
    }
  }
  return deduplicateEuropeanQualificationEntries(entries);
}

export function isEuropeanLeaguePhaseParticipant(
  competition: EuropeanCompetition,
  clubName: string,
  roster: Array<{
    club_name: string;
    ucl?: boolean;
    uel?: boolean;
    uecl?: boolean;
  }>
): boolean {
  const clubKey = normalizeEuropeanClubName(clubName);
  return roster.some(
    (club) =>
      club[competition] === true &&
      normalizeEuropeanClubName(club.club_name) === clubKey
  );
}

export function deduplicateEuropeanLeaguePhaseRoster<T extends {
  club_name: string;
  ucl?: boolean;
  uel?: boolean;
  uecl?: boolean;
}>(roster: T[]): T[] {
  const competitionByClub = new Map<string, EuropeanCompetition>();
  for (const club of roster) {
      const clubKey = normalizeEuropeanClubName(club.club_name);
      if (!clubKey) continue;
      for (const competition of ["ucl", "uel", "uecl"] as const) {
        if (club[competition]) {
          const existing = competitionByClub.get(clubKey);
          if (
            !existing ||
            EUROPEAN_COMPETITION_PRIORITY[competition] <
              EUROPEAN_COMPETITION_PRIORITY[existing]
          ) {
            competitionByClub.set(clubKey, competition);
          }
        }
      }
  }

  const emittedClubs = new Set<string>();
  return roster.map((club) => {
      const normalizedClub = {
        ...club,
        ucl: false,
        uel: false,
        uecl: false,
      };
      const clubKey = normalizeEuropeanClubName(club.club_name);
      const competition = competitionByClub.get(clubKey);
      if (
        competition &&
        !emittedClubs.has(clubKey) &&
        club[competition]
      ) {
        normalizedClub[competition] = true;
        emittedClubs.add(clubKey);
      }
      return normalizedClub;
  });
}

function clubAtPosition(
  leagueRows: EuropeanLeagueRow[],
  position: number
): string | undefined {
  return [...leagueRows]
    .sort((a, b) => a.pos - b.pos)
    .find((row) => row.pos === position)?.club;
}

export function calculateEuropeanSlotAllocation(input: {
  country?: string;
  leagueRows: EuropeanLeagueRow[];
  leagueTier?: number;
  domesticCupWinner?: string;
  leagueCupWinner?: string;
  titleHolders?: Partial<Record<EuropeanCompetition, string>>;
  seasonOverrides?: EuropeanSeasonSlotOverrides;
}): EuropeanSlotAllocation {
  const leagueRows = input.leagueRows
    .map((row) => ({ ...row, club: sanitizeEuropeanClubName(row.club) }))
    .filter((row) => row.club.length > 0);
  const allocation: EuropeanSlotAllocation = {
    ucl: [],
    uel: [],
    uecl: [],
    stageByClub: {},
  };
  if (input.leagueTier !== undefined && input.leagueTier !== 1) return allocation;

  const baseProfile = getEuropeanAssociationProfile(input.country);
  if (!baseProfile) return allocation;
  const profile: EuropeanAssociationProfile = {
    ...baseProfile,
    ...input.seasonOverrides,
  };

  const claimed = new Set<string>();
  const claim = (
    competition: EuropeanCompetition,
    club?: string,
    stage?: EuropeanCompetitionStage
  ): boolean => {
    if (!club || claimed.has(normalizeEuropeanClubName(club))) return false;
    claimed.add(normalizeEuropeanClubName(club));
    allocation[competition].push(club);
    if (stage) {
      allocation.stageByClub[normalizeEuropeanClubName(club)] = stage;
    }
    return true;
  };

  const nextAvailablePosition = (
    startPosition: number,
    endPosition = leagueRows.length
  ): number | undefined => {
    for (let position = startPosition; position <= endPosition; position += 1) {
      const club = clubAtPosition(leagueRows, position);
      if (club && !claimed.has(normalizeEuropeanClubName(club))) {
        return position;
      }
    }
    return undefined;
  };

  const assignLeaguePositions = (
    competition: EuropeanCompetition,
    count: number,
    startPosition: number
  ): void => {
    let position = startPosition;
    for (let index = 0; index < count; index += 1) {
      const availablePosition = nextAvailablePosition(position);
      if (availablePosition === undefined) return;
      const stage =
        competition === "ucl"
          ? allocation.ucl.length < profile.uclDirectSlots
            ? "league_phase"
            : allocation.ucl.length <
              profile.uclDirectSlots + (profile.uclPlayoffSlots ?? 0)
              ? "playoff"
              : "qualifying"
          : competition === "uel"
            ? allocation.uel.length < profile.uelDirectSlots
              ? "league_phase"
              : "qualifying"
            : profile.ueclStage;
      claim(
        competition,
        clubAtPosition(leagueRows, availablePosition),
        stage
      );
      position = availablePosition + 1;
    }
  };

  for (const competition of ["ucl", "uel", "uecl"] as const) {
    const titleHolder = input.titleHolders?.[competition];
    if (!titleHolder) continue;
    const stage =
      competition === "ucl"
        ? "league_phase"
        : competition === "uel"
          ? profile.uelDirectSlots > 0
            ? "league_phase"
            : "qualifying"
          : profile.ueclStage;
    claim(competition, titleHolder, stage);
  }

  assignLeaguePositions("ucl", profile.uclSlots, 1);

  const uelStart = profile.uclSlots + 1;
  assignLeaguePositions("uel", profile.uelLeagueSlots, uelStart);

  const assignCupWinner = (
    competition: EuropeanCompetition,
    cupWinner?: string,
    fallbackStartPosition = 1
  ): void => {
    if (!cupWinner) return;
    const stage =
      competition === "ucl"
        ? allocation.ucl.length < profile.uclDirectSlots
          ? "league_phase"
          : "qualifying"
        : competition === "uel"
          ? allocation.uel.length < profile.uelDirectSlots
            ? "league_phase"
            : "qualifying"
          : profile.ueclStage;
    if (claim(competition, cupWinner, stage)) return;
    const fallbackPosition = nextAvailablePosition(fallbackStartPosition);
    claim(
      competition,
      clubAtPosition(leagueRows, fallbackPosition ?? 0),
      stage
    );
  };

  if (profile.domesticCupTarget === "uel") {
    assignCupWinner(
      "uel",
      input.domesticCupWinner,
      profile.uclSlots + profile.uelLeagueSlots + 1
    );
  }

  const ueclStart =
    profile.domesticCupTarget === "uel"
      ? profile.uclSlots + profile.uelLeagueSlots + 1
      : profile.uclSlots + 1;
  assignLeaguePositions("uecl", profile.ueclLeagueSlots, ueclStart);

  if (profile.domesticCupTarget === "uecl") {
    assignCupWinner(
      "uecl",
      input.domesticCupWinner,
      profile.uclSlots + profile.ueclLeagueSlots + 1
    );
  }

  if (profile.leagueCupTarget === "uecl") {
    assignCupWinner(
      "uecl",
      input.leagueCupWinner,
      profile.uclSlots + profile.uelLeagueSlots + 1
    );
  }

  return allocation;
}

export function calculateEuropeanQualificationEntries(
  country: string,
  leagueRows: EuropeanLeagueRow[],
  leagueTier = 1,
  cupWinners: {
    domesticCupWinner?: string;
    leagueCupWinner?: string;
    titleHolders?: Partial<Record<EuropeanCompetition, string>>;
  } = {}
): EuropeanQualificationEntries {
  const allocation = calculateEuropeanSlotAllocation({
    country,
    leagueRows,
    leagueTier,
    ...cupWinners,
  });
  const fallbackPosition =
    Math.max(0, ...leagueRows.map((row) => row.pos)) + 1;
  const entries = {
    ucl: [],
    uel: [],
    uecl: [],
  } as EuropeanQualificationEntries;

  for (const competition of ["ucl", "uel", "uecl"] as const) {
    entries[competition] = allocation[competition].map((club) => {
      const row = leagueRows.find(
        (candidate) =>
          normalizeEuropeanClubName(candidate.club) ===
          normalizeEuropeanClubName(club)
      );
      const stage =
        allocation.stageByClub[normalizeEuropeanClubName(club)];
      if (!stage) {
        throw new Error(
          `Could not resolve the ${competition.toUpperCase()} qualification for ${club} (${country}).`
        );
      }
      const position = row?.pos ?? fallbackPosition;
      return {
        country,
        club: sanitizeEuropeanClubName(club),
        position,
        stage,
        qualifyingRound: getEuropeanQualificationRound(
          competition,
          country,
          position,
          stage
        ),
      };
    });
  }

  return entries;
}

export function normalizeEuropeanQualificationStages(
  entries: EuropeanQualificationEntries
): EuropeanQualificationEntries {
  const normalized: EuropeanQualificationEntries = {
    ucl: [],
    uel: [],
    uecl: [],
  };

  for (const competition of ["ucl", "uel", "uecl"] as const) {
    const entriesByCountry = new Map<string, EuropeanQualificationEntry[]>();
    for (const entry of entries[competition]) {
      const countryEntries = entriesByCountry.get(entry.country) ?? [];
      countryEntries.push(entry);
      entriesByCountry.set(entry.country, countryEntries);
    }

    for (const [country, countryEntries] of entriesByCountry) {
      const profile = getEuropeanAssociationProfile(country);
      countryEntries
        .sort((first, second) => first.position - second.position)
        .forEach((entry, index) => {
          let stage = entry.stage;
          if (profile && competition === "ucl") {
            stage =
              index < profile.uclDirectSlots
                ? "league_phase"
                : index <
                    profile.uclDirectSlots + (profile.uclPlayoffSlots ?? 0)
                  ? "playoff"
                  : "qualifying";
          } else if (profile && competition === "uel") {
            stage =
              index < profile.uelDirectSlots
                ? "league_phase"
                : "qualifying";
          } else if (profile && competition === "uecl") {
            stage = profile.ueclStage;
          }
          normalized[competition].push({
            ...entry,
            club: sanitizeEuropeanClubName(entry.club),
            stage,
            qualificationEntryRound: undefined,
            qualifyingRound: getEuropeanQualificationRound(
              competition,
              country,
              entry.position,
              stage
            ),
          });
        });
    }

    normalized[competition].sort(
      (first, second) =>
        first.country.localeCompare(second.country, "en", {
          sensitivity: "base",
        }) || first.position - second.position
    );
  }

  return deduplicateEuropeanQualificationEntries(normalized);
}

export function applyEuropeanTitleHolderPlaces(
  entries: EuropeanQualificationEntries,
  titleHolders: Array<{
    competition: EuropeanCompetition;
    country: string;
    club: string;
  }>
): EuropeanQualificationEntries {
  const updated: EuropeanQualificationEntries = {
    ucl: entries.ucl.map((entry) => ({ ...entry })),
    uel: entries.uel.map((entry) => ({ ...entry })),
    uecl: entries.uecl.map((entry) => ({ ...entry })),
  };

  for (const titleHolder of titleHolders) {
    const clubKey = normalizeEuropeanClubName(titleHolder.club);
    if (!clubKey) continue;
    const competitionEntries = updated[titleHolder.competition];
    const existingEntry = competitionEntries.find(
      (entry) => normalizeEuropeanClubName(entry.club) === clubKey
    );
    if (existingEntry) {
      existingEntry.stage = "league_phase";
      existingEntry.qualifyingRound = undefined;
      existingEntry.qualificationEntryRound = undefined;
      existingEntry.qualificationStatus = undefined;
      existingEntry.qualificationResults = undefined;
      existingEntry.qualificationByes = undefined;
      continue;
    }

    const countryEntries = competitionEntries.filter(
      (entry) => entry.country === titleHolder.country
    );
    competitionEntries.push({
      country: titleHolder.country,
      club: sanitizeEuropeanClubName(titleHolder.club),
      position:
        countryEntries.reduce(
          (maxPosition, entry) => Math.max(maxPosition, entry.position),
          0
        ) + 1,
      stage: "league_phase",
    });
  }

  return deduplicateEuropeanQualificationEntries(updated);
}

const EUROPEAN_COMPETITION_PRIORITY: Record<EuropeanCompetition, number> = {
  ucl: 0,
  uel: 1,
  uecl: 2,
};

const EUROPEAN_STAGE_PRIORITY: Record<EuropeanCompetitionStage, number> = {
  league_phase: 0,
  playoff: 1,
  qualifying: 2,
};

export function deduplicateEuropeanQualificationEntries(
  entries: EuropeanQualificationEntries
): EuropeanQualificationEntries {
  const uniqueEntries = new Map<
    string,
    { competition: EuropeanCompetition; entry: EuropeanQualificationEntry }
  >();

  for (const competition of ["ucl", "uel", "uecl"] as const) {
    for (const entry of entries[competition]) {
      const club = sanitizeEuropeanClubName(entry.club);
      const clubKey = normalizeEuropeanClubName(club);
      if (!clubKey) continue;
      const normalizedEntry = { ...entry, club };
      const existing = uniqueEntries.get(clubKey);
      const profileRank =
        getEuropeanAssociationProfile(normalizedEntry.country)?.coefficientRank ??
        Number.MAX_SAFE_INTEGER;
      const existingProfileRank = existing
        ? getEuropeanAssociationProfile(existing.entry.country)?.coefficientRank ??
          Number.MAX_SAFE_INTEGER
        : Number.MAX_SAFE_INTEGER;
      const isBetter =
        !existing ||
        EUROPEAN_COMPETITION_PRIORITY[competition] <
          EUROPEAN_COMPETITION_PRIORITY[existing.competition] ||
        (competition === existing.competition &&
          (EUROPEAN_STAGE_PRIORITY[normalizedEntry.stage] <
            EUROPEAN_STAGE_PRIORITY[existing.entry.stage] ||
            (normalizedEntry.stage === existing.entry.stage &&
              (profileRank < existingProfileRank ||
                (profileRank === existingProfileRank &&
                  normalizedEntry.position < existing.entry.position)))));
      if (isBetter) {
        uniqueEntries.set(clubKey, {
          competition,
          entry: normalizedEntry,
        });
      }
    }
  }

  const result: EuropeanQualificationEntries = {
    ucl: [],
    uel: [],
    uecl: [],
  };
  for (const { competition, entry } of uniqueEntries.values()) {
    result[competition].push(entry);
  }
  for (const competition of ["ucl", "uel", "uecl"] as const) {
    result[competition].sort(
      (first, second) =>
        first.country.localeCompare(second.country, "en", {
          sensitivity: "base",
        }) ||
        first.position - second.position ||
        first.club.localeCompare(second.club, "en", {
          sensitivity: "base",
        })
    );
  }
  return result;
}

export function buildEuropeanQualificationPlayoffDraw(
  competition: EuropeanCompetition,
  seasonYear: number,
  entries: EuropeanQualificationEntry[]
): EuropeanQualificationPlayoffDraw {
  const playoffEntries = entries
    .filter((entry) => entry.stage === "playoff")
    .map((entry) => ({ ...entry, club: sanitizeEuropeanClubName(entry.club) }))
    .sort((first, second) => {
      const firstRank =
        getEuropeanAssociationProfile(first.country)?.coefficientRank ??
        Number.MAX_SAFE_INTEGER;
      const secondRank =
        getEuropeanAssociationProfile(second.country)?.coefficientRank ??
        Number.MAX_SAFE_INTEGER;
      return (
        firstRank - secondRank ||
        first.position - second.position ||
        first.country.localeCompare(second.country, "en", {
          sensitivity: "base",
        }) ||
        first.club.localeCompare(second.club, "en", {
          sensitivity: "base",
        })
      );
    });
  const duplicateClub = playoffEntries.find(
    (entry, index) =>
      playoffEntries.findIndex(
        (candidate) =>
          normalizeEuropeanClubName(candidate.club) ===
          normalizeEuropeanClubName(entry.club)
      ) !== index
  );
  if (duplicateClub) {
    throw new Error(
      `Cannot draw ${competition.toUpperCase()} play-offs with duplicate club ${duplicateClub.club}.`
    );
  }

  const matches: EuropeanQualificationPlayoffMatch[] = [];
  const fallbackReasons: string[] = [];
  const byeEntries: Array<{
    entry: EuropeanQualificationEntry;
    reason: string;
  }> = [];
  const pool = [...playoffEntries];
  if (pool.length % 2 === 1) {
    const byeEntry = pool.shift();
    if (!byeEntry) {
      throw new Error("Could not select a seeded European play-off bye.");
    }
    const reason =
      `Odd ${competition.toUpperCase()} play-off pool (${playoffEntries.length} clubs): ` +
      `${byeEntry.club} receives the highest-seeded bye.`;
    fallbackReasons.push(reason);
    byeEntries.push({ entry: byeEntry, reason });
  }

  while (pool.length > 0) {
    const home = pool.shift();
    if (!home) break;
    const awayIndex = pool.findIndex(
      (candidate) => candidate.country !== home.country
    );
    if (awayIndex < 0) {
      const reason =
        `${home.club} receives a bye because no eligible cross-association ` +
        "play-off opponent is available.";
      fallbackReasons.push(reason);
      byeEntries.push({ entry: home, reason });
      continue;
    }
    const [away] = pool.splice(awayIndex, 1);
    if (!away) {
      throw new Error(
        `Could not build a complete ${competition.toUpperCase()} play-off draw.`
      );
    }
    matches.push({
      id: `${competition}-${seasonYear}-qualification-playoff-${matches.length + 1}`,
      home: home.club,
      away: away.club,
    });
  }

  byeEntries.forEach(({ entry, reason }, index) => {
    matches.push({
      id: `${competition}-${seasonYear}-qualification-playoff-bye-${index + 1}`,
      home: entry.club,
      away: "BYE",
      isBye: true,
      winner: entry.club,
      fallbackReason: reason,
    });
  });

  const coveredClubs = matches.flatMap((match) =>
    match.isBye ? [match.home] : [match.home, match.away]
  );
  if (
    coveredClubs.length !== playoffEntries.length ||
    new Set(coveredClubs.map(normalizeEuropeanClubName)).size !==
      playoffEntries.length
  ) {
    throw new Error(
      `The ${competition.toUpperCase()} play-off draw does not account for every entrant exactly once.`
    );
  }
  return {
    competition,
    seasonYear,
    matches,
    fallbackReason: fallbackReasons.join(" "),
  };
}

export function validateEuropeanLeaguePhaseCapacity(
  allocations: EuropeanSlotAllocation[],
  capacity = 36
): { valid: boolean; clubCount: number; uniqueClubCount: number } {
  const clubs = allocations.flatMap((allocation) => allocation.ucl);
  const unique = new Set(clubs.map(normalizeEuropeanClubName));
  return {
    valid: clubs.length === capacity && unique.size === capacity,
    clubCount: clubs.length,
    uniqueClubCount: unique.size,
  };
}

export function validateEuropeanLeaguePhaseRoster(
  roster: Array<{
    club_name: string;
    ucl?: boolean;
    uel?: boolean;
    uecl?: boolean;
  }>,
  capacity = 36
): {
  valid: boolean;
  counts: Record<EuropeanCompetition, number>;
  duplicateCompetitions: string[];
  duplicateClubRows: string[];
} {
  const counts: Record<EuropeanCompetition, number> = {
    ucl: 0,
    uel: 0,
    uecl: 0,
  };
  const memberships = new Map<
    string,
    Map<EuropeanCompetition, number>
  >();
  for (const club of roster) {
    const clubKey = normalizeEuropeanClubName(club.club_name);
    if (!clubKey) continue;
    for (const competition of ["ucl", "uel", "uecl"] as const) {
      if (!club[competition]) continue;
      counts[competition] += 1;
      const competitions = memberships.get(clubKey) ?? new Map();
      competitions.set(
        competition,
        (competitions.get(competition) ?? 0) + 1
      );
      memberships.set(clubKey, competitions);
    }
  }
  const duplicateCompetitions = [...memberships.entries()]
    .filter(([, competitions]) => competitions.size > 1)
    .map(([club]) => club);
  const duplicateClubRows = [...memberships.entries()]
    .filter(([, competitions]) =>
      [...competitions.values()].some((count) => count > 1)
    )
    .map(([club]) => club);
  return {
    valid:
      (["ucl", "uel", "uecl"] as const).every(
        (competition) => counts[competition] === capacity
      ) &&
      duplicateCompetitions.length === 0 &&
      duplicateClubRows.length === 0,
    counts,
    duplicateCompetitions,
    duplicateClubRows,
  };
}
