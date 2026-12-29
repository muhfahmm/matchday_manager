import {
  COMPETITION_RULES_CONFIG,
  EFL_CUP_RULES,
  FA_CUP_RULES,
  getDomesticCupRules,
  getEuropeanQualificationRules,
  isEuropeanQualificationCupId,
  type CupCompetitionId,
  type EuropeanQualificationCupId,
} from "../../../../competitionLogic/england/rulesLogic";
import type { FixtureItem } from "../fixtures/fixturesData";
import { simulateSkippedMatch } from "../fixtures/skipMatchSim";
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
import {
  isSingleDivisionAssociation,
  isValidEuropeanClubName,
  normalizeEuropeanClubName,
  getEuropeanAssociationProfile,
} from "../../../../competitionLogic/europe/europeanSlotsLogic";
import {
  getUclEntryRound,
  type UclEntryRound,
} from "../../../../competitionLogic/europe/europeanAccessList";

export type RegionalZone = "North" | "South" | "Open";

export interface CupDrawMatch {
  id: string;
  roundNumber: number;
  home: string;
  away: string;
  zone: RegionalZone;
  neutralVenue: boolean;
  winner?: string;
  score?: string;
  firstLegScore?: string;
  secondLegScore?: string;
  secondLegPenalties?: { home: number; away: number };
  isBye?: boolean;
  stage?: "QUALIFYING_PLAYOFF";
}

export interface CupDrawInput {
  competitionId: CupCompetitionId;
  roundNumber: number;
  participants: string[];
  seasonSeed: number;
  cityMap?: Record<string, string>;
  countryMap?: Record<string, string>;
  byeTeams?: string[];
  northClubNames?: string[];
  stage?: "QUALIFYING_PLAYOFF";
}

export interface CupDrawCalendarEvent {
  id: string;
  date: string;
  competitionId: CupCompetitionId;
  cupName: string;
  roundNumber: number;
  roundName: string;
  stage?: "QUALIFYING_PLAYOFF";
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
  europeanQualificationCompetition?: EuropeanCompetitionId;
  europeanQualificationStage?: "league_phase" | "playoff" | "qualifying";
  europeanSeasonOrder?: number;
  europeanQualificationEntryRound?: UclEntryRound;
}

export interface CupScheduleSelection {
  competitionId: CupCompetitionId;
  roundNumber: number;
  matchId: string;
}

export type DrawAutoSkipCompetitionId =
  | CupCompetitionId
  | `european_${EuropeanCompetitionId}`;

const CUP_DRAW_STORAGE_KEY = "matchday_cup_draw_v5";
const PREVIOUS_CUP_DRAW_STORAGE_KEY = "matchday_cup_draw_v4";
const LEGACY_CUP_DRAW_STORAGE_KEY = "matchday_cup_draw_v3";
const OLDER_CUP_DRAW_STORAGE_KEY = "matchday_cup_draw_v2";
const OLDEST_CUP_DRAW_STORAGE_KEY = "matchday_cup_draw";
const CUP_DRAW_AUTO_SKIP_STORAGE_KEY = "matchday_cup_draw_auto_skip";
const DOMESTIC_CUP_DRAW_MIGRATION_KEY =
  "matchday_cup_draw_domestic_odd_bye_v3";
const DOMESTIC_CUP_AGGREGATE_MIGRATION_KEY =
  "matchday_cup_draw_domestic_aggregate_v1";
const CUP_SINGLE_LEG_PENALTY_MIGRATION_KEY =
  "matchday_cup_draw_single_leg_penalties_v1";
const cupDrawCache = new Map<string, CupDrawMatch[]>();
export const CUP_DRAW_UPDATED_EVENT = "matchday-cup-draw-updated";
export const CUP_DRAW_AUTO_SKIP_UPDATED_EVENT =
  "matchday-cup-draw-auto-skip-updated";

export function getCupDrawAutoSkipCompetitions(): DrawAutoSkipCompetitionId[] {
  try {
    const saved = sessionStorage.getItem(CUP_DRAW_AUTO_SKIP_STORAGE_KEY);
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      throw new Error("Saved cup draw preferences must be an array.");
    }
    return parsed.filter(
      (competitionId): competitionId is DrawAutoSkipCompetitionId =>
        competitionId === "fa_cup" ||
        competitionId === "efl_cup" ||
        competitionId === "domestic_cup" ||
        competitionId === "ucl_qualifying" ||
        competitionId === "uel_qualifying" ||
        competitionId === "uecl_qualifying" ||
        competitionId === "european_ucl" ||
        competitionId === "european_uel" ||
        competitionId === "european_uecl"
    );
  } catch (error) {
    console.error("Could not load cup draw preferences.", error);
    return [];
  }
}

export function getQualificationCompetitionId(
  competition: EuropeanCompetitionId
): EuropeanQualificationCupId {
  switch (competition) {
    case "ucl":
      return "ucl_qualifying";
    case "uel":
      return "uel_qualifying";
    case "uecl":
      return "uecl_qualifying";
  }
}

export function isCupDrawAutoSkipEnabled(
  competitionId: CupCompetitionId
): boolean {
  const preferences = getCupDrawAutoSkipCompetitions();
  if (preferences.includes(competitionId)) return true;
  if (!isEuropeanQualificationCupId(competitionId)) return false;
  const preferenceId =
    competitionId === "ucl_qualifying"
      ? "european_ucl"
      : competitionId === "uel_qualifying"
        ? "european_uel"
        : "european_uecl";
  return preferences.includes(preferenceId);
}

export function setCupDrawAutoSkipCompetitions(
  competitionIds: DrawAutoSkipCompetitionId[]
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
  window.dispatchEvent(new Event(CUP_DRAW_UPDATED_EVENT));
}

function loadCupDraws(): Record<string, CupDrawMatch[]> {
  try {
    const current = sessionStorage.getItem(CUP_DRAW_STORAGE_KEY);
    if (current) {
      const draws = JSON.parse(current) as Record<string, CupDrawMatch[]>;
      if (
        !sessionStorage.getItem(DOMESTIC_CUP_DRAW_MIGRATION_KEY)
      ) {
        for (const key of Object.keys(draws)) {
          if (key.startsWith("domestic_cup-r")) {
            delete draws[key];
            cupDrawCache.delete(key);
          }
        }
        sessionStorage.setItem(
          DOMESTIC_CUP_DRAW_MIGRATION_KEY,
          "cleared-invalid-odd-team-draws"
        );
        sessionStorage.setItem(CUP_DRAW_STORAGE_KEY, JSON.stringify(draws));
      }
      if (
        !sessionStorage.getItem(DOMESTIC_CUP_AGGREGATE_MIGRATION_KEY)
      ) {
        let changed = false;
        for (const [key, matches] of Object.entries(draws)) {
          if (!key.startsWith("domestic_cup-r")) continue;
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
        sessionStorage.setItem(
          DOMESTIC_CUP_AGGREGATE_MIGRATION_KEY,
          "resolved-existing-aggregate-ties"
        );
        if (changed) {
          sessionStorage.setItem(CUP_DRAW_STORAGE_KEY, JSON.stringify(draws));
        }
      }
      if (!sessionStorage.getItem(CUP_SINGLE_LEG_PENALTY_MIGRATION_KEY)) {
        let changed = false;
        for (const [key, matches] of Object.entries(draws)) {
          const roundId =
            /^(efl_cup|fa_cup|domestic_cup)-r(-?\d+)$/.exec(key);
          if (!roundId) continue;
          const competitionId = roundId[1] as CupCompetitionId;
          const roundNumber = Number(roundId[2]);
          const resolvedMatches = matches.map((match) =>
            resolveCupSingleLegMatch(
              competitionId,
              roundNumber,
              match
            )
          );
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
        sessionStorage.setItem(
          CUP_SINGLE_LEG_PENALTY_MIGRATION_KEY,
          "resolved-existing-single-leg-cup-draws"
        );
        if (changed) {
          sessionStorage.setItem(CUP_DRAW_STORAGE_KEY, JSON.stringify(draws));
        }
      }
      return draws;
    }

    const previous = sessionStorage.getItem(PREVIOUS_CUP_DRAW_STORAGE_KEY);
    if (!previous) return {};

    const oldDraws = JSON.parse(previous) as Record<string, CupDrawMatch[]>;
    // The FA Cup entrant path changed; only existing EFL Cup draws are reusable.
    const migratedDraws = Object.fromEntries(
      Object.entries(oldDraws).filter(([key]) => key.startsWith("efl_cup-r"))
    ) as Record<string, CupDrawMatch[]>;
    sessionStorage.setItem(CUP_DRAW_STORAGE_KEY, JSON.stringify(migratedDraws));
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
  fixedMatchDates: readonly string[] = [],
  includeUelQualification = false,
  includeUeclQualification = false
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
    const qualificationCompetitionId = isEuropeanQualificationCupId(competitionId)
      ? competitionId
      : undefined;
    const rules =
      competitionId === "efl_cup"
        ? EFL_CUP_RULES
        : competitionId === "fa_cup"
          ? FA_CUP_RULES
          : qualificationCompetitionId
            ? getEuropeanQualificationRules(participantCount, qualificationCompetitionId)
            : getDomesticCupRules(domesticCupName ?? "Domestic Cup", participantCount);
    return rules.rounds.map(({ round: roundNumber, name: roundName }) => ({
      id: `${competitionId}-draw-r${roundNumber}`,
      date: getCupRoundDrawDate(competitionId, roundNumber, seasonYear),
      competitionId,
      cupName:
        competitionId === "efl_cup"
          ? "Carabao Cup"
          : competitionId === "fa_cup"
            ? "FA Cup"
            : isEuropeanQualificationCupId(competitionId)
              ? getQualificationCupName(competitionId)
              : domesticCupName ?? "Domestic Cup",
      roundNumber,
      roundName,
      ...(qualificationCompetitionId
        ? { stage: "QUALIFYING_PLAYOFF" as const }
        : {}),
    }));
  };

  const events = [
    ...(includesEflCup ? getCupEvents("efl_cup") : []),
    ...(includesFaCup ? getCupEvents("fa_cup") : []),
    ...(domesticCupName ? getCupEvents("domestic_cup") : []),
    ...(includeUclQualification ? getCupEvents("ucl_qualifying") : []),
    ...(includeUelQualification ? getCupEvents("uel_qualifying") : []),
    ...(includeUeclQualification ? getCupEvents("uecl_qualifying") : []),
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

export function getQualificationCupName(
  competitionId: EuropeanQualificationCupId
): string {
  return competitionId === "ucl_qualifying"
    ? "UEFA Champions League Qualification"
    : competitionId === "uel_qualifying"
      ? "UEFA Europa League Qualification"
      : "UEFA Conference League Qualification";
}

/** Semua peserta kualifikasi UCL beserta ronde tempat mereka masuk. */
export function getUclQualifyingEntrants(
  teamRoster: CupDrawTeamRosterEntry[]
): { club: string; entryRound: UclEntryRound }[] {
  const teamsByCountry = new Map<string, CupDrawTeamRosterEntry[]>();
  for (const team of teamRoster) {
    if (
      !isSingleDivisionAssociation(team.country) ||
      team.country === "Russia" ||
      team.country === "Liechtenstein" ||
      team.tier !== 1 ||
      !isValidEuropeanClubName(team.club_name)
    ) {
      continue;
    }
    const countryTeams = teamsByCountry.get(team.country) ?? [];
    countryTeams.push(team);
    teamsByCountry.set(team.country, countryTeams);
  }

  const rankOne: string[] = [];
  const savedCountries = new Set<string>();
  for (const team of teamRoster) {
    if (
      team.europeanQualificationCompetition === "ucl" &&
      (team.europeanQualificationStage === "qualifying" ||
        team.europeanQualificationStage === "playoff")
    ) {
      savedCountries.add(team.country);
    }
  }
  for (const teams of teamsByCountry.values()) {
    const country = teams[0]?.country;
    if (country && savedCountries.has(country)) continue;
    const ranked = [...teams].sort(
      (a, b) => b.ovr - a.ovr || a.club_name.localeCompare(b.club_name)
    );
    if (ranked.length > 0) rankOne.push(ranked[0].club_name);
  }
  const savedQualifiers = teamRoster
    .filter(
      (team) =>
        team.europeanQualificationCompetition === "ucl" &&
        (team.europeanQualificationStage === "qualifying" ||
          team.europeanQualificationStage === "playoff") &&
        isValidEuropeanClubName(team.club_name)
    )
    .map((team) => team.club_name);
  const clubs = Array.from(
    new Map(
      [...savedQualifiers, ...rankOne].map((club) => [
        normalizeCupClubName(club),
        club,
      ])
    ).values()
  );
  const teamByKey = new Map(
    teamRoster.map((team) => [normalizeCupClubName(team.club_name), team])
  );
  return clubs.map((club) => {
    const team = teamByKey.get(normalizeCupClubName(club));
    const rank =
      getEuropeanAssociationProfile(team?.country)?.coefficientRank ??
      Number.MAX_SAFE_INTEGER;
    return {
      club,
      entryRound:
        team?.europeanQualificationEntryRound ??
        getUclEntryRound(team?.country ?? "", rank, 0),
    };
  });
}

export function getCupRoundParticipants(
  competitionId: CupCompetitionId,
  roundNumber: number,
  teamRoster: CupDrawTeamRosterEntry[]
): string[] {
  if (isEuropeanQualificationCupId(competitionId)) {
    const previousWinners = (): string[] | undefined => {
      const matches = getStoredCupDraw(competitionId, roundNumber - 1);
      if (
        matches.length === 0 ||
        !matches.every((match) => Boolean(match.winner))
      ) {
        return undefined;
      }
      return Array.from(new Set(matches.map((match) => match.winner!)));
    };

    if (competitionId !== "ucl_qualifying") {
      if (roundNumber > 1) return previousWinners() ?? [];
      const europeanCompetition =
        competitionId === "uel_qualifying" ? "uel" : "uecl";
      const qualifiers = teamRoster
        .filter(
          (team) =>
            team.europeanQualificationCompetition === europeanCompetition &&
            (team.europeanQualificationStage === "qualifying" ||
              team.europeanQualificationStage === "playoff") &&
            isValidEuropeanClubName(team.club_name)
        )
        .map((team) => team.club_name);
      return Array.from(
        new Map(
          qualifiers.map((club) => [normalizeEuropeanClubName(club), club])
        ).values()
      );
    }

    const entrants = getUclQualifyingEntrants(teamRoster);
    const joining = entrants
      .filter((entrant) => entrant.entryRound === roundNumber)
      .map((entrant) => entrant.club);
    if (!entrants.some((entrant) => entrant.entryRound < roundNumber)) {
      return joining;
    }
    const winners = previousWinners();
    if (!winners) return [];
    return Array.from(new Set([...winners, ...joining]));
  }
  if (competitionId === "domestic_cup") {
    const domesticCountry =
      teamRoster.find((team) => team.country !== "England")?.country;
    const previousRoundMatches =
      roundNumber > 1
        ? getStoredCupDraw("domestic_cup", roundNumber - 1)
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
      ? getStoredCupDraw(competitionId, previousRoundNumber)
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
  return getStoredCupDraw(event.competitionId, event.roundNumber).length > 0;
}

export function prepareCupRoundParticipants(
  competitionId: CupCompetitionId,
  roundNumber: number,
  teamRoster: CupDrawTeamRosterEntry[]
): string[] {
  return getCupRoundParticipants(competitionId, roundNumber, teamRoster);
}

export function getCupRoundDrawOptions(
  competitionId: CupCompetitionId,
  roundNumber: number,
  teamRoster: CupDrawTeamRosterEntry[]
): Pick<
  CupDrawInput,
  "byeTeams" | "cityMap" | "countryMap" | "northClubNames"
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
  const countryMap = Object.fromEntries(
    teamRoster.map((team) => [team.club_name, team.country])
  );
  const northClubNames = teamRoster
    .filter(
      (team) =>
        team.country === "England" &&
        team.league === "National League North"
    )
    .map((team) => team.club_name);

  return { byeTeams, cityMap, countryMap, northClubNames };
}

export function performCupDraw(
  event: CupDrawCalendarEvent,
  teamRoster: CupDrawTeamRosterEntry[]
): CupDrawMatch[] | null {
  const participants = prepareCupRoundParticipants(
    event.competitionId,
    event.roundNumber,
    teamRoster
  );
  if (
    participants.length === 0 ||
    (participants.length < 2 &&
      !isEuropeanQualificationCupId(event.competitionId))
  ) {
    return null;
  }

  const drawn = drawCupRound({
    competitionId: event.competitionId,
    roundNumber: event.roundNumber,
    participants,
    seasonSeed: Number(event.date.replace(/-/g, "")),
    stage: event.stage,
    ...getCupRoundDrawOptions(
      event.competitionId,
      event.roundNumber,
      teamRoster
    ),
  });
  if (drawn.length === 0) return null;
  saveCupDraw(event.competitionId, event.roundNumber, drawn);
  return drawn;
}

export function saveCupDraw(
  competitionId: CupCompetitionId,
  roundNumber: number,
  matches: CupDrawMatch[]
): void {
  const storageKey = `${competitionId}-r${roundNumber}`;
  const draws = loadCupDraws();

  for (const [key, cachedMatches] of cupDrawCache) {
    draws[key] = cachedMatches;
  }

  for (const key of Object.keys(draws)) {
    const storedRound = new RegExp(`^${competitionId}-r(-?\\d+)$`).exec(key);
    if (storedRound && Number(storedRound[1]) > roundNumber) {
      delete draws[key];
      cupDrawCache.delete(key);
    }
  }

  draws[storageKey] = matches;
  cupDrawCache.set(storageKey, matches);

  try {
    sessionStorage.setItem(CUP_DRAW_STORAGE_KEY, JSON.stringify(draws));
  } catch (error) {
    console.error("Could not persist cup draw; keeping it for this session.", error);
  }
  notifyCupDrawUpdated();
}

export function clearCupDraws(competitionId: CupCompetitionId): void {
  const draws = loadCupDraws();
  for (const key of Object.keys(draws)) {
    if (!new RegExp(`^${competitionId}-r-?\\d+$`).test(key)) continue;
    delete draws[key];
    cupDrawCache.delete(key);
  }
  try {
    sessionStorage.setItem(CUP_DRAW_STORAGE_KEY, JSON.stringify(draws));
  } catch (error) {
    console.error("Could not clear stored cup draws.", error);
    throw new Error(`Could not clear stored draws for ${competitionId}.`);
  }
  notifyCupDrawUpdated();
}

export function getStoredCupDraw(
  competitionId: CupCompetitionId,
  roundNumber: number
): CupDrawMatch[] {
  const key = `${competitionId}-r${roundNumber}`;
  const cachedMatches = cupDrawCache.get(key);
  if (cachedMatches) return cachedMatches;

  const matches = loadCupDraws()[key];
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

export function resolveCupSingleLegMatch(
  competitionId: CupCompetitionId,
  roundNumber: number,
  match: CupDrawMatch,
  suppliedPenalties?: { home: number; away: number }
): CupDrawMatch {
  if (
    match.isBye ||
    getCupRoundLegCount(competitionId, roundNumber) !== 1 ||
    !match.score
  ) {
    return match;
  }
  const scoreMatch = /^(\d+)-(\d+)(?: \((\d+)-(\d+)p\))?$/.exec(
    match.score
  );
  if (!scoreMatch || scoreMatch[1] !== scoreMatch[2]) return match;
  const penalties =
    suppliedPenalties ??
    (scoreMatch[3] && scoreMatch[4]
      ? { home: Number(scoreMatch[3]), away: Number(scoreMatch[4]) }
      : simulateAggregatePenalties(`${match.id}-${match.score}`));
  return {
    ...match,
    winner: penalties.home > penalties.away ? match.home : match.away,
    score: `${scoreMatch[1]}-${scoreMatch[2]} (${penalties.home}-${penalties.away}p)`,
  };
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
  winner: string,
  score: string,
  penalties?: { home: number; away: number }
): CupMatchCompletion | undefined {
  const matchId = /^(efl_cup|fa_cup|domestic_cup|(?:ucl|uel|uecl)_qualifying)-r(-?\d+)-\d+(?:-leg([12]))?$/.exec(
    fixtureId
  );
  if (!matchId) return undefined;

  const competitionId = matchId[1] as CupCompetitionId;
  const roundNumber = Number(matchId[2]);
  const matches = [...getStoredCupDraw(competitionId, roundNumber)];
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
    saveCupDraw(competitionId, roundNumber, matches);
    return resolvedMatch.winner && resolvedMatch.score
      ? { winner: resolvedMatch.winner, score: resolvedMatch.score }
      : undefined;
  }

  matches[matchIndex] = resolveCupSingleLegMatch(
    competitionId,
    roundNumber,
    { ...match, winner, score },
    penalties
  );
  saveCupDraw(competitionId, roundNumber, matches);
  const resolvedMatch = matches[matchIndex];
  return resolvedMatch.winner && resolvedMatch.score
    ? { winner: resolvedMatch.winner, score: resolvedMatch.score }
    : undefined;
}

export function settleCupMatchesBeforeDate(
  currentDate: string,
  seasonYear = getSeasonStartYear(currentDate),
  domesticTeamCount = 18,
  domesticCupName = "Domestic Cup"
): void {
  const competitions: CupCompetitionId[] = [
    "efl_cup",
    "fa_cup",
    "domestic_cup",
    "ucl_qualifying",
    "uel_qualifying",
    "uecl_qualifying",
  ];

  for (const competitionId of competitions) {
    const rules =
      competitionId === "efl_cup"
        ? EFL_CUP_RULES
        : competitionId === "fa_cup"
          ? FA_CUP_RULES
          : isEuropeanQualificationCupId(competitionId)
            ? getEuropeanQualificationRules(58, competitionId)
            : getDomesticCupRules(domesticCupName, domesticTeamCount);
    for (const round of rules.rounds) {
      const matches = getStoredCupDraw(competitionId, round.round);
      if (round.legs === 2) {
        matches.forEach((match, matchIndex) => {
          if (match.isBye) return;

          for (const leg of [1, 2] as const) {
            const latestMatch =
              getStoredCupDraw(competitionId, round.round)[matchIndex];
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
                    : isEuropeanQualificationCupId(competitionId)
                      ? getQualificationCupName(competitionId)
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
              saveSeed: `${competitionId}-${fixtureId}`,
            });
            recordStoredCupDrawWinner(
              fixtureId,
              result.winner === "away" ? away : home,
              `${result.homeScore}-${result.awayScore}`,
              result.penalties
            );
          }
        });
        continue;
      }

      let changed = false;

      const settledMatches = matches.map((match, matchIndex) => {
        if (match.isBye) return match;
        const date = getCupMatchFixtureDate(
          competitionId,
          round.round,
          matchIndex,
          1,
          seasonYear
        );
        if (date >= currentDate || (match.winner && match.score)) return match;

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
                : isEuropeanQualificationCupId(competitionId)
                  ? getQualificationCupName(competitionId)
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
          saveSeed: `${competitionId}-${match.id}`,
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
        return {
          ...match,
          winner,
          score: `${homeScore}-${awayScore}`,
        };
      });

      if (changed) saveCupDraw(competitionId, round.round, settledMatches);
    }
  }
}

export function clearStoredCupDraws(): void {
  cupDrawCache.clear();
  try {
    sessionStorage.removeItem(CUP_DRAW_STORAGE_KEY);
    sessionStorage.removeItem(PREVIOUS_CUP_DRAW_STORAGE_KEY);
    sessionStorage.removeItem(LEGACY_CUP_DRAW_STORAGE_KEY);
    sessionStorage.removeItem(OLDER_CUP_DRAW_STORAGE_KEY);
    sessionStorage.removeItem(OLDEST_CUP_DRAW_STORAGE_KEY);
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

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed || 1;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Lazy deterministic cup draw for a single round.
 * EFL Cup R1-R2 uses regional pools; later rounds use an open draw.
 */
export function drawCupRound(input: CupDrawInput): CupDrawMatch[] {
  const {
    competitionId,
    roundNumber,
    participants,
    seasonSeed,
    cityMap,
    countryMap,
    stage,
  } = input;
  if (
    isEuropeanQualificationCupId(competitionId) !==
    (stage === "QUALIFYING_PLAYOFF")
  ) {
    throw new Error(
      `Invalid draw stage for ${competitionId}; European qualifiers require QUALIFYING_PLAYOFF.`
    );
  }
  const config = COMPETITION_RULES_CONFIG[competitionId];
  const rules =
    competitionId === "efl_cup"
      ? EFL_CUP_RULES
      : competitionId === "fa_cup"
        ? FA_CUP_RULES
        : isEuropeanQualificationCupId(competitionId)
          ? getEuropeanQualificationRules(participants.length, competitionId)
          : getDomesticCupRules("Domestic Cup", participants.length);
  const roundMeta = rules.rounds.find((r) => r.round === roundNumber);
  const neutralVenue = roundMeta?.neutralVenue ?? false;
  const isRegional = config.regional_draw_rounds.includes(roundNumber);
  const baseSeed = hashString(`${seasonSeed}-${competitionId}-${roundNumber}`);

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
    !isEuropeanQualificationCupId(competitionId) &&
    teamsToDraw.length % 2 !== 0
  ) {
    throw new Error(
      `Cannot draw ${competitionId} round ${roundNumber} with an odd number of match participants.`
    );
  }

  if (isEuropeanQualificationCupId(competitionId)) {
    const rankOne =
      roundNumber === 1
        ? seededShuffle(
            participants.slice(0, participants.length / 2),
            baseSeed + 7
          )
        : [];
    const rankTwo =
      roundNumber === 1
        ? seededShuffle(
            participants.slice(participants.length / 2),
            baseSeed + 29
          )
        : [];
    const allPairCandidates =
      roundNumber === 1
          ? rankOne
          : seededShuffle(participants, baseSeed + 7);
    const byeClub =
      roundNumber === 1 && rankTwo.length > rankOne.length
        ? rankTwo[rankTwo.length - 1]
        : roundNumber > 1 && allPairCandidates.length % 2 === 1
          ? allPairCandidates[allPairCandidates.length - 1]
          : undefined;
    const rankTwoCandidates =
      roundNumber === 1 && byeClub ? rankTwo.slice(0, -1) : rankTwo;
    const pairCandidates =
      byeClub
        ? allPairCandidates.filter((club) => club !== byeClub)
        : allPairCandidates;
    const usedRankTwo = new Set<number>();
    const pairs: Array<[string, string]> = [];

    const findPairs = (
      rankOneIndex: number,
      avoidSameCountry: boolean
    ): boolean => {
      if (rankOneIndex >= pairCandidates.length) return true;
      const home = pairCandidates[rankOneIndex];
      const homeCountry = countryMap?.[home];
      const candidates =
        roundNumber === 1
          ? rankTwoCandidates
          : pairCandidates.filter((_, index) => index > rankOneIndex);
      for (let rankTwoIndex = 0; rankTwoIndex < candidates.length; rankTwoIndex += 1) {
        if (usedRankTwo.has(rankTwoIndex)) continue;
        const away = candidates[rankTwoIndex];
        if (
          avoidSameCountry &&
          homeCountry &&
          countryMap?.[away] === homeCountry
        ) {
          continue;
        }
        usedRankTwo.add(rankTwoIndex);
        pairs.push([home, away]);
        if (
          findPairs(
            roundNumber === 1 ? rankOneIndex + 1 : rankOneIndex + 2,
            avoidSameCountry
          )
        ) {
          return true;
        }
        pairs.pop();
        usedRankTwo.delete(rankTwoIndex);
      }
      return false;
    };

    const findPairPool = (avoidSameCountry: boolean): boolean => {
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
          if (
            avoidSameCountry &&
            homeCountry &&
            countryMap?.[away] === homeCountry
          ) {
            continue;
          }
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

    const hasValidPairing =
      roundNumber === 1
        ? findPairs(0, true) || findPairs(0, false)
        : findPairPool(true) || findPairPool(false);
    if (!hasValidPairing) {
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
    for (const club of pairCandidates) {
      if (paired.has(club)) continue;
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
      });
    }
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

  return stage
    ? matches.map((match) => ({ ...match, stage }))
    : matches;
}