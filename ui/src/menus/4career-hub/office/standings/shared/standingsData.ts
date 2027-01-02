import {
  ENGLAND_DIVISIONS,
  type DivisionRules,
} from "../../../../../competitionLogic/england/rulesLogic.ts";
import { PROMOTION_RELEGATION_RULES } from "../../../../../competitionLogic/england/promotionRelegationRules.ts";
import {
  getEuropeanAssociationProfile,
  type EuropeanCompetition,
} from "../../../../../competitionLogic/europe/europeanSlotsLogic.ts";
import { dispatchCareerEvent } from "../../../careerEventBatch.ts";

export interface StandingRow {
  pos: number;
  club: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  pts: number;
  form?: ("W" | "D" | "L")[];
  zone?:
    | "ucl"
    | "ucl_playoff"
    | "ucl_qualifying"
    | "uel"
    | "uel_qualifying"
    | "uecl"
    | "uecl_playoff"
    | "uecl_qualifying"
    | "promotion"
    | "promotion_playoff"
    | "relegation";
}

export interface ContinentalCompetitionTeam {
  club_name: string;
  ucl: boolean;
  uel: boolean;
  uecl: boolean;
}

export interface BracketMatch {
  id: string;
  home: string;
  away: string;
  isBye?: boolean;
  score?: string;
  date?: string;
  secondLegDate?: string;
  firstLegScore?: string;
  secondLegScore?: string;
  winner?: string;
}

export interface BracketRound {
  name: string;
  matches: BracketMatch[];
}

export interface DomesticCupLeagueEntry {
  country: string;
  league: string;
  cup_competitions?: string;
}

export function hasSecondDivision(
  teams: readonly { country: string; tier: number }[],
  country: string
): boolean {
  return teams.some((team) => team.country === country && team.tier === 2);
}

export function getDomesticCupNamesForLeague(
  teams: readonly DomesticCupLeagueEntry[],
  country: string,
  league: string,
  fallbackCupCompetitions?: string
): string[] {
  const countryCupCompetitions = teams.find(
    (team) =>
      team.country === country &&
      team.league === league &&
      Boolean(team.cup_competitions)
  )?.cup_competitions;
  const rawCupCompetitions =
    countryCupCompetitions ??
    fallbackCupCompetitions ??
    (country === "England" ? "FA Cup | Carabao Cup" : "Domestic Cup");

  return rawCupCompetitions
    .split(/[|,]/)
    .map((cupName) => cupName.trim())
    .filter(
      (cupName) =>
        cupName.length > 0 &&
        !/champions|europa|conference|continental|ucl|uel/i.test(cupName)
    );
}

interface TeamStats {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  pts: number;
  form: ("W" | "D" | "L")[];
}

const leagueStatsMap = new Map<string, TeamStats>();
const CONTINENTAL_STANDINGS_STORAGE_KEY = "matchday_continental_standings";
const CONTINENTAL_RESULTS_STORAGE_KEY = "matchday_continental_standing_results";
type ContinentalCompetitionId = "ucl" | "uel" | "uecl";

function loadContinentalStats(): Map<
  ContinentalCompetitionId,
  Map<string, TeamStats>
> {
  try {
    const raw = sessionStorage.getItem(CONTINENTAL_STANDINGS_STORAGE_KEY);
    if (!raw) return new Map();
    return new Map(
      (
        JSON.parse(raw) as [
          ContinentalCompetitionId,
          [string, TeamStats][],
        ][]
      ).map(([competition, rows]) => [competition, new Map(rows)])
    );
  } catch {
    return new Map();
  }
}

const continentalStatsMap = loadContinentalStats();
function loadRecordedContinentalResults(): Set<string> {
  try {
    return new Set(
      JSON.parse(
        sessionStorage.getItem(CONTINENTAL_RESULTS_STORAGE_KEY) ?? "[]"
      ) as string[]
    );
  } catch {
    return new Set();
  }
}

const recordedContinentalResults = loadRecordedContinentalResults();
export const LEAGUE_STANDINGS_UPDATED_EVENT = "matchday-league-standings-updated";

export function notifyLeagueStandingsUpdated(): void {
  dispatchCareerEvent(new Event(LEAGUE_STANDINGS_UPDATED_EVENT));
}

export function resetLeagueStandings(): void {
  resetLeagueTable();
  continentalStatsMap.clear();
  recordedContinentalResults.clear();
  try {
    sessionStorage.removeItem(CONTINENTAL_STANDINGS_STORAGE_KEY);
    sessionStorage.removeItem(CONTINENTAL_RESULTS_STORAGE_KEY);
  } catch {
    // Standings storage is optional.
  }
}

export function resetLeagueTable(): void {
  leagueStatsMap.clear();
}

function normalizeClubName(name: string): string {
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

export function getTeamForm(club: string): ("W" | "D" | "L")[] {
  const direct = leagueStatsMap.get(club);
  if (direct) return direct.form;
  const norm = normalizeClubName(club);
  for (const [key, val] of leagueStatsMap.entries()) {
    if (normalizeClubName(key) === norm) return val.form;
  }
  return [];
}

function ensureTeamStats(club: string): TeamStats {
  return ensureStatsInMap(leagueStatsMap, club);
}

function ensureStatsInMap(
  statsMap: Map<string, TeamStats>,
  club: string
): TeamStats {
  let s = statsMap.get(club);
  if (!s) {
    const normalizedName = normalizeClubName(club);
    for (const [existingClub, stats] of statsMap) {
      if (normalizeClubName(existingClub) === normalizedName) {
        return stats;
      }
    }
  }
  if (!s) {
    s = { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0, form: [] };
    statsMap.set(club, s);
  }
  return s;
}

export function recordLeagueMatchToStandings(
  homeClub: string,
  awayClub: string,
  homeScore: number,
  awayScore: number
): void {
  const home = ensureTeamStats(homeClub);
  const away = ensureTeamStats(awayClub);

  home.played += 1;
  away.played += 1;
  home.gf += homeScore;
  home.ga += awayScore;
  away.gf += awayScore;
  away.ga += homeScore;

  if (homeScore > awayScore) {
    home.won += 1;
    home.pts += 3;
    home.form = [...home.form, "W" as const].slice(-5);
    away.lost += 1;
    away.form = [...away.form, "L" as const].slice(-5);
  } else if (homeScore < awayScore) {
    away.won += 1;
    away.pts += 3;
    away.form = [...away.form, "W" as const].slice(-5);
    home.lost += 1;
    home.form = [...home.form, "L" as const].slice(-5);
  } else {
    home.drawn += 1;
    home.pts += 1;
    home.form = [...home.form, "D" as const].slice(-5);
    away.drawn += 1;
    away.pts += 1;
    away.form = [...away.form, "D" as const].slice(-5);
  }
}

export function recordContinentalMatchToStandings(
  competition: ContinentalCompetitionId,
  homeClub: string,
  awayClub: string,
  homeScore: number,
  awayScore: number,
  fixtureKey: string
): boolean {
  if (recordedContinentalResults.has(fixtureKey)) return false;
  let competitionStats = continentalStatsMap.get(competition);
  if (!competitionStats) {
    competitionStats = new Map();
    continentalStatsMap.set(competition, competitionStats);
  }
  const home = ensureStatsInMap(competitionStats, homeClub);
  const away = ensureStatsInMap(competitionStats, awayClub);

  home.played += 1;
  away.played += 1;
  home.gf += homeScore;
  home.ga += awayScore;
  away.gf += awayScore;
  away.ga += homeScore;

  if (homeScore > awayScore) {
    home.won += 1;
    home.pts += 3;
    home.form = [...home.form, "W" as const].slice(-5);
    away.lost += 1;
    away.form = [...away.form, "L" as const].slice(-5);
  } else if (homeScore < awayScore) {
    away.won += 1;
    away.pts += 3;
    away.form = [...away.form, "W" as const].slice(-5);
    home.lost += 1;
    home.form = [...home.form, "L" as const].slice(-5);
  } else {
    home.drawn += 1;
    home.pts += 1;
    home.form = [...home.form, "D" as const].slice(-5);
    away.drawn += 1;
    away.pts += 1;
    away.form = [...away.form, "D" as const].slice(-5);
  }

  try {
    sessionStorage.setItem(
      CONTINENTAL_STANDINGS_STORAGE_KEY,
      JSON.stringify(
        Array.from(continentalStatsMap, ([id, rows]) => [
          id,
          Array.from(rows.entries()),
        ])
      )
    );
    recordedContinentalResults.add(fixtureKey);
    sessionStorage.setItem(
      CONTINENTAL_RESULTS_STORAGE_KEY,
      JSON.stringify(Array.from(recordedContinentalResults))
    );
  } catch {
    // Standings storage is optional.
  }
  if (!recordedContinentalResults.has(fixtureKey)) {
    recordedContinentalResults.add(fixtureKey);
  }
  return true;
}

export function getLeagueStandings(
  teams: string[],
  leagueName: string,
  playoffWinnerClub?: string,
  isSingleDivision = false,
  isTopDivision = false,
  country?: string
): StandingRow[] {
  const rows = teams.map((club) => {
    const s =
      leagueStatsMap.get(club) ??
      Array.from(leagueStatsMap.entries()).find(
        ([existingClub]) =>
          normalizeClubName(existingClub) === normalizeClubName(club)
      )?.[1];
    const played = s?.played ?? 0;
    const won = s?.won ?? 0;
    const drawn = s?.drawn ?? 0;
    const lost = s?.lost ?? 0;
    const gf = s?.gf ?? 0;
    const ga = s?.ga ?? 0;
    const gd = gf - ga;
    const pts = s?.pts ?? 0;
    const form = s?.form ?? [];
    return { pos: 0, club, played, won, drawn, lost, gf, ga, gd, pts, form };
  });

  rows.sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (b.gd !== a.gd) return b.gd - a.gd;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return a.club.localeCompare(b.club);
  });

  const divisionRules: DivisionRules | undefined = Object.values(
    ENGLAND_DIVISIONS
  ).find((division) => division.name === leagueName);
  const movementRules = Object.values(PROMOTION_RELEGATION_RULES).find(
    (division) => division.name === leagueName
  );

  return rows.map((row, idx) => {
    const pos = idx + 1;
    let zone: StandingRow["zone"];
    if (leagueName === "Premier League" && divisionRules) {
      const { uclSpots, uelSpots, ueclSpots, relegationSpots } = divisionRules;
      if (uclSpots > 0 && pos <= uclSpots) zone = "ucl";
      else if (uelSpots > 0 && pos <= uclSpots + uelSpots) zone = "uel";
      else if (ueclSpots > 0 && pos <= uclSpots + uelSpots + ueclSpots) zone = "uecl";
      else if (relegationSpots > 0 && pos > rows.length - relegationSpots)
        zone = "relegation";
    } else if (movementRules) {
      if (movementRules.automaticPromotionPositions.includes(pos))
        zone = "promotion";
      else if (movementRules.playoffPositions.includes(pos))
        zone = "promotion_playoff";
      else if (
        movementRules.relegationCount > 0 &&
        pos > rows.length - movementRules.relegationCount
      )
        zone = "relegation";
    } else if (isSingleDivision) {
      const profile = getEuropeanAssociationProfile(country);
      if (profile) {
        if (pos <= profile.uclDirectSlots) {
          zone = "ucl";
        } else if (
          pos <=
          profile.uclDirectSlots + (profile.uclPlayoffSlots ?? 0)
        ) {
          zone = "ucl_playoff";
        } else if (pos <= profile.uclSlots) {
          zone = "ucl_qualifying";
        } else if (pos <= profile.uclSlots + profile.uelLeagueSlots) {
          const uelPosition = pos - profile.uclSlots;
          zone =
            uelPosition <= profile.uelDirectSlots
              ? "uel"
              : "uel_qualifying";
        } else if (
          pos <=
          profile.uclSlots +
            profile.uelLeagueSlots +
            profile.ueclLeagueSlots
        ) {
          zone =
            profile.ueclStage === "playoff"
              ? "uecl_playoff"
              : "uecl_qualifying";
        }
      } else {
        if (pos === 1) zone = "ucl";
        else if (pos === 2) zone = "uel";
        else if (pos === 3) zone = "uecl";
      }
    } else if (isTopDivision) {
      const profile = getEuropeanAssociationProfile(country);
      if (profile) {
        if (pos <= profile.uclSlots) zone = "ucl";
        else if (
          pos <= profile.uclSlots + profile.uelLeagueSlots
        ) zone = "uel";
        else if (
          pos <=
          profile.uclSlots +
            profile.uelLeagueSlots +
            profile.ueclLeagueSlots
        ) zone = "uecl";
      }
    }
    if (
      playoffWinnerClub &&
      normalizeClubName(row.club) === normalizeClubName(playoffWinnerClub)
    ) {
      zone = "promotion";
    }
    return { ...row, pos, zone };
  });
}

export function applyEuropeanCupWinnerZones(
  rows: StandingRow[],
  cupWinners: Array<{
    club: string;
    competition: "uel" | "uecl";
  }>
): StandingRow[] {
  const updatedRows = rows.map((row) => ({ ...row }));
  const competitionPriority: Record<EuropeanCompetition, number> = {
    ucl: 0,
    uel: 1,
    uecl: 2,
  };
  const getEuropeanZoneCompetition = (
    zone: StandingRow["zone"]
  ): EuropeanCompetition | undefined => {
    if (zone?.startsWith("ucl")) return "ucl";
    if (zone?.startsWith("uel")) return "uel";
    if (zone?.startsWith("uecl")) return "uecl";
    return undefined;
  };
  const assignVacatedCupPlace = (
    competition: EuropeanCompetition,
    excludedClub: string
  ) => {
    const replacement = updatedRows.find(
      (row) =>
        normalizeClubName(row.club) !== normalizeClubName(excludedClub) &&
        !getEuropeanZoneCompetition(row.zone)
    );
    if (replacement) replacement.zone = competition;
  };

  for (const cupWinner of cupWinners) {
    const winnerRow = updatedRows.find(
      (row) =>
        normalizeClubName(row.club) === normalizeClubName(cupWinner.club)
    );
    if (!winnerRow) continue;

    const currentCompetition = getEuropeanZoneCompetition(winnerRow.zone);
    if (!currentCompetition) {
      winnerRow.zone = cupWinner.competition;
      continue;
    }

    if (
      competitionPriority[currentCompetition] <=
      competitionPriority[cupWinner.competition]
    ) {
      assignVacatedCupPlace(cupWinner.competition, cupWinner.club);
      continue;
    }

    winnerRow.zone = cupWinner.competition;
    assignVacatedCupPlace(currentCompetition, cupWinner.club);
  }

  return updatedRows;
}

export function getContinentalStandings(
  comp: ContinentalCompetitionId,
  teams: ContinentalCompetitionTeam[]
): StandingRow[] {
  return teams
    .filter((team) => team[comp])
    .map((team) => team.club_name)
    .map((club) => {
      const stats = continentalStatsMap.get(comp);
      const teamStats =
        stats?.get(club) ??
        Array.from(stats?.entries() ?? []).find(
          ([name]) => normalizeClubName(name) === normalizeClubName(club)
        )?.[1];
      const played = teamStats?.played ?? 0;
      const won = teamStats?.won ?? 0;
      const drawn = teamStats?.drawn ?? 0;
      const lost = teamStats?.lost ?? 0;
      const gf = teamStats?.gf ?? 0;
      const ga = teamStats?.ga ?? 0;
      return {
        pos: 0,
        club,
        played,
        won,
        drawn,
        lost,
        gf,
        ga,
        gd: gf - ga,
        pts: teamStats?.pts ?? 0,
        form: teamStats?.form ?? [],
        zone: comp,
      };
    })
    .sort(
      (a, b) =>
        b.pts - a.pts ||
        b.gd - a.gd ||
        b.gf - a.gf ||
        a.club.localeCompare(b.club)
    )
    .map((row, index) => ({ ...row, pos: index + 1 }));
}
