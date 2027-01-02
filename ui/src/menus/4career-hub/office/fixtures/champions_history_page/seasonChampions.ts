export type SeasonChampionType =
  | "league"
  | "domestic-cup"
  | "continental";

export interface SeasonChampionRecord {
  seasonYear: number;
  competitionId: string;
  competitionName: string;
  competitionType: SeasonChampionType;
  country?: string;
  championClub: string;
}

export interface LeagueCompletionRow {
  played: number;
  won: number;
  drawn: number;
  lost: number;
}

const STORAGE_PREFIX = "matchday_season_champions_v1:";
export const SEASON_CHAMPIONS_UPDATED_EVENT =
  "matchday-season-champions-updated";

function isSeasonChampionType(value: unknown): value is SeasonChampionType {
  return (
    value === "league" ||
    value === "domestic-cup" ||
    value === "continental"
  );
}

function isSeasonChampionRecord(
  value: unknown
): value is SeasonChampionRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Partial<SeasonChampionRecord>;
  return (
    Number.isInteger(record.seasonYear) &&
    typeof record.competitionId === "string" &&
    record.competitionId.length > 0 &&
    typeof record.competitionName === "string" &&
    record.competitionName.length > 0 &&
    isSeasonChampionType(record.competitionType) &&
    (record.country === undefined || typeof record.country === "string") &&
    typeof record.championClub === "string" &&
    record.championClub.length > 0
  );
}

function recordKey(record: SeasonChampionRecord): string {
  return `${record.seasonYear}:${record.competitionId}`;
}

export function loadSeasonChampionRecords(
  storage: Pick<Storage, "getItem">,
  saveId: string
): SeasonChampionRecord[] {
  const stored = storage.getItem(`${STORAGE_PREFIX}${saveId}`);
  if (!stored) return [];

  const parsed: unknown = JSON.parse(stored);
  if (!Array.isArray(parsed) || !parsed.every(isSeasonChampionRecord)) {
    throw new Error("Saved season champions have an invalid format.");
  }
  return [...parsed].sort(
    (first, second) =>
      second.seasonYear - first.seasonYear ||
      first.competitionName.localeCompare(second.competitionName)
  );
}

export function filterSeasonChampionRecords(
  records: SeasonChampionRecord[],
  competitionId: string
): SeasonChampionRecord[] {
  return records.filter((record) => record.competitionId === competitionId);
}

export function isCompleteLeagueTable(
  rows: readonly LeagueCompletionRow[],
  teamCount: number
): boolean {
  if (!Number.isInteger(teamCount) || teamCount < 2 || rows.length !== teamCount) {
    return false;
  }
  const expectedMatches = (teamCount - 1) * 2;
  return rows.every(
    (row) =>
      row.played === expectedMatches &&
      row.won + row.drawn + row.lost === expectedMatches
  );
}

export function saveSeasonChampionRecords(
  storage: Pick<Storage, "getItem" | "setItem">,
  saveId: string,
  records: SeasonChampionRecord[]
): void {
  const merged = new Map(
    loadSeasonChampionRecords(storage, saveId).map((record) => [
      recordKey(record),
      record,
    ])
  );
  for (const record of records) {
    if (!isSeasonChampionRecord(record)) {
      throw new Error("Cannot save an invalid season champion record.");
    }
    merged.set(recordKey(record), record);
  }

  const sortedRecords = [...merged.values()].sort(
    (first, second) =>
      first.seasonYear - second.seasonYear ||
      first.competitionName.localeCompare(second.competitionName)
  );
  storage.setItem(`${STORAGE_PREFIX}${saveId}`, JSON.stringify(sortedRecords));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SEASON_CHAMPIONS_UPDATED_EVENT));
  }
}
