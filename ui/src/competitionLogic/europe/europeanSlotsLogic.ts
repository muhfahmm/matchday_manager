export type EuropeanCompetition = "ucl" | "uel" | "uecl";
export type EuropeanCompetitionStage =
  | "league_phase"
  | "playoff"
  | "qualifying";
export type EuropeanQualificationRound = 1 | 2 | 3;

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
const UCL_PLAYOFF_CHAMPION_COUNTRIES = new Set([
  "Scotland",
  "Switzerland",
  "Norway",
  "Greece",
  "Israel",
]);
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
  Ukraine: 29,
  Albania: 30,
  Armenia: 31,
  Andorra: 32,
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
    "uel",
    UCL_PLAYOFF_CHAMPION_COUNTRIES.has(country) ? 1 : undefined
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
  uclPlayoffSlots: 1,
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
  leagueTier = 1
): EuropeanQualificationEntries {
  const allocation = calculateEuropeanSlotAllocation({
    country,
    leagueRows,
    leagueTier,
  });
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
      if (!row || !stage) {
        throw new Error(
          `Could not resolve the ${competition.toUpperCase()} qualification for ${club} (${country}).`
        );
      }
      return {
        country,
        club: sanitizeEuropeanClubName(club),
        position: row.pos,
        stage,
        qualifyingRound: getEuropeanQualificationRound(
          competition,
          country,
          row.pos,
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
