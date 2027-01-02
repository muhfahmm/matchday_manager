import {
  COMPETITION_RULES_CONFIG,
  EFL_CUP_RULES,
  FA_CUP_RULES,
  getDomesticCupRules,
  getEuropeanQualificationRules,
  type CupCompetitionId,
} from "../../../../competitionLogic/england/rulesLogic";
import {
  getCupDrawSeed,
  seededShuffle,
} from "../../../../competitionLogic/england/cupDrawSeed";
import type { FixtureItem } from "../fixtures/fixturesData";
import { simulateSkippedMatch } from "../fixtures/skipMatchSim";
import { formatScoreWithPenalties } from "../fixtures/cupPenaltyLogic";
import {
  getCupRoundLegCount,
  getCupMatchFixtureDate,
  getCupRoundDrawDate,
  getCupRoundFixtureDate,
  getSeasonStartYear,
  shiftCupScheduleDate,
} from "../fixtures/cupSchedule";
import {
  getEuropeanMatchdayDateWindow,
  type EuropeanCompetitionId,
} from "../../../../competitionLogic/europe/europeanScheduleLogic";
import type { EuropeanQualificationPath } from "../../../../competitionLogic/europe/europeanSlotsLogic";
import {
  clearCareerSaveItem,
  getCareerSaveItem,
  setCareerSaveItem,
} from "../../careerStorage.ts";
import { dispatchCareerEvent } from "../../careerEventBatch.ts";
import type { AutoSkipDrawCompetitionId } from "./skipDrawPreferences";
export { isEuropeanDrawAutoEnabled } from "./skipDrawPreferences";
export type { AutoSkipDrawCompetitionId } from "./skipDrawPreferences";
export {
  getEuropeanQualificationDrawCalendarEvents,
} from "../fixtures/europeanQualificationSchedule";

export type RegionalZone = "North" | "South" | "Open";

export interface CupDrawMatch {
  id: string;
  roundNumber: number;
  matchIndex?: number;
  home: string;
  away: string;
  path?: EuropeanQualificationPath;
  homeFromMatchId?: string;
  awayFromMatchId?: string;
  zone: RegionalZone;
  neutralVenue: boolean;
  winner?: string;
  score?: string;
  firstLegScore?: string;
  secondLegScore?: string;
  secondLegPenalties?: { home: number; away: number };
  isBye?: boolean;
  drawDate?: string;
  fallbackReason?: string;
}

export interface CupDrawInput {
  competitionId: CupCompetitionId;
  seasonYear: number;
  roundNumber: number;
  participants: string[];
  seasonSeed: number;
  cityMap?: Record<string, string>;
  countryMap?: Record<string, string>;
  byeTeams?: string[];
  northClubNames?: string[];
  seedByClub?: Record<string, number>;
}

export interface CupDrawCalendarEvent {
  id: string;
  date: string;
  seasonYear: number;
  competitionId: CupCompetitionId;
  competition?: EuropeanCompetitionId;
  cupName: string;
  roundNumber: number;
  roundName: string;
  drawSummary?: string;
  drawDetails?: string;
  drawMatches?: {
    id: string;
    roundNumber: number;
    matchIndex: number;
    home: string;
    away: string;
    path?: EuropeanQualificationPath;
    homeFromMatchId?: string;
    awayFromMatchId?: string;
    isBye?: boolean;
    winner?: string;
    score?: string;
    firstLegScore?: string;
    secondLegScore?: string;
  }[];
  scheduleOnly?: boolean;
}

export interface CupDrawTeamRosterEntry {
  country: string;
  league: string;
  club_name: string;
  ovr: number;
  tier?: number;
  based_city?: string;
  region?: "NORTH" | "SOUTH" | null;
  regionOverride?: "NORTH" | "SOUTH" | null;
  targetTier7Pool?: string | null;
  ucl?: boolean;
  uel?: boolean;
  uecl?: boolean;
}

export interface CupScheduleSelection {
  competitionId: CupCompetitionId;
  seasonYear: number;
  roundNumber: number;
  matchId: string;
}

const SINGLE_DIVISION_COUNTRIES = new Set([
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

const CUP_DRAW_STORAGE_KEY = "matchday_cup_draw_v6";
const PREVIOUS_CUP_DRAW_STORAGE_KEY = "matchday_cup_draw_v5";
const LEGACY_CUP_DRAW_STORAGE_KEY = "matchday_cup_draw_v3";
const OLDER_CUP_DRAW_STORAGE_KEY = "matchday_cup_draw_v2";
const OLDEST_CUP_DRAW_STORAGE_KEY = "matchday_cup_draw";
const CUP_DRAW_AUTO_SKIP_STORAGE_KEY = "matchday_cup_draw_auto_skip";
const DOMESTIC_CUP_DRAW_MIGRATION_KEY =
  "matchday_cup_draw_domestic_odd_bye_v3";
const DOMESTIC_CUP_AGGREGATE_MIGRATION_KEY =
  "matchday_cup_draw_domestic_aggregate_v1";
const cupDrawCache = new Map<string, CupDrawMatch[]>();
export const CUP_DRAW_UPDATED_EVENT = "matchday-cup-draw-updated";
export const CUP_DRAW_AUTO_SKIP_UPDATED_EVENT =
  "matchday-cup-draw-auto-skip-updated";

export function getCupDrawAutoSkipCompetitions(): AutoSkipDrawCompetitionId[] {
  try {
    const saved = sessionStorage.getItem(CUP_DRAW_AUTO_SKIP_STORAGE_KEY);
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      throw new Error("Saved cup draw preferences must be an array.");
    }
    return parsed.filter(
      (competitionId): competitionId is AutoSkipDrawCompetitionId =>
        competitionId === "fa_cup" ||
        competitionId === "efl_cup" ||
        competitionId === "domestic_cup" ||
        competitionId === "ucl_playoff"
    );
  } catch (error) {
    console.error("Could not load cup draw preferences.", error);
    return [];
  }
}

export function setCupDrawAutoSkipCompetitions(
  competitionIds: AutoSkipDrawCompetitionId[]
): void {
  const uniqueCompetitionIds = [...new Set(competitionIds)];
  try {
    sessionStorage.setItem(
      CUP_DRAW_AUTO_SKIP_STORAGE_KEY,
      JSON.stringify(uniqueCompetitionIds)
    );
  } catch (error) {
    console.error("Could not save cup draw preferences.", error);
    throw new Error("Could not save cup draw preferences.");
  }
  window.dispatchEvent(new Event(CUP_DRAW_AUTO_SKIP_UPDATED_EVENT));
}

export function clearCupDrawAutoSkipCompetitions(): void {
  try {
    sessionStorage.removeItem(CUP_DRAW_AUTO_SKIP_STORAGE_KEY);
  } catch (error) {
    console.error("Could not clear cup draw preferences.", error);
  }
  window.dispatchEvent(new Event(CUP_DRAW_AUTO_SKIP_UPDATED_EVENT));
}

export function notifyCupDrawUpdated(): void {
  dispatchCareerEvent(new Event(CUP_DRAW_UPDATED_EVENT));
}

function loadCupDraws(seasonYear: number): Record<string, CupDrawMatch[]> {
  try {
    const current = getCareerSaveItem(CUP_DRAW_STORAGE_KEY);
    if (current) {
      const draws = JSON.parse(current) as Record<string, CupDrawMatch[]>;
      if (
        !getCareerSaveItem(DOMESTIC_CUP_DRAW_MIGRATION_KEY)
      ) {
        for (const key of Object.keys(draws)) {
          if (/^\d+-domestic_cup-r/.test(key)) {
            delete draws[key];
            cupDrawCache.delete(key);
          }
        }
        setCareerSaveItem(
          DOMESTIC_CUP_DRAW_MIGRATION_KEY,
          "cleared-invalid-odd-team-draws"
        );
        setCareerSaveItem(CUP_DRAW_STORAGE_KEY, JSON.stringify(draws));
      }
      if (
        !getCareerSaveItem(DOMESTIC_CUP_AGGREGATE_MIGRATION_KEY)
      ) {
        let changed = false;
        for (const [key, matches] of Object.entries(draws)) {
          if (!/^\d+-domestic_cup-r/.test(key)) continue;
          const resolvedMatches = matches.map(resolveStoredAggregateMatch);
          if (
            resolvedMatches.some(
              (match, index) =>
                match.winner !== matches[index]?.winner ||
                match.score !== matches[index]?.score
            )
          ) {
            draws[key] = resolvedMatches;
            cupDrawCache.set(key, resolvedMatches);
            changed = true;
          }
        }
        setCareerSaveItem(
          DOMESTIC_CUP_AGGREGATE_MIGRATION_KEY,
          "resolved-existing-aggregate-ties"
        );
        if (changed) {
          setCareerSaveItem(CUP_DRAW_STORAGE_KEY, JSON.stringify(draws));
        }
      }
      return draws;
    }

    const previous = getCareerSaveItem(PREVIOUS_CUP_DRAW_STORAGE_KEY);
    if (!previous) return {};

    const oldDraws = JSON.parse(previous) as Record<string, CupDrawMatch[]>;
    const migratedDraws = Object.fromEntries(
      Object.entries(oldDraws)
        .filter(([key]) =>
          /^(efl_cup|fa_cup|domestic_cup|ucl_qualifying|uel_qualifying|uecl_qualifying)-r-?\d+$/.test(key)
        )
        .map(([key, matches]) => [`${seasonYear}-${key}`, matches])
    ) as Record<string, CupDrawMatch[]>;
    setCareerSaveItem(
      CUP_DRAW_STORAGE_KEY,
      JSON.stringify(migratedDraws)
    );
    return migratedDraws;
  } catch (error) {
    console.error("Could not load saved cup draws.", error);
    return {};
  }
}

export function getCupDrawCalendarEvents(
  cupCompetitions: string,
  seasonYear = 2026,
  participantCount = 18,
  includeUclQualification = false,
  fixedMatchDates: readonly string[] = []
): CupDrawCalendarEvent[] {
  const cupsWithNames = cupCompetitions
    .split(/[|,]/)
    .map((cup) => cup.trim())
    .filter(Boolean);
  const cups = cupsWithNames.map((cup) => cup.toLowerCase());
  const includesFaCup = cups.some((cup) => cup.includes("fa cup"));
  const includesEflCup = cups.some(
    (cup) => cup.includes("carabao") || cup.includes("efl cup")
  );
  const domesticCupName = cupsWithNames.find((cup) => {
    const normalized = cup.toLowerCase();
    return (
      !normalized.includes("fa cup") &&
      !normalized.includes("carabao") &&
      !normalized.includes("efl cup") &&
      !/champions|europa|conference|continental|ucl|uel/i.test(normalized)
    );
  });

  const getCupEvents = (competitionId: CupCompetitionId) => {
    const rules =
      competitionId === "efl_cup"
        ? EFL_CUP_RULES
        : competitionId === "fa_cup"
          ? FA_CUP_RULES
          : competitionId === "ucl_qualifying"
            ? getEuropeanQualificationRules(participantCount)
            : getDomesticCupRules(domesticCupName ?? "Domestic Cup", participantCount);
    return rules.rounds.map(({ round: roundNumber, name: roundName }) => ({
      id: `${seasonYear}-${competitionId}-draw-r${roundNumber}`,
      date: getCupRoundDrawDate(competitionId, roundNumber, seasonYear),
      seasonYear,
      competitionId,
      cupName:
        competitionId === "efl_cup"
          ? "Carabao Cup"
          : competitionId === "fa_cup"
            ? "FA Cup"
            : competitionId === "ucl_qualifying"
              ? "UEFA Champions League Qualification"
              : domesticCupName ?? "Domestic Cup",
      roundNumber,
      roundName,
    }));
  };

  const events = [
    ...(includesEflCup ? getCupEvents("efl_cup") : []),
    ...(includesFaCup ? getCupEvents("fa_cup") : []),
    ...(domesticCupName ? getCupEvents("domestic_cup") : []),
    ...(includeUclQualification ? getCupEvents("ucl_qualifying") : []),
  ].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.competitionId.localeCompare(b.competitionId)
  );

  const continentalMatchDates = (
    ["ucl", "uel", "uecl"] as const satisfies readonly EuropeanCompetitionId[]
  ).flatMap((competition) =>
    Array.from({ length: 8 }, (_, index) => {
      const window = getEuropeanMatchdayDateWindow(
        competition,
        index + 1,
        seasonYear
      );
      if (!window) return [];
      const dates: string[] = [];
      for (
        let date = window.earliest;
        date <= window.latest;
        date = shiftCupScheduleDate(date, 1)
      ) {
        dates.push(date);
      }
      return dates;
    }).flat()
  );
  const fixedDates = new Set([
    ...fixedMatchDates,
    ...continentalMatchDates,
  ]);
  const scheduledDates = new Set<string>();
  for (const event of events) {
    const originalDate = event.date;
    const nextCupFixtureDate = getCupRoundFixtureDate(
      event.competitionId,
      event.roundNumber,
      seasonYear
    );
    let resolvedDate: string | undefined;
    for (let offset = 0; ; offset += 1) {
      const candidate = shiftCupScheduleDate(originalDate, offset);
      if (candidate >= nextCupFixtureDate) break;
      if (!fixedDates.has(candidate) && !scheduledDates.has(candidate)) {
        resolvedDate = candidate;
        break;
      }
    }

    if (!resolvedDate) {
      throw new Error(
        `Could not schedule the ${event.cupName} draw before its ${event.roundName} fixture.`
      );
    }

    event.date = resolvedDate;
    scheduledDates.add(resolvedDate);
  }

  return events.sort((a, b) => a.date.localeCompare(b.date));
}

function normalizeCupClubName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\bmanchester\b/g, "man")
    .replace(/\bnottingham forest\b/g, "nottm forest")
    .replace(/\bwolverhampton wanderers\b/g, "wolves")
    .replace(/\bbrighton(?:\s*(?:&|and)\s*hove)?(?:\s+albion)?\b/g, "brighton")
    .replace(/\bnewcastle united\b/g, "newcastle")
    .replace(/\btottenham hotspur\b/g, "tottenham")
    .replace(/\bwest ham united\b/g, "west ham")
    .replace(/[^a-z0-9]/g, "");
}

export function getCupRoundParticipants(
  competitionId: CupCompetitionId,
  roundNumber: number,
  teamRoster: CupDrawTeamRosterEntry[],
  seasonYear: number
): string[] {
  if (competitionId === "ucl_qualifying") {
    if (roundNumber > 1) {
      const previousRoundMatches =
        getStoredCupDraw("ucl_qualifying", roundNumber - 1, seasonYear);
      if (
        previousRoundMatches.length === 0 ||
        !previousRoundMatches.every((match) => Boolean(match.winner))
      ) {
        return [];
      }
      return Array.from(
        new Set(previousRoundMatches.map((match) => match.winner!))
      );
    }
    const teamsByCountry = new Map<string, CupDrawTeamRosterEntry[]>();
    for (const team of teamRoster) {
      if (
        !SINGLE_DIVISION_COUNTRIES.has(team.country) ||
        team.country === "Russia" ||
        team.country === "Liechtenstein" ||
        team.tier !== 1 ||
        !team.club_name
      ) {
        continue;
      }
      const countryTeams = teamsByCountry.get(team.country) ?? [];
      countryTeams.push(team);
      teamsByCountry.set(team.country, countryTeams);
    }

    const rankOne: string[] = [];
    const rankTwo: string[] = [];
    for (const teams of teamsByCountry.values()) {
      const ranked = [...teams].sort(
        (a, b) => b.ovr - a.ovr || a.club_name.localeCompare(b.club_name)
      );
      if (ranked.length < 2) continue;
      rankOne.push(ranked[0].club_name);
      rankTwo.push(ranked[1].club_name);
    }
    return [...rankOne, ...rankTwo];
  }
  if (competitionId === "domestic_cup") {
    const domesticCountry =
      teamRoster.find((team) => team.country !== "England")?.country;
    const previousRoundMatches =
      roundNumber > 1
        ? getStoredCupDraw("domestic_cup", roundNumber - 1, seasonYear)
        : [];
    const previousRoundWinners =
      previousRoundMatches.length > 0 &&
      previousRoundMatches.every((match) => Boolean(match.winner))
        ? previousRoundMatches.map((match) => match.winner!)
        : [];

    if (roundNumber === 1) {
      return teamRoster
        .filter(
          (team) =>
            team.country === domesticCountry &&
            Boolean(team.club_name)
        )
        .map((team) => team.club_name)
        .filter((club, index, clubs) => clubs.indexOf(club) === index);
    }
    return Array.from(new Set(previousRoundWinners));
  }
  const clubsInLeague = (league: string) =>
    teamRoster
      .filter(
        (team) =>
          team.country === "England" &&
          team.league === league &&
          Boolean(team.club_name)
      )
      .map((team) => team.club_name);
  const hasPreviousRound =
    competitionId === "fa_cup" ? roundNumber >= 0 : roundNumber > 1;
  const previousRoundNumber = roundNumber === 0 ? -1 : roundNumber - 1;
  const previousRoundMatches =
    hasPreviousRound
      ? getStoredCupDraw(competitionId, previousRoundNumber, seasonYear)
      : [];
  const previousRoundWinners =
    previousRoundMatches.length > 0 &&
    previousRoundMatches.every((match) => Boolean(match.winner))
      ? previousRoundMatches.map((match) => match.winner!)
      : [];

  if (competitionId === "fa_cup") {
    if (roundNumber === FA_CUP_RULES.entryRoundByTier?.[6]) {
      return [
        ...clubsInLeague("National League North"),
        ...clubsInLeague("National League South"),
      ];
    }
    if (roundNumber === FA_CUP_RULES.entryRoundByTier?.[5]) {
      if (previousRoundWinners.length === 0) return [];
      return [...previousRoundWinners, ...clubsInLeague("National League")];
    }
    if (roundNumber === 1) {
      if (previousRoundWinners.length === 0) return [];
      return [
        ...clubsInLeague("EFL League Two"),
        ...clubsInLeague("EFL League One"),
        ...previousRoundWinners,
      ];
    }
    if (previousRoundWinners.length === 0) return [];
    if (roundNumber === 2) return previousRoundWinners;
    if (roundNumber === 3) {
      return [
        ...clubsInLeague("Premier League"),
        ...clubsInLeague("EFL Championship"),
        ...previousRoundWinners,
      ];
    }
    return previousRoundWinners;
  }

  if (roundNumber === 1) {
    return [
      ...clubsInLeague("EFL League Two"),
      ...clubsInLeague("EFL League One"),
      ...clubsInLeague("EFL Championship"),
    ];
  }
  if (previousRoundWinners.length === 0) return [];
  const premierLeagueTeams = clubsInLeague("Premier League");
  const europeanTeams = new Set(
    teamRoster
      .filter(
        (team) =>
          team.country === "England" && team.league === "Premier League"
      )
      .sort(
        (a, b) => b.ovr - a.ovr || a.club_name.localeCompare(b.club_name)
      )
      .slice(0, 8)
      .map((team) => normalizeCupClubName(team.club_name))
  );
  if (roundNumber === 2) {
    return [
      ...previousRoundWinners,
      ...premierLeagueTeams.filter(
        (club) => !europeanTeams.has(normalizeCupClubName(club))
      ),
    ];
  }
  if (roundNumber === 3) {
    return [
      ...previousRoundWinners,
      ...premierLeagueTeams.filter((club) =>
        europeanTeams.has(normalizeCupClubName(club))
      ),
    ];
  }
  return previousRoundWinners;
}

export function isCupDrawCompleted(event: CupDrawCalendarEvent): boolean {
  if (event.scheduleOnly) return true;
  return (
    getStoredCupDraw(
      event.competitionId,
      event.roundNumber,
      event.seasonYear
    ).length > 0
  );
}

export function prepareCupRoundParticipants(
  competitionId: CupCompetitionId,
  roundNumber: number,
  teamRoster: CupDrawTeamRosterEntry[],
  seasonYear: number
): string[] {
  return getCupRoundParticipants(
    competitionId,
    roundNumber,
    teamRoster,
    seasonYear
  );
}

export function getCupRoundDrawOptions(
  competitionId: CupCompetitionId,
  roundNumber: number,
  teamRoster: CupDrawTeamRosterEntry[]
): Pick<
  CupDrawInput,
  "byeTeams" | "cityMap" | "countryMap" | "northClubNames" | "seedByClub"
> {
  const tierSixTeams = teamRoster
    .filter(
      (team) =>
        team.country === "England" &&
        (team.league === "National League North" ||
          team.league === "National League South")
    )
    .sort((a, b) => b.ovr - a.ovr || a.club_name.localeCompare(b.club_name));
  const nationalLeagueTeams = teamRoster
    .filter(
      (team) =>
        team.country === "England" && team.league === "National League"
    )
    .sort((a, b) => b.ovr - a.ovr || a.club_name.localeCompare(b.club_name));
  const tierSixEntryRound = FA_CUP_RULES.entryRoundByTier?.[6];
  const tierSixRoundTeamCount = FA_CUP_RULES.rounds.find(
    (round) => round.round === tierSixEntryRound
  )?.teamsInRound;
  let byeTeams: string[] = [];
  if (
    competitionId === "fa_cup" &&
    roundNumber === tierSixEntryRound &&
    tierSixRoundTeamCount !== undefined &&
    tierSixTeams.length < tierSixRoundTeamCount &&
    tierSixTeams.length >= tierSixRoundTeamCount / 2
  ) {
    const missingEntrants = tierSixRoundTeamCount - tierSixTeams.length;
    byeTeams = tierSixTeams
      .slice(0, missingEntrants)
      .map((team) => team.club_name);
    console.warn(
      `FA Cup Qualifying Round 1 has ${tierSixTeams.length}/${tierSixRoundTeamCount} Tier 6 clubs; ${byeTeams.length} highest-rated available clubs receive byes.`
    );
  } else if (competitionId === "fa_cup" && roundNumber === 0) {
    byeTeams = nationalLeagueTeams.slice(0, 16).map((team) => team.club_name);
  }
  const cityMap = Object.fromEntries(
    teamRoster
      .filter((team) => Boolean(team.based_city))
      .map((team) => [team.club_name, team.based_city!])
  );
  const countryMapSource =
    competitionId === "ucl_qualifying"
      ? teamRoster.filter((team) =>
          SINGLE_DIVISION_COUNTRIES.has(team.country)
        )
      : teamRoster;
  const countryMap = Object.fromEntries(
    countryMapSource.map((team) => [team.club_name, team.country])
  );
  const europeanQualificationSeedByClub =
    competitionId === "ucl_qualifying"
      ? Object.fromEntries(
          teamRoster
            .filter(
              (team) =>
                SINGLE_DIVISION_COUNTRIES.has(team.country) &&
                team.tier === 1 &&
                Boolean(team.club_name)
            )
            .sort(
              (first, second) =>
                second.ovr - first.ovr ||
                first.country.localeCompare(second.country) ||
                first.club_name.localeCompare(second.club_name)
            )
            .map((team, index) => [team.club_name, index + 1])
        )
      : undefined;
  const northClubNames = teamRoster
    .filter(
      (team) =>
        team.country === "England" &&
        team.league === "National League North"
    )
    .map((team) => team.club_name);

  return {
    byeTeams,
    cityMap,
    countryMap,
    northClubNames,
    seedByClub: europeanQualificationSeedByClub,
  };
}

export function performCupDraw(
  event: CupDrawCalendarEvent,
  teamRoster: CupDrawTeamRosterEntry[]
): CupDrawMatch[] | null {
  const participants = prepareCupRoundParticipants(
    event.competitionId,
    event.roundNumber,
    teamRoster,
    event.seasonYear
  );
  if (
    participants.length < 2 &&
    !(event.competitionId === "ucl_qualifying" && participants.length === 1)
  ) {
    return null;
  }

  const drawn = drawCupRound({
    competitionId: event.competitionId,
    seasonYear: event.seasonYear,
    roundNumber: event.roundNumber,
    participants,
    seasonSeed: Number(event.date.replace(/-/g, "")),
    ...getCupRoundDrawOptions(
      event.competitionId,
      event.roundNumber,
      teamRoster
    ),
  });
  if (drawn.length === 0) return null;
  saveCupDraw(event.competitionId, event.roundNumber, event.seasonYear, drawn);
  return drawn;
}

export function saveCupDraw(
  competitionId: CupCompetitionId,
  roundNumber: number,
  seasonYear: number,
  matches: CupDrawMatch[]
): void {
  const storageKey = `${seasonYear}-${competitionId}-r${roundNumber}`;
  const draws = loadCupDraws(seasonYear);

  for (const [key, cachedMatches] of cupDrawCache) {
    draws[key] = cachedMatches;
  }

  for (const key of Object.keys(draws)) {
    const storedRound = new RegExp(
      `^${seasonYear}-${competitionId}-r(-?\\d+)$`
    ).exec(key);
    if (storedRound && Number(storedRound[1]) > roundNumber) {
      delete draws[key];
      cupDrawCache.delete(key);
    }
  }

  draws[storageKey] = matches;
  cupDrawCache.set(storageKey, matches);

  try {
    setCareerSaveItem(CUP_DRAW_STORAGE_KEY, JSON.stringify(draws));
  } catch (error) {
    console.error("Could not persist cup draw; keeping it for this session.", error);
  }
  notifyCupDrawUpdated();
}

export function getStoredCupDraw(
  competitionId: CupCompetitionId,
  roundNumber: number,
  seasonYear: number
): CupDrawMatch[] {
  const key = `${seasonYear}-${competitionId}-r${roundNumber}`;
  const cachedMatches = cupDrawCache.get(key);
  if (cachedMatches) return cachedMatches;

  const matches = loadCupDraws(seasonYear)[key];
  if (Array.isArray(matches)) {
    const normalizedMatches =
      competitionId === "efl_cup" && roundNumber === 6
        ? matches.map((match) =>
            match.winner &&
            match.score &&
            !match.firstLegScore &&
            !match.secondLegScore
              ? {
                  ...match,
                  firstLegScore: match.score.split(" ")[0],
                  winner: undefined,
                  score: undefined,
                }
              : match
          )
        : matches;
    cupDrawCache.set(key, normalizedMatches);
    return normalizedMatches;
  }
  return [];
}

function parseScore(score: string): { home: number; away: number } {
  const parsed = /^(\d+)-(\d+)/.exec(score);
  if (!parsed) throw new Error(`Invalid cup match score: ${score}`);
  return { home: Number(parsed[1]), away: Number(parsed[2]) };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function simulateAggregatePenalties(seed: string): {
  home: number;
  away: number;
} {
  let state = hashString(seed) || 1;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  let home = 0;
  let away = 0;
  for (let kick = 0; kick < 5; kick += 1) {
    if (random() < 0.76) home += 1;
    if (random() < 0.76) away += 1;
  }
  let suddenDeathRounds = 0;
  while (home === away && suddenDeathRounds < 10) {
    if (random() < 0.74) home += 1;
    if (random() < 0.74) away += 1;
    suddenDeathRounds += 1;
  }
  if (home === away) away += 1;
  return { home, away };
}

function resolveStoredAggregateMatch(match: CupDrawMatch): CupDrawMatch {
  if (
    !match.firstLegScore ||
    !match.secondLegScore ||
    (match.winner && match.score)
  ) {
    return match;
  }

  const firstLeg = parseScore(match.firstLegScore);
  const secondLeg = parseScore(match.secondLegScore);
  const aggregateHome = firstLeg.home + secondLeg.home;
  const aggregateAway = firstLeg.away + secondLeg.away;
  let aggregateScore = `${aggregateHome}-${aggregateAway}`;
  let winner =
    aggregateHome > aggregateAway
      ? match.home
      : aggregateAway > aggregateHome
        ? match.away
        : undefined;

  if (!winner) {
    const shootout =
      match.secondLegPenalties ??
      simulateAggregatePenalties(
        `${match.id}-${match.firstLegScore}-${match.secondLegScore}`
      );
    aggregateScore += ` (${shootout.home}-${shootout.away}p)`;
    winner = shootout.home > shootout.away ? match.home : match.away;
  }

  return { ...match, winner, score: aggregateScore };
}

export interface CupMatchCompletion {
  winner: string;
  score: string;
}

export function recordStoredCupDrawWinner(
  fixtureId: string,
  seasonYear: number,
  winner: string,
  score: string,
  penalties?: { home: number; away: number }
): CupMatchCompletion | undefined {
  const matchId = /^(efl_cup|fa_cup|domestic_cup|ucl_qualifying|uel_qualifying|uecl_qualifying)-r(-?\d+)-\d+(?:-leg([12]))?$/.exec(
    fixtureId
  );
  if (!matchId) return undefined;

  const competitionId = matchId[1] as CupCompetitionId;
  const roundNumber = Number(matchId[2]);
  const matches = [...getStoredCupDraw(competitionId, roundNumber, seasonYear)];
  const matchIndex = matches.findIndex((match) => match.id === fixtureId.replace(/-leg2$/, ""));
  if (matchIndex < 0) return undefined;

  const match = matches[matchIndex];
  if (getCupRoundLegCount(competitionId, roundNumber) === 2) {
    const leg: 1 | 2 = matchId[3] === "2" ? 2 : 1;
    const scoreParts = parseScore(score);
    const drawOrderScore =
      leg === 1
        ? `${scoreParts.home}-${scoreParts.away}`
        : `${scoreParts.away}-${scoreParts.home}`;
    const updatedMatch: CupDrawMatch = {
      ...match,
      firstLegScore:
        leg === 1 ? drawOrderScore : match.firstLegScore,
      secondLegScore:
        leg === 2 ? drawOrderScore : match.secondLegScore,
      secondLegPenalties:
        leg === 2 && penalties
          ? { home: penalties.away, away: penalties.home }
          : match.secondLegPenalties,
      winner: undefined,
      score: undefined,
    };
    const resolvedMatch = resolveStoredAggregateMatch(updatedMatch);
    matches[matchIndex] = resolvedMatch;
    saveCupDraw(competitionId, roundNumber, seasonYear, matches);
    return resolvedMatch.winner && resolvedMatch.score
      ? { winner: resolvedMatch.winner, score: resolvedMatch.score }
      : undefined;
  }

  matches[matchIndex] = { ...match, winner, score };
  saveCupDraw(competitionId, roundNumber, seasonYear, matches);
  return { winner, score };
}

function* settleCupMatchesBeforeDateSteps(
  currentDate: string,
  seasonYear = getSeasonStartYear(currentDate),
  domesticTeamCount = 18,
  domesticCupName = "Domestic Cup",
  teamRoster: CupDrawTeamRosterEntry[] = [],
  options: {
    signal?: AbortSignal;
    onMatchSimulated?: () => void;
  } = {}
): Generator<void> {
  const competitions: CupCompetitionId[] = [
    "efl_cup",
    "fa_cup",
    "domestic_cup",
    "ucl_qualifying",
  ];

  for (const competitionId of competitions) {
    const rules =
      competitionId === "efl_cup"
        ? EFL_CUP_RULES
        : competitionId === "fa_cup"
          ? FA_CUP_RULES
          : competitionId === "ucl_qualifying"
            ? getEuropeanQualificationRules(58)
            : getDomesticCupRules(domesticCupName, domesticTeamCount);
    for (const round of rules.rounds) {
      const matches = getStoredCupDraw(
        competitionId,
        round.round,
        seasonYear
      );
      if (round.legs === 2) {
        for (let matchIndex = 0; matchIndex < matches.length; matchIndex += 1) {
          const match = matches[matchIndex];
          if (match.isBye || options.signal?.aborted) continue;

          for (const leg of [1, 2] as const) {
            if (options.signal?.aborted) break;
            const latestMatch =
              getStoredCupDraw(
                competitionId,
                round.round,
                seasonYear
              )[matchIndex];
            const storedScore =
              leg === 1
                ? latestMatch.firstLegScore
                : latestMatch.secondLegScore;
            const date = getCupMatchFixtureDate(
              competitionId,
              round.round,
              matchIndex,
              leg,
              seasonYear
            );
            if (storedScore || date >= currentDate) continue;

            const home = leg === 1 ? match.home : match.away;
            const away = leg === 1 ? match.away : match.home;
            const fixtureId =
              leg === 1 ? match.id : `${match.id}-leg2`;
            const fixture: FixtureItem = {
              id: fixtureId,
              date,
              time: "20:00",
              comp: "cup",
              compName:
                competitionId === "efl_cup"
                  ? "Carabao Cup"
                  : competitionId === "fa_cup"
                    ? "FA Cup"
                    : competitionId === "ucl_qualifying"
                      ? "UEFA Champions League Qualification"
                      : domesticCupName,
              round: `${round.name} · Leg ${leg}`,
              homeTeam: home,
              awayTeam: away,
              isHome: true,
              opponent: away,
              opponentPos: 1,
              venue: match.neutralVenue ? "Wembley" : `${home} Stadium`,
              status: "upcoming",
              restDays: 4,
              daysFromNow: 0,
              badges: ["CUP"],
              weather: "Clear 15°C",
            };
            const result = simulateSkippedMatch(fixture, {
              saveSeed: `${competitionId}-${seasonYear}-${fixtureId}`,
              myRating:
                teamRoster.find(
                  (team) =>
                    normalizeCupClubName(team.club_name) ===
                    normalizeCupClubName(home)
                )?.ovr ?? 75,
              oppRating:
                teamRoster.find(
                  (team) =>
                    normalizeCupClubName(team.club_name) ===
                    normalizeCupClubName(away)
                )?.ovr ?? 75,
            });
            recordStoredCupDrawWinner(
              fixtureId,
              seasonYear,
              result.winner === "away" ? away : home,
              `${result.homeScore}-${result.awayScore}`,
              result.penalties
            );
            options.onMatchSimulated?.();
            yield;
          }
        }
        continue;
      }

      let changed = false;
      const settledMatches: CupDrawMatch[] = [];
      for (let matchIndex = 0; matchIndex < matches.length; matchIndex += 1) {
        const match = matches[matchIndex];
        if (match.isBye || options.signal?.aborted) {
          settledMatches.push(match);
          continue;
        }
        const date = getCupMatchFixtureDate(
          competitionId,
          round.round,
          matchIndex,
          1,
          seasonYear
        );
        if (date >= currentDate || (match.winner && match.score)) {
          settledMatches.push(match);
          continue;
        }

        const fixture: FixtureItem = {
          id: match.id,
          date,
          time: "20:00",
          comp: "cup",
          compName:
            competitionId === "efl_cup"
              ? "Carabao Cup"
              : competitionId === "fa_cup"
                ? "FA Cup"
                : competitionId === "ucl_qualifying"
                  ? "UEFA Champions League Qualification"
                  : domesticCupName,
          round: round.name,
          homeTeam: match.home,
          awayTeam: match.away,
          isHome: true,
          opponent: match.away,
          opponentPos: 1,
          venue: match.neutralVenue ? "Wembley" : `${match.home} Stadium`,
          status: "upcoming",
          restDays: 4,
          daysFromNow: 0,
          badges: ["CUP"],
          weather: "Clear 15°C",
        };
        const result = simulateSkippedMatch(fixture, {
          saveSeed: `${competitionId}-${seasonYear}-${match.id}`,
          myRating:
            teamRoster.find(
              (team) =>
                normalizeCupClubName(team.club_name) ===
                normalizeCupClubName(match.home)
            )?.ovr ?? 75,
          oppRating:
            teamRoster.find(
              (team) =>
                normalizeCupClubName(team.club_name) ===
                normalizeCupClubName(match.away)
            )?.ovr ?? 75,
          requiresWinner: true,
        });
        let homeScore = result.homeScore;
        let awayScore = result.awayScore;
        const winner =
          match.winner ??
          (result.winner === "away" ? match.away : match.home);

        if (
          !result.penalties &&
          ((winner === match.home && homeScore < awayScore) ||
            (winner === match.away && awayScore < homeScore))
        ) {
          if (winner === match.home) homeScore = awayScore + 1;
          else awayScore = homeScore + 1;
        }

        changed = true;
        options.onMatchSimulated?.();
        settledMatches.push({
          ...match,
          winner,
          score: formatScoreWithPenalties(
            `${homeScore}-${awayScore}`,
            result.penalties
          ),
        });
        yield;
      }

      if (changed) {
        saveCupDraw(competitionId, round.round, seasonYear, settledMatches);
      }
    }
  }
}

export function settleCupMatchesBeforeDate(
  currentDate: string,
  seasonYear = getSeasonStartYear(currentDate),
  domesticTeamCount = 18,
  domesticCupName = "Domestic Cup",
  teamRoster: CupDrawTeamRosterEntry[] = [],
  options: {
    signal?: AbortSignal;
    onMatchSimulated?: () => void;
  } = {}
): void {
  for (const _step of settleCupMatchesBeforeDateSteps(
    currentDate,
    seasonYear,
    domesticTeamCount,
    domesticCupName,
    teamRoster,
    options
  )) {
    // Keep existing callers synchronous.
  }
}

async function settleCupMatchesBeforeDateInBatches(
  currentDate: string,
  seasonYear: number,
  domesticTeamCount: number,
  domesticCupName: string,
  teamRoster: CupDrawTeamRosterEntry[],
  options: {
    signal: AbortSignal;
    onMatchSimulated: () => void;
    onProgress: (simulatedMatches: number) => void;
  }
): Promise<void> {
  let processedMatches = 0;
  for (const _step of settleCupMatchesBeforeDateSteps(
    currentDate,
    seasonYear,
    domesticTeamCount,
    domesticCupName,
    teamRoster,
    options
  )) {
    processedMatches += 1;
    if (processedMatches % 24 !== 0) continue;
    options.onProgress(processedMatches);
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    if (options.signal.aborted) return;
  }
  options.onProgress(processedMatches);
}

export function simulateCupDrawsThroughDate(
  events: readonly CupDrawCalendarEvent[],
  targetDate: string,
  domesticTeamRoster: CupDrawTeamRosterEntry[],
  europeanTeamRoster: CupDrawTeamRosterEntry[]
): void {
  const domesticCupName =
    events.find((event) => event.competitionId === "domestic_cup")?.cupName ??
    "Domestic Cup";
  const fullRoster = [...domesticTeamRoster, ...europeanTeamRoster];

  for (const event of [...events]
    .filter((candidate) => candidate.date <= targetDate)
    .sort((first, second) => first.date.localeCompare(second.date))) {
    settleCupMatchesBeforeDate(
      event.date,
      event.seasonYear,
      domesticTeamRoster.length,
      domesticCupName,
      fullRoster
    );

    if (isCupDrawCompleted(event)) continue;

    const roster =
      event.competitionId === "ucl_qualifying"
        ? europeanTeamRoster
        : domesticTeamRoster;
    if (!performCupDraw(event, roster)?.length) {
      throw new Error(
        `Could not draw ${event.cupName} ${event.roundName} for ${event.seasonYear}.`
      );
    }
  }

  const seasonYear = events[0]?.seasonYear ?? getSeasonStartYear(targetDate);
  settleCupMatchesBeforeDate(
    shiftCupScheduleDate(targetDate, 1),
    seasonYear,
    domesticTeamRoster.length,
    domesticCupName,
    fullRoster
  );
}

export async function simulateCupDrawsThroughDateInBatches(
  events: readonly CupDrawCalendarEvent[],
  targetDate: string,
  domesticTeamRoster: CupDrawTeamRosterEntry[],
  europeanTeamRoster: CupDrawTeamRosterEntry[],
  options: {
    signal: AbortSignal;
    onProgress: (
      completedEvents: number,
      totalEvents: number,
      simulatedMatches: number
    ) => void;
  }
): Promise<number> {
  const domesticCupName =
    events.find((event) => event.competitionId === "domestic_cup")?.cupName ??
    "Domestic Cup";
  const fullRoster = [...domesticTeamRoster, ...europeanTeamRoster];
  const scheduledEvents = [...events]
    .filter((event) => event.date <= targetDate)
    .sort((first, second) => first.date.localeCompare(second.date));
  let simulatedMatches = 0;
  let completedEvents = 0;
  const countMatch = () => {
    simulatedMatches += 1;
  };
  const publishMatchProgress = () =>
    options.onProgress(
      completedEvents,
      scheduledEvents.length,
      simulatedMatches
    );

  for (let index = 0; index < scheduledEvents.length; index += 1) {
    if (options.signal.aborted) break;
    const event = scheduledEvents[index];
    completedEvents = index;
    await settleCupMatchesBeforeDateInBatches(
      event.date,
      event.seasonYear,
      domesticTeamRoster.length,
      domesticCupName,
      fullRoster,
      {
        signal: options.signal,
        onMatchSimulated: countMatch,
        onProgress: publishMatchProgress,
      }
    );
    if (options.signal.aborted) break;

    if (!isCupDrawCompleted(event)) {
      const roster =
        event.competitionId === "ucl_qualifying"
          ? europeanTeamRoster
          : domesticTeamRoster;
      if (!performCupDraw(event, roster)?.length) {
        throw new Error(
          `Could not draw ${event.cupName} ${event.roundName} for ${event.seasonYear}.`
        );
      }
    }

    completedEvents = index + 1;
    publishMatchProgress();
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }

  if (!options.signal.aborted) {
    const seasonYear =
      scheduledEvents[0]?.seasonYear ?? getSeasonStartYear(targetDate);
    await settleCupMatchesBeforeDateInBatches(
      shiftCupScheduleDate(targetDate, 1),
      seasonYear,
      domesticTeamRoster.length,
      domesticCupName,
      fullRoster,
      {
        signal: options.signal,
        onMatchSimulated: countMatch,
        onProgress: publishMatchProgress,
      }
    );
  }
  publishMatchProgress();
  return simulatedMatches;
}

export function clearStoredCupDraws(): void {
  cupDrawCache.clear();
  try {
    clearCareerSaveItem(CUP_DRAW_STORAGE_KEY);
    clearCareerSaveItem(PREVIOUS_CUP_DRAW_STORAGE_KEY);
    clearCareerSaveItem(LEGACY_CUP_DRAW_STORAGE_KEY);
    clearCareerSaveItem(OLDER_CUP_DRAW_STORAGE_KEY);
    clearCareerSaveItem(OLDEST_CUP_DRAW_STORAGE_KEY);
    clearCareerSaveItem(DOMESTIC_CUP_DRAW_MIGRATION_KEY);
    clearCareerSaveItem(DOMESTIC_CUP_AGGREGATE_MIGRATION_KEY);
  } catch (error) {
    console.error("Could not clear saved cup draws.", error);
  }
  notifyCupDrawUpdated();
}

const NORTH_CLUBS = new Set([
  "Burnley",
  "Blackburn Rovers",
  "Bolton Wanderers",
  "Preston North End",
  "Middlesbrough",
  "Sheffield United",
  "Sheffield Wednesday",
  "Leeds United",
  "Liverpool",
  "Everton",
  "Man City",
  "Man United",
  "Newcastle",
  "Sunderland",
  "Bradford City",
  "Barnsley",
  "Blackpool",
  "Huddersfield Town",
  "Doncaster Rovers",
  "Stockport County",
  "Wigan Athletic",
  "Accrington Stanley",
  "Chesterfield",
  "Crewe Alexandra",
  "Fleetwood Town",
  "Grimsby Town",
  "Oldham Athletic",
  "Port Vale",
  "Rochdale",
  "Rotherham United",
  "Salford City",
  "Tranmere Rovers",
  "York City",
  "Wrexham",
  "Carlisle United",
  "Harrogate Town",
  "AFC Fylde",
  "Halifax Town",
  "Barrow",
  "Forest Green Rovers",
  "Hartlepool United",
  "Kidderminster Harriers",
  "Solihull Moors",
  "Tamworth F.C.",
  "Boston United",
  "Scunthorpe United",
]);

/**
 * Lazy deterministic cup draw for a single round.
 * EFL Cup R1-R2 uses regional pools; later rounds use an open draw.
 */
export function drawCupRound(input: CupDrawInput): CupDrawMatch[] {
  const {
    competitionId,
    seasonYear,
    roundNumber,
    participants,
    seasonSeed,
    cityMap,
    countryMap,
  } = input;
  const config = COMPETITION_RULES_CONFIG[competitionId];
  const rules =
    competitionId === "efl_cup"
      ? EFL_CUP_RULES
      : competitionId === "fa_cup"
        ? FA_CUP_RULES
        : competitionId === "ucl_qualifying"
          ? getEuropeanQualificationRules(participants.length)
          : getDomesticCupRules("Domestic Cup", participants.length);
  const roundMeta = rules.rounds.find((r) => r.round === roundNumber);
  const neutralVenue = roundMeta?.neutralVenue ?? false;
  const isRegional = config.regional_draw_rounds.includes(roundNumber);
  const baseSeed = getCupDrawSeed(
    competitionId,
    seasonYear,
    seasonSeed,
    roundNumber
  );

  const matches: CupDrawMatch[] = [];
  const usedHomeCities = new Set<string>();
  const byeTeamSet = new Set(input.byeTeams ?? []);
  const byeTeams =
    competitionId === "fa_cup"
      ? participants.filter((club) => byeTeamSet.has(club))
      : [];
  if (
    competitionId === "fa_cup" &&
    roundNumber === 0 &&
    (participants.length !== roundMeta?.teamsInRound ||
      byeTeams.length !== 16)
  ) {
    throw new Error("FA Cup qualifying round 2 requires 48 teams and 16 seeded byes.");
  }
  if (new Set(participants).size !== participants.length) {
    throw new Error(`Cannot draw ${competitionId} round ${roundNumber} with duplicate teams.`);
  }
  const teamsToDraw =
    byeTeams.length > 0
      ? participants.filter((club) => !byeTeamSet.has(club))
      : participants;

  const pairPool = (pool: string[], zone: RegionalZone, seedOffset: number) => {
    const shuffled = seededShuffle(pool, baseSeed + seedOffset);
    for (let i = 0; i + 1 < shuffled.length; i += 2) {
      let home = shuffled[i];
      let away = shuffled[i + 1];
      if (!neutralVenue && cityMap) {
        const homeCity = cityMap[home];
        if (homeCity && usedHomeCities.has(homeCity)) {
          [home, away] = [away, home];
        }
        if (cityMap[home]) usedHomeCities.add(cityMap[home]);
      }
      matches.push({
        id: `${competitionId}-r${roundNumber}-${matches.length}`,
        roundNumber,
        home,
        away,
        zone,
        neutralVenue,
      });
    }
  };

  if (
    competitionId !== "domestic_cup" &&
    competitionId !== "ucl_qualifying" &&
    teamsToDraw.length % 2 !== 0
  ) {
    throw new Error(
      `Cannot draw ${competitionId} round ${roundNumber} with an odd number of match participants.`
    );
  }

  if (competitionId === "ucl_qualifying") {
    const seedRank = (club: string) =>
      input.seedByClub?.[club] ?? participants.indexOf(club) + 1;
    const rankOneCount =
      roundNumber === 1 ? Math.ceil(participants.length / 2) : 0;
    const firstRoundTopSeeds =
      roundNumber === 1 ? participants.slice(0, rankOneCount) : [];
    const byeClub =
      participants.length % 2 === 1
        ? [...(roundNumber === 1 ? firstRoundTopSeeds : participants)].sort(
            (first, second) =>
              seedRank(first) - seedRank(second) ||
              first.localeCompare(second)
          )[0]
        : undefined;
    const byeReason = byeClub
      ? `Odd UEFA qualifying pool (${participants.length} clubs): highest-seeded club ${byeClub} advances with an explicit bye.`
      : undefined;
    const rankOne =
      roundNumber === 1
        ? seededShuffle(
            firstRoundTopSeeds.filter((club) => club !== byeClub),
            baseSeed + 7
          )
        : [];
    const rankTwo =
      roundNumber === 1
        ? seededShuffle(
            participants
              .slice(rankOneCount)
              .filter((club) => club !== byeClub),
            baseSeed + 29
          )
        : [];
    const allPairCandidates =
      roundNumber === 1
        ? rankOne
        : seededShuffle(
            participants.filter((club) => club !== byeClub),
            baseSeed + 7
          );
    const pairCandidates =
      allPairCandidates;
    const usedRankTwo = new Set<number>();
    const pairs: Array<[string, string]> = [];

    const findPairs = (rankOneIndex: number): boolean => {
      if (rankOneIndex >= pairCandidates.length) return true;
      const home = pairCandidates[rankOneIndex];
      const homeCountry = countryMap?.[home];
      const candidates =
        roundNumber === 1
          ? rankTwo
          : pairCandidates.filter((_, index) => index > rankOneIndex);
      for (let rankTwoIndex = 0; rankTwoIndex < candidates.length; rankTwoIndex += 1) {
        if (usedRankTwo.has(rankTwoIndex)) continue;
        const away = candidates[rankTwoIndex];
        if (homeCountry && countryMap?.[away] === homeCountry) continue;
        usedRankTwo.add(rankTwoIndex);
        pairs.push([home, away]);
        if (
          findPairs(
            roundNumber === 1 ? rankOneIndex + 1 : rankOneIndex + 2
          )
        ) {
          return true;
        }
        pairs.pop();
        usedRankTwo.delete(rankTwoIndex);
      }
      return false;
    };

    const findPairPool = (): boolean => {
      const usedIndexes = new Set<number>();
      const matchPairPool = (): boolean => {
        const homeIndex = pairCandidates.findIndex(
          (_, index) => !usedIndexes.has(index)
        );
        if (homeIndex < 0) return true;
        const home = pairCandidates[homeIndex];
        const homeCountry = countryMap?.[home];
        for (
          let awayIndex = homeIndex + 1;
          awayIndex < pairCandidates.length;
          awayIndex += 1
        ) {
          if (usedIndexes.has(awayIndex)) continue;
          const away = pairCandidates[awayIndex];
          if (homeCountry && countryMap?.[away] === homeCountry) continue;
          usedIndexes.add(homeIndex);
          usedIndexes.add(awayIndex);
          pairs.push([home, away]);
          if (matchPairPool()) return true;
          pairs.pop();
          usedIndexes.delete(homeIndex);
          usedIndexes.delete(awayIndex);
        }
        return false;
      };
      return matchPairPool();
    };

    if (
      roundNumber === 1
        ? !findPairs(0)
        : !findPairPool()
    ) {
      throw new Error(
        "Could not create UEFA qualifying draw without same-country pairings."
      );
    }
    pairs.forEach(([home, away], index) => {
      matches.push({
        id: `${competitionId}-r${roundNumber}-${index}`,
        roundNumber,
        home,
        away,
        zone: "Open",
        neutralVenue: false,
      });
    });
    const paired = new Set(pairs.flat());
    if (byeClub) {
      matches.push({
        id: `${competitionId}-r${roundNumber}-bye-${matches.length}`,
        roundNumber,
        home: byeClub,
        away: "BYE",
        zone: "Open",
        neutralVenue: false,
        winner: byeClub,
        isBye: true,
        fallbackReason: byeReason,
      });
    }
    for (const club of pairCandidates) {
      if (paired.has(club)) continue;
      const fallbackReason =
        `${club} received an explicit bye because no valid cross-country pairing was available.`;
      console.warn(fallbackReason);
      matches.push({
        id: `${competitionId}-r${roundNumber}-bye-${matches.length}`,
        roundNumber,
        home: club,
        away: "BYE",
        zone: "Open",
        neutralVenue: false,
        winner: club,
        isBye: true,
        fallbackReason,
      });
    }
    if (byeReason) console.warn(byeReason);
  } else if (competitionId === "domestic_cup") {
    const shuffled = seededShuffle(teamsToDraw, baseSeed + 7);
    for (let i = 0; i + 1 < shuffled.length; i += 2) {
      matches.push({
        id: `${competitionId}-r${roundNumber}-${matches.length}`,
        roundNumber,
        home: shuffled[i],
        away: shuffled[i + 1],
        zone: "Open",
        neutralVenue: false,
      });
    }
    if (shuffled.length % 2 === 1) {
      const club = shuffled[shuffled.length - 1];
      matches.push({
        id: `${competitionId}-r${roundNumber}-bye-${matches.length}`,
        roundNumber,
        home: club,
        away: "BYE",
        zone: "Open",
        neutralVenue: false,
        winner: club,
        isBye: true,
      });
    }
  } else if (isRegional) {
    const northClubNames = new Set([
      ...NORTH_CLUBS,
      ...(input.northClubNames ?? []),
    ]);
    const north = teamsToDraw.filter((c) => northClubNames.has(c));
    const south = teamsToDraw.filter((c) => !northClubNames.has(c));
    if (north.length % 2 === 1 && south.length % 2 === 1) {
      south.push(north.pop()!);
    }
    pairPool(north, "North", 11);
    pairPool(south, "South", 29);
  } else {
    pairPool(teamsToDraw, "Open", 7);
  }

  byeTeams.forEach((club, index) => {
    matches.push({
      id: `${competitionId}-r${roundNumber}-bye-${index}`,
      roundNumber,
      home: club,
      away: "BYE",
      zone: "Open",
      neutralVenue: false,
      winner: club,
      isBye: true,
    });
  });

  return matches;
}
