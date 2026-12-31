import type { FixtureItem } from "../fixtures/fixturesData";

export interface CareerSeasonRecord {
  seasonYear: number;
  clubName: string;
  country: string;
  league: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  competitions: string[];
  trophies: string[];
}

const CAREER_RECORDS_STORAGE_PREFIX = "matchday_career_records_v1:";
export const CAREER_SEASON_RECORDS_UPDATED_EVENT =
  "matchday-career-season-records-updated";

export function createCareerSeasonRecord(input: {
  seasonYear: number;
  clubName: string;
  country: string;
  league: string;
  fixtures: FixtureItem[];
  leagueChampion: boolean;
}): CareerSeasonRecord {
  const playedFixtures = input.fixtures.filter(
    (fixture) => fixture.status === "played"
  );
  const competitions = Array.from(
    new Set(
      playedFixtures
        .map((fixture) => fixture.compName.trim())
        .filter(Boolean)
    )
  ).sort((first, second) => first.localeCompare(second));
  const trophies = new Set<string>();

  if (input.leagueChampion && input.league) {
    trophies.add(input.league);
  }
  for (const fixture of playedFixtures) {
    if (
      fixture.comp !== "league" &&
      fixture.comp !== "playoff" &&
      fixture.result === "W" &&
      /^final(?:\b|$)/i.test(fixture.round.trim())
    ) {
      trophies.add(fixture.compName);
    }
  }

  return {
    seasonYear: input.seasonYear,
    clubName: input.clubName,
    country: input.country,
    league: input.league,
    played: playedFixtures.length,
    won: playedFixtures.filter((fixture) => fixture.result === "W").length,
    drawn: playedFixtures.filter((fixture) => fixture.result === "D").length,
    lost: playedFixtures.filter((fixture) => fixture.result === "L").length,
    competitions,
    trophies: Array.from(trophies),
  };
}

function isCareerSeasonRecord(value: unknown): value is CareerSeasonRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<CareerSeasonRecord>;
  return (
    Number.isInteger(record.seasonYear) &&
    typeof record.clubName === "string" &&
    typeof record.country === "string" &&
    typeof record.league === "string" &&
    Number.isInteger(record.played) &&
    Number.isInteger(record.won) &&
    Number.isInteger(record.drawn) &&
    Number.isInteger(record.lost) &&
    Array.isArray(record.competitions) &&
    record.competitions.every((competition) => typeof competition === "string") &&
    Array.isArray(record.trophies) &&
    record.trophies.every((trophy) => typeof trophy === "string")
  );
}

export function loadCareerSeasonRecords(
  storage: Pick<Storage, "getItem">,
  saveId: string
): CareerSeasonRecord[] {
  const stored = storage.getItem(`${CAREER_RECORDS_STORAGE_PREFIX}${saveId}`);
  if (!stored) return [];
  const parsed: unknown = JSON.parse(stored);
  if (!Array.isArray(parsed) || !parsed.every(isCareerSeasonRecord)) {
    throw new Error("Saved career records have an invalid format.");
  }
  return [...parsed].sort((first, second) => first.seasonYear - second.seasonYear);
}

export function saveCareerSeasonRecord(
  storage: Pick<Storage, "getItem" | "setItem">,
  saveId: string,
  record: CareerSeasonRecord
): void {
  const records = loadCareerSeasonRecords(storage, saveId).filter(
    (saved) => saved.seasonYear !== record.seasonYear
  );
  records.push(record);
  records.sort((first, second) => first.seasonYear - second.seasonYear);
  storage.setItem(
    `${CAREER_RECORDS_STORAGE_PREFIX}${saveId}`,
    JSON.stringify(records)
  );
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(CAREER_SEASON_RECORDS_UPDATED_EVENT));
  }
}
