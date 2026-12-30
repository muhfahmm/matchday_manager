export type EuropeanCompetition = "ucl" | "uel" | "uecl";
export type EuropeanCompetitionStage =
  | "league_phase"
  | "playoff"
  | "qualifying";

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
    uelLeagueSlots: 1,
    uelDirectSlots: 2,
    ueclLeagueSlots: 1,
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
    uelLeagueSlots: 1,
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
    uelLeagueSlots: 1,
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
    uelLeagueSlots: 1,
    uelDirectSlots: 2,
    ueclLeagueSlots: 1,
    ueclStage: "playoff",
    domesticCupTarget: "uel",
  },
  France: {
    country: "France",
    coefficientRank: 5,
    tier: 2,
    uclSlots: 4,
    uclDirectSlots: 3,
    uelLeagueSlots: 1,
    uelDirectSlots: 2,
    ueclLeagueSlots: 1,
    ueclStage: "playoff",
    domesticCupTarget: "uel",
  },
  Netherlands: {
    country: "Netherlands",
    coefficientRank: 6,
    tier: 2,
    uclSlots: 3,
    uclDirectSlots: 2,
    uelLeagueSlots: 1,
    uelDirectSlots: 2,
    ueclLeagueSlots: 1,
    ueclStage: "playoff",
    domesticCupTarget: "uel",
  },
};

const TIER_3_COUNTRIES: Record<string, number> = {
  Portugal: 7,
  Belgium: 8,
  Turkey: 9,
  Czechia: 10,
  Scotland: 11,
  Austria: 12,
  Switzerland: 13,
  Norway: 14,
  Denmark: 15,
  Greece: 15,
  Israel: 15,
};

const TIER_4_COUNTRIES: Record<string, number> = {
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
};

const TIER_5_COUNTRIES: Record<string, number> = {
  "Bosnia and Herzegovina": 34,
  Latvia: 35,
  Lithuania: 36,
  Georgia: 37,
  Gibraltar: 51,
};

function addProfile(
  country: string,
  coefficientRank: number,
  tier: 3 | 4 | 5,
  uclSlots: number,
  uclDirectSlots: number,
  uelLeagueSlots: number,
  uelDirectSlots: number,
  ueclLeagueSlots: number,
  ueclStage: "playoff" | "qualifying",
  domesticCupTarget: "uel" | "uecl"
): void {
  ASSOCIATION_PROFILES[country] = {
    country,
    coefficientRank,
    tier,
    uclSlots,
    uclDirectSlots,
    uelLeagueSlots,
    uelDirectSlots,
    ueclLeagueSlots,
    ueclStage,
    domesticCupTarget,
  };
}

for (const [country, rank] of Object.entries(TIER_3_COUNTRIES)) {
  const isUpperTier = rank <= 10;
  addProfile(
    country,
    rank,
    3,
    2,
    isUpperTier ? 1 : 0,
    1,
    isUpperTier ? 2 : 0,
    1,
    isUpperTier ? "playoff" : "qualifying",
    "uel"
  );
}
for (const [country, rank] of Object.entries(TIER_4_COUNTRIES)) {
  addProfile(country, rank, 4, 1, 0, 0, 0, 2, "qualifying", "uel");
}
for (const [country, rank] of Object.entries(TIER_5_COUNTRIES)) {
  addProfile(
    country,
    rank,
    5,
    1,
    0,
    0,
    0,
    country === "Gibraltar" ? 1 : 2,
    "qualifying",
    "uecl"
  );
}

// Audit-era game allocation for the 2026/27 context. These are configurable
// profiles, not an official UEFA coefficient or slot table.
ASSOCIATION_PROFILES.Portugal = {
  country: "Portugal",
  coefficientRank: 7,
  tier: 3,
  uclSlots: 2,
  uclDirectSlots: 1,
  uelLeagueSlots: 1,
  uelDirectSlots: 2,
  ueclLeagueSlots: 1,
  ueclStage: "playoff",
  domesticCupTarget: "uel",
};
ASSOCIATION_PROFILES.Belgium = {
  country: "Belgium",
  coefficientRank: 8,
  tier: 3,
  uclSlots: 2,
  uclDirectSlots: 1,
  uelLeagueSlots: 1,
  uelDirectSlots: 2,
  ueclLeagueSlots: 1,
  ueclStage: "playoff",
  domesticCupTarget: "uel",
};
ASSOCIATION_PROFILES.Austria = {
  country: "Austria",
  coefficientRank: 12,
  tier: 3,
  uclSlots: 2,
  uclDirectSlots: 0,
  uclPlayoffSlots: 1,
  uelLeagueSlots: 1,
  uelDirectSlots: 0,
  ueclLeagueSlots: 1,
  ueclStage: "qualifying",
  domesticCupTarget: "uel",
};
ASSOCIATION_PROFILES.Denmark = {
  country: "Denmark",
  coefficientRank: 15,
  tier: 3,
  uclSlots: 2,
  uclDirectSlots: 0,
  uelLeagueSlots: 1,
  uelDirectSlots: 0,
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

function normalizeClubName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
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
    if (!club || claimed.has(normalizeClubName(club))) return false;
    claimed.add(normalizeClubName(club));
    allocation[competition].push(club);
    if (stage) allocation.stageByClub[normalizeClubName(club)] = stage;
    return true;
  };

  const nextAvailablePosition = (
    startPosition: number,
    endPosition = input.leagueRows.length
  ): number | undefined => {
    for (let position = startPosition; position <= endPosition; position += 1) {
      const club = clubAtPosition(input.leagueRows, position);
      if (club && !claimed.has(normalizeClubName(club))) return position;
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
        clubAtPosition(input.leagueRows, availablePosition),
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
      clubAtPosition(input.leagueRows, fallbackPosition ?? 0),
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

export function validateEuropeanLeaguePhaseCapacity(
  allocations: EuropeanSlotAllocation[],
  capacity = 36
): { valid: boolean; clubCount: number; uniqueClubCount: number } {
  const clubs = allocations.flatMap((allocation) => allocation.ucl);
  const unique = new Set(clubs.map(normalizeClubName));
  return {
    valid: unique.size === capacity,
    clubCount: clubs.length,
    uniqueClubCount: unique.size,
  };
}
