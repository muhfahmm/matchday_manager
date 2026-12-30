import type { TeamOption } from "../../../2team-picker/TeamPickerScreen";
import type { FixtureItem } from "../fixtures/fixturesData";
import type { CareerSeasonRecord } from "../my_career/careerRecords";

export interface ManagerMarketApplication {
  clubId: string;
  clubName: string;
  country: string;
  league: string;
  appliedAt: string;
  seasonYear: number;
  minimumReputation: number;
  offerWillBeMade: boolean;
}

export interface ManagerMarketState {
  shortlistedClubIds: string[];
  shortlistedManagerIds: string[];
  approachedManagerIds: string[];
  applications: ManagerMarketApplication[];
  boardMeetingRequestedAt: string | null;
}

export interface JobSecurity {
  position: number;
  played: number;
  pressure: number;
  isHotSeat: boolean;
  isVacant: boolean;
}

export interface FreeAgentManager {
  id: string;
  name: string;
  nationality: string;
  reputation: number;
  weeklyWage: number;
  styleKey: string;
  previousClub: string;
}

export type ManagerApplicationStatus =
  | "applied"
  | "interview"
  | "offer"
  | "declined";

const MARKET_STORAGE_PREFIX = "matchday_manager_market_v1:";
export const MANAGER_MARKET_UPDATED_EVENT = "matchday-manager-market-updated";

export const EMPTY_MANAGER_MARKET_STATE: ManagerMarketState = {
  shortlistedClubIds: [],
  shortlistedManagerIds: [],
  approachedManagerIds: [],
  applications: [],
  boardMeetingRequestedAt: null,
};

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isMarketApplication(value: unknown): value is ManagerMarketApplication {
  if (!value || typeof value !== "object") return false;
  const application = value as Partial<ManagerMarketApplication>;
  return (
    typeof application.clubId === "string" &&
    typeof application.clubName === "string" &&
    typeof application.country === "string" &&
    typeof application.league === "string" &&
    typeof application.appliedAt === "string" &&
    Number.isInteger(application.seasonYear) &&
    Number.isInteger(application.minimumReputation) &&
    typeof application.offerWillBeMade === "boolean"
  );
}

function isManagerMarketState(value: unknown): value is ManagerMarketState {
  if (!value || typeof value !== "object") return false;
  const state = value as Partial<ManagerMarketState>;
  return (
    isStringArray(state.shortlistedClubIds) &&
    isStringArray(state.shortlistedManagerIds) &&
    isStringArray(state.approachedManagerIds) &&
    Array.isArray(state.applications) &&
    state.applications.every(isMarketApplication) &&
    (state.boardMeetingRequestedAt === null ||
      typeof state.boardMeetingRequestedAt === "string")
  );
}

export function getManagerMarketClubId(club: {
  id?: string;
  country: string;
  league: string;
  club_name: string;
}): string {
  if (club.id) return `club:${club.id.toLowerCase()}`;
  return `${club.country}:${club.league}:${club.club_name}`.toLowerCase();
}

export function loadManagerMarketState(
  storage: Pick<Storage, "getItem">,
  saveId: string
): ManagerMarketState {
  const value = storage.getItem(`${MARKET_STORAGE_PREFIX}${saveId}`);
  if (!value) return { ...EMPTY_MANAGER_MARKET_STATE };
  const parsed: unknown = JSON.parse(value);
  if (!isManagerMarketState(parsed)) {
    throw new Error("Saved manager market data has an invalid format.");
  }
  return parsed;
}

export function saveManagerMarketState(
  storage: Pick<Storage, "setItem">,
  saveId: string,
  state: ManagerMarketState
): void {
  storage.setItem(
    `${MARKET_STORAGE_PREFIX}${saveId}`,
    JSON.stringify(state)
  );
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(MANAGER_MARKET_UPDATED_EVENT));
  }
}

export function getManagerReputation(
  history: CareerSeasonRecord[],
  currentSeason: CareerSeasonRecord,
  clubRating: number
): number {
  const records = [
    ...history.filter(
      (record) => record.seasonYear !== currentSeason.seasonYear
    ),
    currentSeason,
  ];
  const played = records.reduce((sum, record) => sum + record.played, 0);
  const wins = records.reduce((sum, record) => sum + record.won, 0);
  const trophies = records.reduce(
    (sum, record) => sum + record.trophies.length,
    0
  );
  const winRate = played > 0 ? (wins / played) * 100 : 0;
  return Math.round(
    Math.min(
      100,
      Math.max(
        0,
        25 +
          Math.min(24, played * 0.2) +
          winRate * 0.25 +
          trophies * 8 +
          Math.max(0, clubRating - 60) * 0.2
      )
    )
  );
}

export function getMinimumManagerReputation(tier: number): number {
  return Math.max(25, Math.min(90, 90 - (Math.max(1, tier) - 1) * 13));
}

function getExplicitJobStatus(team: TeamOption): "vacant" | "hotSeat" | null {
  const status = `${team.club_status ?? ""} ${team.owner_status ?? ""}`.toLowerCase();
  if (/vacan|without manager|no manager|unmanaged|interim/.test(status)) {
    return "vacant";
  }
  if (/hot seat|under pressure|under review|unstable/.test(status)) {
    return "hotSeat";
  }
  return null;
}

export function getJobSecurityByClub(
  clubs: TeamOption[],
  fixtures: FixtureItem[],
  getStandings: (
    clubNames: string[],
    leagueName: string
  ) => { club: string; pos: number; played: number }[]
): Map<string, JobSecurity> {
  const divisions = new Map<string, TeamOption[]>();
  for (const club of clubs) {
    const key = `${club.country}:${club.league}`;
    const group = divisions.get(key) ?? [];
    group.push(club);
    divisions.set(key, group);
  }

  const securityByClub = new Map<string, JobSecurity>();
  for (const division of divisions.values()) {
    const clubNames = division.map((club) => club.club_name);
    const table = getStandings(clubNames, division[0]?.league ?? "");
    const tableSize = Math.max(1, table.length);
    const maxMatches = Math.max(1, (tableSize - 1) * 2);
    for (const club of division) {
      const id = getManagerMarketClubId(club);
      const standing = table.find((row) => row.club === club.club_name);
      const played = standing?.played ?? 0;
      const explicitStatus = getExplicitJobStatus(club);
      const rankPressure = standing
        ? ((standing.pos - 1) / Math.max(1, tableSize - 1)) * 65
        : 0;
      const progress = played / maxMatches;
      const expectation = (club.board_expectation ?? "").toLowerCase();
      const expectationPenalty =
        /title|champion|promotion|top four|top 4/.test(expectation) &&
        standing &&
        standing.pos > Math.max(1, Math.ceil(tableSize * 0.25))
          ? 20
          : 0;
      const pressure =
        explicitStatus === "vacant"
          ? 100
          : Math.round(
              Math.min(
                100,
                explicitStatus === "hotSeat"
                  ? 80 + rankPressure * 0.2
                  : progress >= 0.15
                    ? 25 + rankPressure + expectationPenalty
                    : 0
              )
            );
      const isVacant =
        explicitStatus === "vacant" ||
        (progress >= 0.25 && pressure >= 90);
      const isHotSeat =
        explicitStatus !== null || (progress >= 0.15 && pressure >= 65);
      securityByClub.set(id, {
        position: standing?.pos ?? 0,
        played,
        pressure,
        isHotSeat,
        isVacant,
      });
    }
  }
  return securityByClub;
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  }
  return hash >>> 0;
}

export function getApplicationOfferDecision(
  saveId: string,
  clubId: string,
  managerReputation: number,
  minimumReputation: number,
  pressure: number
): boolean {
  const chance = Math.max(
    15,
    Math.min(95, 50 + (managerReputation - minimumReputation) * 2 + pressure / 4)
  );
  return hashString(`${saveId}:${clubId}`) % 100 < chance;
}

function daysBetween(firstDate: string, lastDate: string): number {
  const first = new Date(`${firstDate}T00:00:00Z`).getTime();
  const last = new Date(`${lastDate}T00:00:00Z`).getTime();
  return Math.floor((last - first) / 86_400_000);
}

export function getManagerApplicationStatus(
  application: ManagerMarketApplication,
  currentDate: string
): ManagerApplicationStatus {
  const elapsedDays = daysBetween(application.appliedAt, currentDate);
  if (elapsedDays >= 7) {
    return application.offerWillBeMade ? "offer" : "declined";
  }
  return elapsedDays >= 2 ? "interview" : "applied";
}

export function createFreeAgentManagers(
  clubs: TeamOption[]
): FreeAgentManager[] {
  const profiles = [
    { name: "Ari Veldt", nationality: "Netherlands", reputation: 78, weeklyWage: 24000, styleKey: "marketStylePossession" },
    { name: "Luka Marin", nationality: "Croatia", reputation: 72, weeklyWage: 19000, styleKey: "marketStylePressing" },
    { name: "Mateo Soler", nationality: "Spain", reputation: 68, weeklyWage: 16000, styleKey: "marketStyleCounter" },
    { name: "Niko Arvid", nationality: "Sweden", reputation: 61, weeklyWage: 12000, styleKey: "marketStyleYouth" },
    { name: "Dario Venn", nationality: "Italy", reputation: 54, weeklyWage: 8500, styleKey: "marketStyleDefensive" },
    { name: "Samir Osei", nationality: "Ghana", reputation: 47, weeklyWage: 6000, styleKey: "marketStyleAdaptive" },
  ];
  const sortedClubs = [...clubs].sort(
    (first, second) =>
      first.club_name.localeCompare(second.club_name) ||
      first.country.localeCompare(second.country)
  );
  return profiles.map((profile, index) => ({
    id: `market-free-agent-${index + 1}`,
    ...profile,
    previousClub: sortedClubs[index]?.club_name ?? "",
  }));
}
