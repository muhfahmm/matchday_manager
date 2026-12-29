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

export interface EuropeanAssociationProfile {
  country: string;
  coefficientRank: number;
  tier: 1 | 2 | 3 | 4 | 5;
  uclSlots: number;
  uclDirectSlots: number;
  uelLeagueSlots: number;
  uelDirectSlots: number;
  ueclLeagueSlots: number;
  ueclStage: "playoff" | "qualifying";
  domesticCupTarget: "uel" | "uecl";
  leagueCupTarget?: "uecl";
}

const SINGLE_DIVISION_ASSOCIATIONS = new Set([
  "Albania",
  "Andorra",
  "Armenia",
  "Azerbaijan",
  "Bosnia and Herzegovina",
  "Bulgaria",
  "Croatia",
  "Cyprus",
  "Czechia",
  "Finland",
  "Georgia",
  "Gibraltar",
  "Greece",
  "Hungary",
  "Israel",
  "Kazakhstan",
  "Latvia",
  "Lithuania",
  "Norway",
  "Poland",
  "Romania",
  "Scotland",
  "Serbia",
  "Slovakia",
  "Slovenia",
  "Sweden",
  "Switzerland",
  "Turkey",
  "Ukraine",
]);

export function isSingleDivisionAssociation(country: string): boolean {
  return SINGLE_DIVISION_ASSOCIATIONS.has(country);
}

export function isValidEuropeanClubName(name: string): boolean {
  const trimmed = name.trim();
  return (
    trimmed.length > 1 &&
    !/[?\uFFFD\u0000-\u001f\u007f]/.test(trimmed) &&
    /[^\s]/.test(trimmed)
  );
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
  Ukraine: 29,
};

const TIER_5_COUNTRIES: Record<string, number> = {
  "Bosnia and Herzegovina": 34,
  Latvia: 35,
  Lithuania: 36,
  Georgia: 37,
  Armenia: 38,
  Albania: 39,
  Estonia: 40,
  Moldova: 41,
  "North Macedonia": 42,
  Iceland: 44,
  Luxembourg: 45,
  Malta: 46,
  Montenegro: 47,
  "Faroe Islands": 48,
  Kosovo: 49,
  Gibraltar: 51,
  Andorra: 52,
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

addProfile("Albania", 39, 5, 1, 0, 1, 0, 1, "qualifying", "uecl");

export function getEuropeanAssociationProfile(
  country?: string
): EuropeanAssociationProfile | undefined {
  if (!country) return undefined;
  return ASSOCIATION_PROFILES[country];
}

function normalizeClubName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function normalizeEuropeanClubName(name: string): string {
  return normalizeClubName(name);
}

function clubAtPosition(
  leagueRows: EuropeanLeagueRow[],
  position: number
): string | undefined {
  return [...leagueRows]
    .sort((a, b) => a.pos - b.pos)
    .find(
      (row) => row.pos === position && isValidEuropeanClubName(row.club)
    )?.club;
}

export function calculateEuropeanSlotAllocation(input: {
  country?: string;
  leagueRows: EuropeanLeagueRow[];
  uclWinner?: string;
  domesticCupWinner?: string;
  leagueCupWinner?: string;
  uelWinner?: string;
  ueclWinner?: string;
}): EuropeanSlotAllocation {
  const profile = getEuropeanAssociationProfile(input.country);
  const allocation: EuropeanSlotAllocation = {
    ucl: [],
    uel: [],
    uecl: [],
    stageByClub: {},
  };
  if (!profile) return allocation;

  const claimed = new Set<string>();
  const titleHolderKeys = new Set(
    [input.uclWinner, input.uelWinner, input.ueclWinner]
      .filter((club): club is string => Boolean(club))
      .map(normalizeClubName)
  );
  // Klub liga satu-divisi tidak pernah langsung masuk league phase
  // (kecuali juara bertahan). Jumlah jatahnya tetap mengikuti profil negara.
  const mustQualify =
    profile.country !== "England" &&
    isSingleDivisionAssociation(profile.country);
  const claim = (
    competition: EuropeanCompetition,
    club?: string,
    stage?: EuropeanCompetitionStage
  ): boolean => {
    if (!club || !isValidEuropeanClubName(club)) return false;
    const normalizedClub = normalizeClubName(club);
    if (claimed.has(normalizedClub)) {
      if (
        competition === "ucl" &&
        stage === "league_phase" &&
        allocation.ucl.some(
          (allocatedClub) =>
            normalizeClubName(allocatedClub) === normalizedClub
        )
      ) {
        allocation.stageByClub[normalizedClub] = stage;
      }
      return false;
    }
    if (mustQualify && stage && !titleHolderKeys.has(normalizedClub)) {
      stage = "qualifying";
    }
    claimed.add(normalizedClub);
    allocation[competition].push(club);
    if (stage) allocation.stageByClub[normalizedClub] = stage;
    return true;
  };
  const directLeaguePhaseSlotsUsed = (
    competition: EuropeanCompetition
  ): number =>
    allocation[competition].filter((club) => {
      const key = normalizeClubName(club);
      return (
        allocation.stageByClub[key] === "league_phase" &&
        !titleHolderKeys.has(key)
      );
    }).length;

  claim("ucl", input.uclWinner, "league_phase");
  claim("ucl", input.uelWinner, "league_phase");
  claim("uel", input.ueclWinner, "league_phase");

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
          ? directLeaguePhaseSlotsUsed("ucl") < profile.uclDirectSlots
            ? "league_phase"
            : "qualifying"
          : competition === "uel"
            ? directLeaguePhaseSlotsUsed("uel") < profile.uelDirectSlots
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

  assignLeaguePositions("ucl", profile.uclSlots, 1);

  const uelStart = profile.uclSlots + 1;
  assignLeaguePositions("uel", profile.uelLeagueSlots, uelStart);

  const assignCupWinner = (
    competition: EuropeanCompetition,
    cupWinner?: string,
    fallbackStartPosition = 1
  ): void => {
    const stage =
      competition === "ucl"
        ? directLeaguePhaseSlotsUsed("ucl") < profile.uclDirectSlots
          ? "league_phase"
          : "qualifying"
        : competition === "uel"
          ? directLeaguePhaseSlotsUsed("uel") < profile.uelDirectSlots
            ? "league_phase"
            : "qualifying"
          : profile.ueclStage;
    // Pemenang piala belum diketahui atau sudah lolos lewat liga:
    // jatahnya turun ke peringkat liga berikutnya, bukan hangus.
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