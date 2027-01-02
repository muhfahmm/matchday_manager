// fixturesData.ts
import {
  notifyLeagueStandingsUpdated,
  recordLeagueMatchToStandings,
  resetLeagueTable,
  resetLeagueStandings,
  getLeagueStandings,
  recordContinentalMatchToStandings,
  getContinentalStandings,
} from "../standings/shared/standingsData";
import { createBatchedPersister } from "./batchedPersister";
import {
  mergeFullHeadToHeadRecords,
  type HeadToHeadRecord,
} from "./headToHeadHistory";
import { measureSync } from "./perfMetrics";
import { simulateSkippedMatch } from "./skipMatchSim";
import type { MatchSimulationHealthContext } from "./skipMatchSim";
import { PROMOTION_RELEGATION_RULES } from "../../../../competitionLogic/england/promotionRelegationRules";
import {
  EFL_CUP_RULES,
  FA_CUP_RULES,
  getDomesticCupRules,
  getEuropeanQualificationRules,
  type CupCompetitionId,
} from "../../../../competitionLogic/england/rulesLogic";
import {
  getEuropeanMatchdayDateWindow,
  getEuropeanCompetitionId,
  getEuropeanFinalDate,
  getEuropeanKnockoutDrawDate,
  getEuropeanKnockoutMatchDates,
  getEuropeanPlayoffDrawDate,
  getEuropeanPlayoffMatchDates,
  getEuropeanMatchScheduleSlot,
  isEuropeanLeaguePhaseComplete,
  UCL_LEAGUE_PHASE_RULES,
  type EuropeanCompetitionId,
  type EuropeanKnockoutDrawRound,
} from "../../../../competitionLogic/europe/europeanScheduleLogic";
import {
  getStoredContinentalPlayoffDraw,
  performContinentalPlayoffDraw,
  resetContinentalPlayoffDraws,
} from "../standings/continental/continentalPlayoffBracketLogic";
import {
  CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT,
  clearContinentalKnockoutDrawsFromRound,
  getContinentalRoundOf16DrawTeams,
  getEuropeanFinalFixtureId,
  getEuropeanKnockoutFixtureId,
  getStoredContinentalKnockoutDraw,
  performContinentalKnockoutDraw,
  performContinentalRoundOf16Draw,
  resetContinentalKnockoutDraws,
  type ContinentalKnockoutDrawTeam,
} from "../standings/continental/continentalKnockoutDrawLogic";
import { getContinentalKnockoutAggregateWinner } from "../standings/continental/continentalKnockoutAggregate.ts";
import {
  clearEuropeanLeaguePhaseDraws,
  ensureEuropeanLeaguePhaseSchedule,
  getEuropeanLeaguePhaseFixtureId,
  getEuropeanLeaguePhaseOpponents,
  getEuropeanLeaguePhaseScore,
  getEuropeanLeaguePhaseParticipantCount,
  getStoredEuropeanLeaguePhaseSchedule,
  type EuropeanLeaguePhaseCompetition,
} from "../../../../competitionLogic/europe/europeanLeaguePhaseLogic";
import {
  getEuropeanQualificationFixturesForClub,
  isEuropeanLeaguePhaseParticipant,
  type EuropeanCompetition,
  type EuropeanQualificationEntries,
} from "../../../../competitionLogic/europe/europeanSlotsLogic";
import {
  getEuropeanQualificationCupId,
  isEuropeanQualificationDrawStored,
} from "./europeanQualificationSchedule";
import {
  CUP_DRAW_UPDATED_EVENT,
  clearCupDrawAutoSkipCompetitions,
  clearStoredCupDraws,
  getCupDrawCalendarEvents,
  getStoredCupDraw,
  getCupRoundParticipants,
  recordStoredCupDrawWinner,
  type CupDrawMatch,
  type CupDrawTeamRosterEntry,
} from "../cup_draw/cupDrawLogic";
import {
  careerStorage,
  flushCareerStorage,
} from "../../careerStorage.ts";
import { dispatchCareerEvent } from "../../careerEventBatch.ts";
import { getPlayoffLeaguesToWaitFor } from "./fixtureCompletion";
import {
  formatScoreWithPenalties,
  getCupPenaltyShootoutScore,
  requiresPenaltyShootoutForFixture,
} from "./cupPenaltyLogic";
import {
  getCupMatchFixtureDate,
  getCupRoundFixtureDates,
  getCupRoundLegCount,
  getSeasonStartYear,
} from "./cupSchedule";
export {
  getCupMatchFixtureDate,
  getCupRoundFixtureDate,
  getSeasonStartYear,
} from "./cupSchedule";

export type FixtureComp = "league" | "cup" | "continental" | "playoff";
export type FixtureStatus = "upcoming" | "next" | "played" | "postponed";
export type PlayoffRound = "eliminator" | "semi_final" | "final";
export const PLAYOFF_FIXTURES_UPDATED_EVENT =
  "matchday-playoff-fixtures-updated";
export const EUROPEAN_PLAYOFF_RESULT_UPDATED_EVENT =
  "matchday-european-playoff-result-updated";

export interface FixtureItem {
  id: string;
  date: string;
  time: string;
  timezone?: "Europe";
  comp: FixtureComp;
  compName: string;
  round: string;
  homeTeam: string;
  awayTeam: string;
  isHome: boolean;
  opponent: string;
  opponentPos: number;
  venue: string;
  status: FixtureStatus;
  score?: string;
  result?: "W" | "D" | "L";
  restDays: number;
  daysFromNow: number;
  badges: string[];
  weather: string;
  cupId?: CupCompetitionId;
  cupSeasonYear?: number;
  cupRoundNumber?: number;
  cupLeg?: 1 | 2;
  europeanQualificationFixture?: boolean;
  precomputedResult?: {
    homeScore: number;
    awayScore: number;
    penalties?: { home: number; away: number };
    substitutions?: { my: number; opponent: number };
  };
  europeanFixtureKey?: string;
  europeanPlayoffTieId?: string;
  europeanKnockoutTieId?: string;
  europeanKnockoutRound?: EuropeanKnockoutDrawRound | "final";
  playoffRound?: PlayoffRound;
  playoffMatchNumber?: number;
  playoffWinner?: string;
  leagueTeams?: string[];
}

export function fixtureRequiresPenaltyShootout(
  fixture: FixtureItem
): boolean {
  return requiresPenaltyShootoutForFixture({
    comp: fixture.comp,
    cupLeg: fixture.cupLeg,
    europeanKnockoutRound: fixture.europeanKnockoutRound,
  });
}

export interface EuropeanQualification {
  ucl?: boolean;
  uel?: boolean;
  uecl?: boolean;
}

const DEFAULT_EPL_TEAMS = [
  "Arsenal", "Aston Villa", "Bournemouth", "Brentford", "Brighton",
  "Burnley", "Chelsea", "Crystal Palace", "Everton", "Fulham",
  "Leeds United", "Liverpool", "Man City", "Man United", "Newcastle",
  "Nott'm Forest", "Sunderland", "Tottenham", "West Ham", "Wolves",
];

const CLUB_STADIUMS: Record<string, string> = {
  Arsenal: "Emirates Stadium",
  "Aston Villa": "Villa Park",
  Bournemouth: "Vitality Stadium",
  Brentford: "Gtech Community Stadium",
  Brighton: "Amex Stadium",
  Burnley: "Turf Moor",
  Chelsea: "Stamford Bridge",
  "Crystal Palace": "Selhurst Park",
  Everton: "Goodison Park",
  Fulham: "Craven Cottage",
  "Leeds United": "Elland Road",
  Liverpool: "Anfield",
  "Man City": "Etihad Stadium",
  "Man United": "Old Trafford",
  Newcastle: "St James' Park",
  "Nott'm Forest": "City Ground",
  Sunderland: "Stadium of Light",
  Tottenham: "Tottenham Hotspur Stadium",
  "West Ham": "London Stadium",
  Wolves: "Molineux Stadium",
};

let scheduleSeed = Math.floor(Math.random() * 0xffffffff);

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

function daysBetween(firstDate: string, secondDate: string): number {
  return Math.round(
    (Date.parse(`${secondDate}T00:00:00Z`) -
      Date.parse(`${firstDate}T00:00:00Z`)) /
      86_400_000
  );
}

function minimumRestDays(fixture: FixtureItem): number {
  if (fixture.comp === "cup" && /fa cup/i.test(fixture.compName)) return 3;
  if (fixture.comp === "cup" || fixture.comp === "continental") return 2;
  return 2;
}

function rescheduleLeagueFixtures(
  fixtures: FixtureItem[],
  seasonStartDate: string,
  seasonEndDate: string,
  blockedDates: string[],
  scheduleKey: string
): void {
  const leagueFixtures = fixtures
    .filter((fixture) => fixture.comp === "league")
    .sort((a, b) => a.date.localeCompare(b.date));
  let storedDates: Record<string, string> = {};
  try {
    storedDates =
      JSON.parse(sessionStorage.getItem(scheduleKey) ?? "{}") as Record<string, string>;
  } catch (error) {
    console.error("Could not read the saved league schedule.", error);
    storedDates = {};
  }

  for (const fixture of leagueFixtures) {
    const storedDate = storedDates[fixture.id];
    if (
      playedResults.has(fixture.id) &&
      storedDate &&
      storedDate >= seasonStartDate &&
      storedDate <= seasonEndDate
    ) {
      fixture.daysFromNow += daysBetween(fixture.date, storedDate);
      fixture.date = storedDate;
    }
  }

  for (let index = 0; index < leagueFixtures.length; index += 1) {
    const leagueFixture = leagueFixtures[index];
    if (playedResults.has(leagueFixture.id)) continue;
    const otherFixtures = fixtures.filter((fixture) => fixture !== leagueFixture);
    const conflicts = (date: string) =>
      blockedDates.includes(date) ||
      otherFixtures.some(
        (other) =>
          Math.abs(daysBetween(date, other.date)) <
          Math.max(
            minimumRestDays(leagueFixture),
            minimumRestDays(other)
          )
      );

    if (!conflicts(leagueFixture.date)) continue;

    let replacementDate: string | undefined;
    for (
      let candidate = shiftDate(leagueFixture.date, -1);
      candidate >= seasonStartDate;
      candidate = shiftDate(candidate, -1)
    ) {
      if (!conflicts(candidate)) {
        replacementDate = candidate;
        break;
      }
    }

    if (!replacementDate) {
      throw new Error(
        `Could not move league fixture ${leagueFixture.id} earlier around fixed cup and continental dates.`
      );
    }

    leagueFixture.daysFromNow += daysBetween(
      leagueFixture.date,
      replacementDate
    );
    leagueFixture.date = replacementDate;
  }

  const schedule = Object.fromEntries(
    leagueFixtures.map((fixture) => [fixture.id, fixture.date])
  );
  try {
    sessionStorage.setItem(scheduleKey, JSON.stringify(schedule));
  } catch (error) {
    console.error("Could not save the adjusted league schedule.", error);
  }
}

function formatLocalDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function daysBetweenDates(startDate: Date, endDate: Date): number {
  const startUtc = Date.UTC(
    startDate.getFullYear(),
    startDate.getMonth(),
    startDate.getDate()
  );
  const endUtc = Date.UTC(
    endDate.getFullYear(),
    endDate.getMonth(),
    endDate.getDate()
  );
  return Math.round((endUtc - startUtc) / 86_400_000);
}

function getLeagueMatchDates(seasonYear: number, matchCount: number): Date[] {
  const safeSeasonYear =
    Number.isInteger(seasonYear) ? seasonYear : 2026;
  const seasonStart = new Date(safeSeasonYear, 7, 15);
  const seasonEnd = new Date(safeSeasonYear + 1, 4, 31);
  const firstSaturday = new Date(seasonStart);
  while (firstSaturday.getDay() !== 6) {
    firstSaturday.setDate(firstSaturday.getDate() + 1);
  }

  const matchDates: Date[] = [];
  const usedDates = new Set<string>();
  for (
    const saturday = new Date(firstSaturday);
    saturday <= seasonEnd;
    saturday.setDate(saturday.getDate() + 7)
  ) {
    const date = new Date(saturday);
    matchDates.push(date);
    usedDates.add(formatLocalDate(date));
  }

  const additionalMatchdays = Math.max(0, matchCount - matchDates.length);
  const seasonDays = daysBetweenDates(seasonStart, seasonEnd);
  for (let index = 0; index < additionalMatchdays; index += 1) {
    const offset = Math.round(
      ((index + 1) * seasonDays) / (additionalMatchdays + 1)
    );
    const midweek = new Date(seasonStart);
    midweek.setDate(midweek.getDate() + offset);
    while (
      midweek <= seasonEnd &&
      ((midweek.getDay() !== 2 && midweek.getDay() !== 3) ||
        usedDates.has(formatLocalDate(midweek)))
    ) {
      midweek.setDate(midweek.getDate() + 1);
    }
    if (midweek > seasonEnd) {
      throw new Error(
        `Could not schedule all ${matchCount} league matchdays before ${formatLocalDate(seasonEnd)}.`
      );
    }
    matchDates.push(new Date(midweek));
    usedDates.add(formatLocalDate(midweek));
  }

  return matchDates
    .sort((a, b) => a.getTime() - b.getTime())
    .slice(0, matchCount);
}

function getScheduledCupFixtureDates(
  cupCompetitions: string,
  seasonYear: number,
  teamCount = 18
): string[] {
  const cups = cupCompetitions
    .split(/[|,]/)
    .map((cup) => cup.trim().toLowerCase());
  const dates: string[] = [];
  if (cups.some((cup) => cup.includes("fa cup"))) {
    for (const round of FA_CUP_RULES.rounds) {
      dates.push(
        ...getCupRoundFixtureDates("fa_cup", round.round, seasonYear)
      );
    }
  }
  if (cups.some((cup) => cup.includes("carabao") || cup.includes("efl cup"))) {
    for (const round of EFL_CUP_RULES.rounds) {
      dates.push(
        ...getCupRoundFixtureDates("efl_cup", round.round, seasonYear)
      );
    }
  }
  const domesticCupName = cups.find(
    (cup) =>
      !cup.includes("fa cup") &&
      !cup.includes("carabao") &&
      !cup.includes("efl cup") &&
      !/champions|europa|conference|continental|ucl|uel/i.test(cup)
  );
  if (domesticCupName) {
    for (const round of getDomesticCupRules(domesticCupName, teamCount).rounds) {
      dates.push(
        ...getCupRoundFixtureDates("domestic_cup", round.round, seasonYear)
      );
    }
  }
  return Array.from(new Set(dates));
}

export function getPromotionPlayoffFinalDate(
  leagueName: string,
  seasonYear: number
): string | undefined {
  const rules = Object.values(PROMOTION_RELEGATION_RULES).find(
    (division) => division.name === leagueName
  );
  if (!rules || rules.playoffPositions.length === 0) return undefined;
  return `${seasonYear + 1}-06-16`;
}

export function getSeasonEndDate(seasonYear: number): string {
  return `${seasonYear + 1}-06-30`;
}

function playoffFixtureId(
  leagueName: string,
  seasonYear: number,
  stage: PlayoffRound,
  matchNumber: number
): string {
  return `playoff-${seasonYear}-${normalizeFixtureClubName(leagueName)}-${stage}-${matchNumber}`;
}

function getPlayoffMatchDate(
  seasonYear: number,
  stage: PlayoffRound,
  matchNumber: number
): string {
  const day =
    stage === "eliminator"
      ? 3 + matchNumber
      : stage === "semi_final"
        ? (matchNumber <= 2 ? 7 + matchNumber : 6 + matchNumber)
        : 16;
  return `${seasonYear + 1}-06-${String(day).padStart(2, "0")}`;
}

export function getLeaguePlayoffFixtures(
  leagueName: string,
  teams: string[],
  seasonYear: number,
  userClubName?: string
): FixtureItem[] {
  const rules = Object.values(PROMOTION_RELEGATION_RULES).find(
    (division) => division.name === leagueName
  );
  if (!rules || rules.playoffPositions.length === 0) return [];

  const standings = getLeagueStandings(teams, leagueName);
  const expectedMatches = (rules.teamCount - 1) * 2;
  if (
    standings.length !== rules.teamCount ||
    standings.some((row) => row.played < expectedMatches)
  ) {
    return [];
  }

  const byPosition = new Map(standings.map((row) => [row.pos, row]));
  const fixtures: FixtureItem[] = [];
  const winnerOf = (stage: PlayoffRound, matchNumber: number) =>
    playedResults.get(
      playoffFixtureId(leagueName, seasonYear, stage, matchNumber)
    )?.winnerClub;

  const addMatch = (
    stage: PlayoffRound,
    matchNumber: number,
    homeClub: string,
    awayClub: string,
    homePosition: number,
    awayPosition: number
  ) => {
    const id = playoffFixtureId(leagueName, seasonYear, stage, matchNumber);
    const date = getPlayoffMatchDate(
      seasonYear,
      stage,
      matchNumber
    );
    const isHome =
      normalizeFixtureClubName(homeClub) ===
      normalizeFixtureClubName(userClubName ?? "");
    const recorded = playedResults.get(id);
    fixtures.push({
      id,
      date,
      time: "19:45",
      comp: "playoff",
      compName: `${leagueName} Play-Offs`,
      round: stage,
      homeTeam: homeClub,
      awayTeam: awayClub,
      isHome,
      opponent: isHome ? awayClub : homeClub,
      opponentPos: isHome ? awayPosition : homePosition,
      venue: isHome
        ? CLUB_STADIUMS[userClubName ?? ""] ??
          `${userClubName ?? homeClub} Stadium`
        : `${homeClub} Stadium`,
      status: recorded ? "played" : "upcoming",
      score: recorded?.score,
      playoffRound: stage,
      playoffMatchNumber: matchNumber,
      playoffWinner: recorded?.winnerClub,
      restDays: 7,
      daysFromNow: daysBetween(
        `${seasonYear}-08-15`,
        date
      ),
      badges: ["PLAYOFF"],
      weather: "Clear 17°C",
      leagueTeams: teams,
    });
  };

  if (rules.playoffPositions.length === 6) {
    const position4 = byPosition.get(4)?.club;
    const position5 = byPosition.get(5)?.club;
    const position6 = byPosition.get(6)?.club;
    const position7 = byPosition.get(7)?.club;
    if (!position4 || !position5 || !position6 || !position7) {
      throw new Error(`${leagueName} is missing playoff qualifiers.`);
    }
    addMatch("eliminator", 1, position4, position7, 4, 7);
    addMatch("eliminator", 2, position5, position6, 5, 6);

    const eliminator1Winner = winnerOf("eliminator", 1);
    const eliminator2Winner = winnerOf("eliminator", 2);
    const position2 = byPosition.get(2)?.club;
    const position3 = byPosition.get(3)?.club;
    if (eliminator1Winner && eliminator2Winner && position2 && position3) {
      addMatch("semi_final", 1, position2, eliminator2Winner, 2, 5);
      addMatch("semi_final", 2, position3, eliminator1Winner, 3, 4);
      const semi1Winner = winnerOf("semi_final", 1);
      const semi2Winner = winnerOf("semi_final", 2);
      if (semi1Winner && semi2Winner) {
        addMatch("final", 1, semi1Winner, semi2Winner, 1, 1);
      }
    }
  } else if (rules.playoffPositions.length === 4) {
    const [first, second, third, fourth] = rules.playoffPositions.map(
      (position) => byPosition.get(position)
    );
    if (!first || !second || !third || !fourth) {
      throw new Error(`${leagueName} is missing playoff qualifiers.`);
    }
    addMatch("semi_final", 1, first.club, fourth.club, first.pos, fourth.pos);
    addMatch("semi_final", 2, second.club, third.club, second.pos, third.pos);
    const semi1Winner = winnerOf("semi_final", 1);
    const semi2Winner = winnerOf("semi_final", 2);
    if (semi1Winner && semi2Winner) {
      addMatch("final", 1, semi1Winner, semi2Winner, first.pos, second.pos);
    }
  }

  return userClubName
    ? fixtures.filter(
        (fixture) =>
          normalizeFixtureClubName(fixture.homeTeam) ===
            normalizeFixtureClubName(userClubName) ||
          normalizeFixtureClubName(fixture.awayTeam) ===
            normalizeFixtureClubName(userClubName)
      )
    : fixtures;
}

export interface BackgroundLeagueRoster {
  country: string;
  leagueName: string;
  tier: number;
  teams: string[];
}

interface BackgroundLeagueFixture {
  id: string;
  date: string;
  homeTeam: string;
  awayTeam: string;
}

const backgroundFixtureCache = new Map<string, BackgroundLeagueFixture[]>();

function buildBackgroundLeagueFixtures(
  country: string,
  leagueName: string,
  teams: string[],
  seasonYear: number
): BackgroundLeagueFixture[] {
  const roster = [...new Set(teams)].sort((a, b) => a.localeCompare(b));
  if (roster.length < 2) return [];

  const rotation: (string | null)[] = [...roster];
  if (rotation.length % 2 !== 0) rotation.push(null);
  const firstLegRounds = rotation.length - 1;
  const dates = getLeagueMatchDates(seasonYear, firstLegRounds * 2);
  const divisionKey = `${normalizeFixtureClubName(country)}-${normalizeFixtureClubName(leagueName)}`;
  const rosterKey = getLeagueRosterKey(roster);
  const fixtures: BackgroundLeagueFixture[] = [];
  const rotated = [...rotation];

  for (let roundIndex = 0; roundIndex < firstLegRounds; roundIndex += 1) {
    for (let matchIndex = 0; matchIndex < rotated.length / 2; matchIndex += 1) {
      const first = rotated[matchIndex];
      const second = rotated[rotated.length - 1 - matchIndex];
      if (!first || !second) continue;
      const firstLegHome =
        (roundIndex + matchIndex) % 2 === 0 ? first : second;
      const firstLegAway = firstLegHome === first ? second : first;
      const secondLegHome = firstLegAway;
      const secondLegAway = firstLegHome;
      const firstLegNumber = roundIndex + 1;
      const secondLegNumber = firstLegNumber + firstLegRounds;

      fixtures.push(
        {
          id: `auto-lg-${seasonYear}-${divisionKey}-${rosterKey}-${firstLegNumber}-${matchIndex + 1}`,
          date: formatLocalDate(dates[firstLegNumber - 1]),
          homeTeam: firstLegHome,
          awayTeam: firstLegAway,
        },
        {
          id: `auto-lg-${seasonYear}-${divisionKey}-${rosterKey}-${secondLegNumber}-${matchIndex + 1}`,
          date: formatLocalDate(dates[secondLegNumber - 1]),
          homeTeam: secondLegHome,
          awayTeam: secondLegAway,
        }
      );
    }

    const last = rotated.pop();
    if (last !== undefined) rotated.splice(1, 0, last);
  }

  return fixtures;
}

function getBackgroundLeagueFixtures(
  country: string,
  leagueName: string,
  teams: string[],
  seasonYear: number
): BackgroundLeagueFixture[] {
  const roster = [...new Set(teams)].sort((a, b) => a.localeCompare(b));
  const cacheKey = JSON.stringify([seasonYear, country, leagueName, roster]);
  const cachedFixtures = backgroundFixtureCache.get(cacheKey);
  if (cachedFixtures) return cachedFixtures;

  const fixtures = buildBackgroundLeagueFixtures(
    country,
    leagueName,
    roster,
    seasonYear
  );
  backgroundFixtureCache.set(cacheKey, fixtures);
  return fixtures;
}

function isActiveBackgroundLeague(
  roster: BackgroundLeagueRoster,
  activeLeagueName: string,
  activeLeagueCountry?: string
): boolean {
  return (
    roster.leagueName === activeLeagueName &&
    (!activeLeagueCountry || roster.country === activeLeagueCountry)
  );
}

function simulateBackgroundLeagueFixture(
  fixture: BackgroundLeagueFixture,
  notifyStandings: boolean,
  healthContext?: MatchSimulationHealthContext
): void {
  const simulated = simulateSkippedMatch(
    {
      id: fixture.id,
      date: fixture.date,
      time: "15:00",
      comp: "league",
      compName: "League",
      round: "",
      homeTeam: fixture.homeTeam,
      awayTeam: fixture.awayTeam,
      isHome: true,
      opponent: fixture.awayTeam,
      opponentPos: 0,
      venue: "",
      status: "upcoming",
      restDays: 7,
      daysFromNow: 0,
      badges: [],
      weather: "clear",
    },
    {
      saveSeed: fixture.id,
      myTeamId: fixture.homeTeam,
      oppTeamId: fixture.awayTeam,
      healthContext,
    }
  );
  recordFixtureResult(
    fixture.id,
    simulated.homeScore,
    simulated.awayScore,
    true,
    undefined,
    {
      comp: "league",
      homeClub: fixture.homeTeam,
      awayClub: fixture.awayTeam,
      aiSubstitutions: {
        home: simulated.substitutions.my,
        away: simulated.substitutions.opponent,
      },
      notify: notifyStandings,
    }
  );
}

export function simulateBackgroundLeagueMatchesForDate(
  date: string,
  seasonYear: number,
  divisions: BackgroundLeagueRoster[],
  excludedLeague: string,
  excludedCountry?: string,
  healthContext?: MatchSimulationHealthContext
): void {
  let simulatedAny = false;
  for (const division of divisions) {
    if (isActiveBackgroundLeague(division, excludedLeague, excludedCountry)) {
      continue;
    }
    for (const fixture of getBackgroundLeagueFixtures(
      division.country,
      division.leagueName,
      division.teams,
      seasonYear
    )) {
      if (fixture.date !== date || playedResults.has(fixture.id)) continue;
      simulateBackgroundLeagueFixture(fixture, false, healthContext);
      simulatedAny = true;
    }
  }
  if (simulatedAny) notifyLeagueStandingsUpdated();
}

let backgroundStandingsRebuildQueue: Promise<void> = Promise.resolve();

export async function rebuildBackgroundLeagueStandingsThroughDate(
  currentDate: string,
  seasonYear: number,
  divisions: BackgroundLeagueRoster[],
  excludedLeague: string,
  excludedCountry?: string,
  beforeRebuild?: () => void,
  shouldContinue: () => boolean = () => true,
  options: {
    signal?: AbortSignal;
    onProgress?: (completedFixtures: number, totalFixtures: number) => void;
  } = {}
): Promise<void> {
  const previousRebuild = backgroundStandingsRebuildQueue;
  let releaseRebuild!: () => void;
  backgroundStandingsRebuildQueue = new Promise<void>((resolve) => {
    releaseRebuild = resolve;
  });
  await previousRebuild;
  try {
    if (!shouldContinue()) return;
    beforeRebuild?.();
    let addedAny = false;
    let processedFixtures = 0;
    const totalFixtures = options.onProgress
      ? divisions.reduce((total, division) => {
          if (
            isActiveBackgroundLeague(
              division,
              excludedLeague,
              excludedCountry
            )
          ) {
            return total;
          }
          return (
            total +
            getBackgroundLeagueFixtures(
              division.country,
              division.leagueName,
              division.teams,
              seasonYear
            ).length
          );
        }, 0)
      : 0;
    options.onProgress?.(0, totalFixtures);
    for (const division of divisions) {
      if (isActiveBackgroundLeague(division, excludedLeague, excludedCountry)) {
        continue;
      }
      for (const fixture of getBackgroundLeagueFixtures(
        division.country,
        division.leagueName,
        division.teams,
        seasonYear
      )) {
        if (!shouldContinue() || options.signal?.aborted) return;
        processedFixtures += 1;
        if (processedFixtures % 32 === 0) {
          options.onProgress?.(processedFixtures, totalFixtures);
          if (options.signal) {
            await new Promise<void>((resolve) => setTimeout(resolve, 0));
          }
          if (!shouldContinue() || options.signal?.aborted) return;
        }
        if (fixture.date > currentDate) continue;
        const recorded = playedResults.get(fixture.id);
        if (recorded) {
          const score =
            /^(\d+)-(\d+)/.exec(recorded.score) ??
            (recorded.homeScore !== undefined &&
            recorded.awayScore !== undefined
              ? [
                  recorded.score,
                  String(recorded.homeScore),
                  String(recorded.awayScore),
                ]
              : null);
          if (!score) {
            throw new Error(
              `Cannot rebuild standings from background result ${fixture.id}.`
            );
          }
          recordLeagueMatchToStandings(
            recorded.homeClub ?? fixture.homeTeam,
            recorded.awayClub ?? fixture.awayTeam,
            Number(score[1]),
            Number(score[2])
          );
          addedAny = true;
        } else if (
          fixture.date < currentDate ||
          currentDate >= getSeasonEndDate(seasonYear)
        ) {
          simulateBackgroundLeagueFixture(fixture, false);
          addedAny = true;
        }
      }
    }
    options.onProgress?.(processedFixtures, totalFixtures);
    if (addedAny) notifyLeagueStandingsUpdated();
  } finally {
    releaseRebuild();
  }
}

export function normalizeFixtureClubName(name: string): string {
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

export function generateLeagueFixtures(
  clubName = "Man City",
  leagueName = "Premier League",
  cupCompetitions = "FA Cup, Carabao Cup, Champions League",
  homeStadium?: string,
  teams: string[] = DEFAULT_EPL_TEAMS,
  seasonYear = 2026,
  europeanQualification?: EuropeanQualification,
  europeanTeams: CupDrawTeamRosterEntry[] = [],
  europeanQualificationEntries?: EuropeanQualificationEntries | null
): FixtureItem[] {
  const opponents = seededShuffle(
    teams.filter(
      (t) => normalizeFixtureClubName(t) !== normalizeFixtureClubName(clubName)
    ),
    scheduleSeed
  );
  const fullSeasonOpponents = [...opponents, ...opponents]; // Home & Away
  const startDate = new Date(seasonYear, 7, 15);
  const seasonEndDate = new Date(seasonYear + 1, 4, 31);
  const leagueMatchDates = getLeagueMatchDates(
    seasonYear,
    fullSeasonOpponents.length
  );

  const allFixtures: FixtureItem[] = fullSeasonOpponents.map((opp, idx) => {
    const matchDate = leagueMatchDates[idx];
    const previousMatchDate = leagueMatchDates[idx - 1];
    const restDays = previousMatchDate
      ? daysBetweenDates(previousMatchDate, matchDate)
      : 7;

    const isHome = idx % 2 === 0;
    return {
      id: `fix-lg-${idx + 1}`,
      date: formatLocalDate(matchDate),
      time: idx % 3 === 0 ? "15:00" : idx % 3 === 1 ? "17:30" : "20:00",
      comp: "league",
      compName: leagueName,
      round: `MW ${idx + 1}`,
      homeTeam: isHome ? clubName : opp,
      awayTeam: isHome ? opp : clubName,
      isHome,
      opponent: opp,
      opponentPos: ((idx * 3) % opponents.length) + 1,
      venue: isHome
        ? homeStadium ?? CLUB_STADIUMS[clubName] ?? `${clubName} Stadium`
        : CLUB_STADIUMS[opp] ?? `${opp} Stadium`,
      status: "upcoming",
      restDays,
      daysFromNow: daysBetweenDates(startDate, matchDate),
      badges: idx === 0 ? ["TV"] : [],
      weather: "Clear 17°C",
      leagueTeams: teams,
    };
  });

  // Hanya tambahkan jadwal cup yang benar-benar berasal dari undian.
  // Jangan membuat pertandingan palsu sebelum undian untuk ronde itu dijalankan.
  const cups = cupCompetitions
    .split(/[|,]/)
    .map((c) => c.trim())
    .filter(Boolean);
  const hasCompetition = (pattern: RegExp) =>
    cups.some((cup) => pattern.test(cup));
  const isUclQualificationParticipant =
    !europeanQualificationEntries &&
    europeanTeams.length > 0 &&
    getCupRoundParticipants(
      "ucl_qualifying",
      1,
      europeanTeams,
      seasonYear
    ).some(
      (club) =>
        normalizeFixtureClubName(club) ===
        normalizeFixtureClubName(clubName)
    );
  if (
    isUclQualificationParticipant &&
    !hasCompetition(/qualification/i)
  ) {
    cups.push("UEFA Champions League Qualification");
  }
  const qualificationFixtures: FixtureItem[] = [];
  const qualificationNames: Record<EuropeanCompetition, string> = {
    ucl: "UEFA Champions League Qualification",
    uel: "UEFA Europa League Qualification",
    uecl: "UEFA Conference League Qualification",
  };
  const qualificationDrawDates = new Map<EuropeanCompetition, string>();
  const drawnQualificationCompetitions = new Set<EuropeanCompetition>();
  for (const competition of ["ucl", "uel", "uecl"] as const) {
    const storedDraw = [1, 2, 3, 4].flatMap((roundNumber) =>
      getStoredCupDraw(
        getEuropeanQualificationCupId(competition),
        roundNumber,
        seasonYear
      )
    );
    const drawDate = storedDraw.find((match) => match.drawDate)?.drawDate;
    if (
      drawDate &&
      isEuropeanQualificationDrawStored(
        europeanQualificationEntries,
        competition,
        seasonYear,
        storedDraw
      )
    ) {
      qualificationDrawDates.set(competition, drawDate);
      drawnQualificationCompetitions.add(competition);
    }
  }
  for (const match of getEuropeanQualificationFixturesForClub(
    europeanQualificationEntries,
    clubName
  )) {
    if (!drawnQualificationCompetitions.has(match.competition)) continue;
    const qualificationDrawDate = qualificationDrawDates.get(match.competition);
    if (!qualificationDrawDate) continue;
    const fixtureId =
      `fix-euro-qualification-${match.competition}-${seasonYear}-r${match.round}-m${match.matchIndex}-l${match.leg}-` +
      `${normalizeFixtureClubName(match.home)}-${normalizeFixtureClubName(match.away)}`;
    const recorded = playedResults.get(fixtureId);
    const date = getCupMatchFixtureDate(
      getEuropeanQualificationCupId(match.competition),
      match.round,
      match.matchIndex,
      match.leg,
      seasonYear,
      qualificationDrawDate
    );
    qualificationFixtures.push({
      id: fixtureId,
      date,
      time: "19:45",
      timezone: "Europe",
      comp: "continental",
      compName: qualificationNames[match.competition],
      round: `Qualifying Round ${match.round} - Leg ${match.leg}`,
      homeTeam: match.home,
      awayTeam: match.away,
      isHome: match.isHome,
      opponent: match.opponent,
      opponentPos: 1,
      venue: match.isHome
        ? homeStadium ?? CLUB_STADIUMS[clubName] ?? `${clubName} Stadium`
        : CLUB_STADIUMS[match.opponent] ?? `${match.opponent} Stadium`,
      status: recorded ? "played" : "upcoming",
      score: recorded?.score,
      result: recorded?.result,
      restDays: 3,
      daysFromNow: daysBetween(`${seasonYear}-07-01`, date),
      badges: [match.competition.toUpperCase(), "TV"],
      weather: "Clear 15°C",
      europeanQualificationFixture: true,
      precomputedResult: {
        homeScore: match.homeScore,
        awayScore: match.awayScore,
        penalties: match.penalties,
      },
    });
  }
  allFixtures.push(...qualificationFixtures);
  if (europeanQualification?.ucl && !hasCompetition(/champions|ucl/i)) {
    cups.push("Champions League");
  }
  if (europeanQualification?.uel && !hasCompetition(/europa|uel/i)) {
    cups.push("Europa League");
  }
  if (europeanQualification?.uecl && !hasCompetition(/conference|uecl/i)) {
    cups.push("Conference League");
  }

  cups.forEach((cupName) => {
    const isUclQualifying =
      /champions league qualification/i.test(cupName);
    if (isUclQualifying) {
      if (europeanQualificationEntries) return;
      const rules = getEuropeanQualificationRules(europeanTeams.length);
      for (const round of rules.rounds) {
        const drawnMatches = getStoredCupDraw(
          "ucl_qualifying",
          round.round,
          seasonYear
        );
        const matchIndex = drawnMatches.findIndex(
          (match) =>
            !match.isBye &&
            (normalizeFixtureClubName(match.home) ===
              normalizeFixtureClubName(clubName) ||
              normalizeFixtureClubName(match.away) ===
                normalizeFixtureClubName(clubName))
        );
        if (matchIndex < 0) continue;
        const match = drawnMatches[matchIndex];
        const legs = Array.from(
          { length: getCupRoundLegCount("ucl_qualifying", round.round) },
          (_, index) => (index + 1) as 1 | 2
        );
        for (const leg of legs) {
          const isSecondLeg = leg === 2;
          const homeTeam = isSecondLeg ? match.away : match.home;
          const awayTeam = isSecondLeg ? match.home : match.away;
          const isHome =
            normalizeFixtureClubName(homeTeam) ===
            normalizeFixtureClubName(clubName);
          const opponent = isHome ? awayTeam : homeTeam;
          const fixtureId =
            isSecondLeg ? `${match.id}-leg2` : match.id;
          const recorded = playedResults.get(fixtureId);
          const storedLegScore =
            isSecondLeg
              ? match.secondLegScore
              : match.firstLegScore;
          allFixtures.push({
            id: fixtureId,
            date: getCupMatchFixtureDate(
              "ucl_qualifying",
              round.round,
              matchIndex,
              leg,
              seasonYear
            ),
            time: "21:00",
            timezone: "Europe",
            comp: "continental",
            compName: cupName,
            round: `${round.name} · Leg ${leg}`,
            homeTeam,
            awayTeam,
            isHome,
            opponent,
            opponentPos: 1,
            venue: isHome
              ? homeStadium ??
                CLUB_STADIUMS[clubName] ??
                `${clubName} Stadium`
              : CLUB_STADIUMS[opponent] ?? `${opponent} Stadium`,
            status: recorded || storedLegScore ? "played" : "upcoming",
            score: recorded?.score ?? storedLegScore,
            result: recorded?.result,
            restDays: 3,
            daysFromNow: 0,
            badges: ["UCL", "TV"],
            weather: "Clear 15°C",
            cupId: "ucl_qualifying",
            cupSeasonYear: seasonYear,
            cupRoundNumber: round.round,
            cupLeg: leg,
          });
        }
      }
      return;
    }
    const europeanCompetitionId = getEuropeanCompetitionId(cupName);
    const isContinental = Boolean(europeanCompetitionId);
    if (isContinental) {
      const roundsCount = 8;
      const leaguePhaseCompetition =
        europeanCompetitionId as EuropeanLeaguePhaseCompetition;
      const isLeaguePhaseParticipant =
        europeanQualification?.[leaguePhaseCompetition] === true ||
        isEuropeanLeaguePhaseParticipant(
          leaguePhaseCompetition,
          clubName,
          europeanTeams
        );
      if (!isLeaguePhaseParticipant) return;
      const leaguePhaseOpponents =
        getEuropeanLeaguePhaseOpponents(
          leaguePhaseCompetition,
          clubName,
          europeanTeams,
          seasonYear
        );
      if (leaguePhaseOpponents.length !== 8) {
        return;
      }
      for (let r = 0; r < roundsCount; r++) {
        const leaguePhaseOpponent = leaguePhaseOpponents[r];
        const opp = leaguePhaseOpponent.club;
        const isHome = leaguePhaseOpponent.isHome;
        const homeTeam = isHome ? clubName : opp;
        const awayTeam = isHome ? opp : clubName;
        const schedule = getEuropeanMatchScheduleSlot(
          europeanCompetitionId!,
          r + 1,
          seasonYear,
          homeTeam,
          awayTeam
        );
        const europeanFixtureKey = getEuropeanLeaguePhaseFixtureId(
          leaguePhaseCompetition,
          seasonYear,
          r + 1,
          homeTeam,
          awayTeam
        );
        allFixtures.push({
          id: europeanFixtureKey,
          date: schedule.date,
          time: schedule.time,
          timezone: schedule.timezone,
          comp: "continental",
          compName: cupName,
          round: `MD ${r + 1}`,
          homeTeam,
          awayTeam,
          isHome,
          opponent: opp,
          opponentPos: ((r + 2) % opponents.length) + 1,
          venue: isHome
            ? homeStadium ?? CLUB_STADIUMS[clubName] ?? `${clubName} Stadium`
            : CLUB_STADIUMS[opp] ?? `${opp} Stadium`,
          status: "upcoming",
          restDays: 3,
          daysFromNow: 30 + r * 28,
          badges: [europeanCompetitionId!.toUpperCase(), "TV"],
          weather: "Clear 15°C",
          europeanFixtureKey,
        });
      }
      const playoffDraw = getStoredContinentalPlayoffDraw(
        leaguePhaseCompetition,
        seasonYear
      );
      const playoffDates = getEuropeanPlayoffMatchDates(
        leaguePhaseCompetition,
        seasonYear
      );
      if (playoffDraw && playoffDates) {
        for (const tie of playoffDraw.ties) {
          const userIsSeeded =
            normalizeFixtureClubName(tie.seededTeam.club) ===
            normalizeFixtureClubName(clubName);
          const userIsUnseeded =
            normalizeFixtureClubName(tie.unseededTeam.club) ===
            normalizeFixtureClubName(clubName);
          if (!userIsSeeded && !userIsUnseeded) continue;

          for (const leg of [1, 2] as const) {
            const homeTeam =
              leg === 1 ? tie.unseededTeam.club : tie.seededTeam.club;
            const awayTeam =
              leg === 1 ? tie.seededTeam.club : tie.unseededTeam.club;
            const opponent = userIsSeeded
              ? tie.unseededTeam.club
              : tie.seededTeam.club;
            const fixtureId = getEuropeanPlayoffFixtureId(
              leaguePhaseCompetition,
              seasonYear,
              tie.id,
              leg
            );
            const recorded = playedResults.get(fixtureId);
            const userIsHome =
              normalizeFixtureClubName(homeTeam) ===
              normalizeFixtureClubName(clubName);
            allFixtures.push({
              id: fixtureId,
              date: playoffDates[leg - 1],
              time: "21:00",
              timezone: "Europe",
              comp: "continental",
              compName: cupName,
              round: `Knockout Play-off · Leg ${leg}`,
              homeTeam,
              awayTeam,
              isHome: userIsHome,
              opponent,
              opponentPos: userIsSeeded
                ? tie.unseededTeam.pos
                : tie.seededTeam.pos,
              venue: userIsHome
                ? homeStadium ?? CLUB_STADIUMS[clubName] ?? `${clubName} Stadium`
                : CLUB_STADIUMS[opponent] ?? `${opponent} Stadium`,
              status: recorded ? "played" : "upcoming",
              score: recorded?.score,
              result: recorded?.result,
              restDays: 7,
              daysFromNow: daysBetween(
                formatLocalDate(startDate),
                playoffDates[leg - 1]
              ),
              badges: [leaguePhaseCompetition.toUpperCase(), "TV"],
              weather: "Clear 15°C",
              europeanPlayoffTieId: tie.id,
            });
          }
        }
      }
      const knockoutRounds: EuropeanKnockoutDrawRound[] = [
        "round_of_16",
        "quarter_final",
        "semi_final",
      ];
      for (const knockoutRound of knockoutRounds) {
        const knockoutDraw = getStoredContinentalKnockoutDraw(
          leaguePhaseCompetition,
          seasonYear,
          knockoutRound
        );
        if (!knockoutDraw) continue;
        for (const tie of knockoutDraw.ties) {
          const userIsSeeded =
            normalizeFixtureClubName(tie.seededTeam.club) ===
            normalizeFixtureClubName(clubName);
          const userIsUnseeded =
            normalizeFixtureClubName(tie.unseededTeam.club) ===
            normalizeFixtureClubName(clubName);
          if (!userIsSeeded && !userIsUnseeded) continue;
          const opponent = userIsSeeded
            ? tie.unseededTeam.club
            : tie.seededTeam.club;
          const matchDates = getEuropeanKnockoutMatchDates(
            leaguePhaseCompetition,
            seasonYear,
            knockoutRound,
            tie.seededTeam.club,
            tie.unseededTeam.club
          );
          for (const leg of [1, 2] as const) {
            const homeTeam =
              leg === 1 ? tie.unseededTeam.club : tie.seededTeam.club;
            const awayTeam =
              leg === 1 ? tie.seededTeam.club : tie.unseededTeam.club;
            const isHome =
              normalizeFixtureClubName(homeTeam) ===
              normalizeFixtureClubName(clubName);
            const fixtureId = getEuropeanKnockoutFixtureId(
              leaguePhaseCompetition,
              seasonYear,
              knockoutRound,
              tie.id,
              leg
            );
            const recorded = playedResults.get(fixtureId);
            allFixtures.push({
              id: fixtureId,
              date: matchDates[leg - 1],
              time: "21:00",
              timezone: "Europe",
              comp: "continental",
              compName: cupName,
              round: `${knockoutRound === "round_of_16" ? "Round of 16" : knockoutRound === "quarter_final" ? "Quarter-final" : "Semi-final"} · Leg ${leg}`,
              homeTeam,
              awayTeam,
              isHome,
              opponent,
              opponentPos: userIsSeeded
                ? tie.unseededTeam.pos
                : tie.seededTeam.pos,
              venue: isHome
                ? homeStadium ?? CLUB_STADIUMS[clubName] ?? `${clubName} Stadium`
                : CLUB_STADIUMS[opponent] ?? `${opponent} Stadium`,
              status: recorded ? "played" : "upcoming",
              score: recorded?.score,
              result: recorded?.result,
              restDays: 7,
              daysFromNow: daysBetween(
                formatLocalDate(startDate),
                matchDates[leg - 1]
              ),
              badges: [leaguePhaseCompetition.toUpperCase(), "TV"],
              weather: "Clear 15°C",
              europeanKnockoutTieId: tie.id,
              europeanKnockoutRound: knockoutRound,
            });
          }
        }
      }
      const finalists = getContinentalKnockoutRoundWinners(
        leaguePhaseCompetition,
        seasonYear,
        "semi_final"
      );
      const userFinalist = finalists.find(
        (finalist) =>
          normalizeFixtureClubName(finalist.club) ===
          normalizeFixtureClubName(clubName)
      );
      if (finalists.length === 2 && userFinalist) {
        const [homeTeam, awayTeam] = finalists.map((finalist) => finalist.club);
        const fixtureId = getEuropeanFinalFixtureId(
          leaguePhaseCompetition,
          seasonYear
        );
        const recorded = playedResults.get(fixtureId);
        const isHome =
          normalizeFixtureClubName(homeTeam) ===
          normalizeFixtureClubName(clubName);
        const opponent = isHome ? awayTeam : homeTeam;
        const finalDate = getEuropeanFinalDate(
          leaguePhaseCompetition,
          seasonYear
        );
        allFixtures.push({
          id: fixtureId,
          date: finalDate,
          time: "21:00",
          timezone: "Europe",
          comp: "continental",
          compName: cupName,
          round: "Final",
          homeTeam,
          awayTeam,
          isHome,
          opponent,
          opponentPos: 0,
          venue: "Neutral venue",
          status: recorded ? "played" : "upcoming",
          score: recorded?.score,
          result: recorded?.result,
          restDays: 7,
          daysFromNow: daysBetween(
            formatLocalDate(startDate),
            finalDate
          ),
          badges: [leaguePhaseCompetition.toUpperCase(), "TV"],
          weather: "Clear 15°C",
          europeanKnockoutTieId: "final",
          europeanKnockoutRound: "final",
        });
      }
      return;
    }

    const cupId: CupCompetitionId =
      /carabao|efl cup/i.test(cupName)
        ? "efl_cup"
        : /fa cup/i.test(cupName)
          ? "fa_cup"
          : "domestic_cup";
    const rules =
      cupId === "efl_cup"
        ? EFL_CUP_RULES
        : cupId === "fa_cup"
          ? FA_CUP_RULES
          : getDomesticCupRules(cupName, teams.length);
    for (const round of rules.rounds) {
      const roundNumber = round.round;
      const drawnMatches: CupDrawMatch[] = getStoredCupDraw(
        cupId,
        roundNumber,
        seasonYear
      );
      const matchIndex = drawnMatches.findIndex(
        (m) =>
          !m.isBye &&
          (normalizeFixtureClubName(m.home) ===
            normalizeFixtureClubName(clubName) ||
            normalizeFixtureClubName(m.away) ===
              normalizeFixtureClubName(clubName))
      );
      if (matchIndex < 0) continue;
      const match = drawnMatches[matchIndex];
      const legs = Array.from({ length: round.legs }, (_, index) =>
        (index + 1) as 1 | 2
      );

      for (const leg of legs) {
        const isSecondLeg = leg === 2;
        const homeTeam = isSecondLeg ? match.away : match.home;
        const awayTeam = isSecondLeg ? match.home : match.away;
        const isHome =
          normalizeFixtureClubName(homeTeam) ===
          normalizeFixtureClubName(clubName);
        const opponent = isHome ? awayTeam : homeTeam;
        const fixtureId = isSecondLeg ? `${match.id}-leg2` : match.id;
        const recorded = playedResults.get(fixtureId);
        const storedLegScore =
          round.legs === 1
            ? match.score
            : isSecondLeg
              ? match.secondLegScore
              : match.firstLegScore;
        const fixtureScore = recorded?.score ?? (
          storedLegScore
            ? isSecondLeg
              ? storedLegScore.replace(/^(\d+)-(\d+)/, "$2-$1")
              : storedLegScore
            : undefined
        );
        const parsedScore = fixtureScore
          ? /^(\d+)-(\d+)/.exec(fixtureScore)
          : null;
        const legResult = parsedScore
          ? Number(parsedScore[1]) === Number(parsedScore[2])
            ? "D"
            : (isHome
                ? Number(parsedScore[1]) > Number(parsedScore[2])
                : Number(parsedScore[2]) > Number(parsedScore[1]))
              ? "W"
              : "L"
          : undefined;

        allFixtures.push({
          id: fixtureId,
          date: getCupMatchFixtureDate(
            cupId,
            roundNumber,
            matchIndex,
            leg,
            seasonYear
          ),
          time: "20:00",
          comp: "cup",
          compName: cupName,
          round:
            round.legs === 2 && cupId !== "domestic_cup"
              ? `${round.name} · Leg ${leg}`
              : round.name,
          homeTeam,
          awayTeam,
          isHome,
          opponent,
          opponentPos: ((Math.abs(roundNumber) * 4) % opponents.length) + 1,
          venue: match.neutralVenue
            ? "Wembley"
            : isHome
              ? homeStadium ?? CLUB_STADIUMS[clubName] ?? `${clubName} Stadium`
              : CLUB_STADIUMS[opponent] ?? `${opponent} Stadium`,
          status: recorded || storedLegScore ? "played" : "upcoming",
          score: fixtureScore,
          result:
            recorded?.result ??
            legResult ??
            (round.legs === 1 && match.winner
              ? normalizeFixtureClubName(match.winner) ===
                normalizeFixtureClubName(clubName)
                ? "W"
                : "L"
              : undefined),
          restDays: 3,
          daysFromNow:
            30 + Math.max(0, roundNumber) * 28 + (isSecondLeg ? 21 : 0),
          badges: ["CUP"],
          weather: "Clear 15°C",
          cupId,
          cupSeasonYear: seasonYear,
          cupRoundNumber: roundNumber,
          cupLeg: round.legs === 2 ? leg : undefined,
        });
      }
    }
  });

  allFixtures.push(
    ...getLeaguePlayoffFixtures(leagueName, teams, seasonYear, clubName)
  );

  const europeanPlayoffDrawDates = (
    ["ucl", "uel", "uecl"] as const
  ).flatMap((competition) => {
    const hasParticipants =
      europeanQualification?.[competition] ||
      europeanTeams.some((club) => club[competition]);
    if (!hasParticipants) return [];
    const date = getEuropeanPlayoffDrawDate(competition, seasonYear);
    return date ? [date] : [];
  });
  const europeanKnockoutDrawDates = (
    ["ucl", "uel", "uecl"] as const
  ).flatMap((competition) => {
    const hasParticipants =
      europeanQualification?.[competition] ||
      europeanTeams.some((club) => club[competition]);
    if (!hasParticipants) return [];
    const rounds: EuropeanKnockoutDrawRound[] = [
      "round_of_16",
      "quarter_final",
      "semi_final",
    ];
    return rounds.flatMap((round) => {
      const date = getEuropeanKnockoutDrawDate(
        competition,
        seasonYear,
        round
      );
      return date ? [date] : [];
    });
  });
  const continentalMatchDates = allFixtures
    .filter((fixture) => fixture.comp === "continental")
    .map((fixture) => fixture.date);
  const cupDrawDates = getCupDrawCalendarEvents(
    cupCompetitions,
    seasonYear,
    teams.length,
    isUclQualificationParticipant,
    continentalMatchDates
  ).map((event) => event.date);

  rescheduleLeagueFixtures(
    allFixtures,
    formatLocalDate(startDate),
    formatLocalDate(seasonEndDate),
    Array.from(
      new Set([
        ...cupDrawDates,
        ...getScheduledCupFixtureDates(cupCompetitions, seasonYear, teams.length),
        ...europeanPlayoffDrawDates,
        ...europeanKnockoutDrawDates,
      ])
    ),
    `matchday_league_schedule:${seasonYear}:${normalizeFixtureClubName(leagueName)}:${normalizeFixtureClubName(clubName)}`
  );
  allFixtures.sort((a, b) => a.date.localeCompare(b.date));
  for (let index = 1; index < allFixtures.length; index += 1) {
    const previous = allFixtures[index - 1];
    const current = allFixtures[index];
    current.restDays = daysBetween(previous.date, current.date);
    if (current.restDays < 3) {
      if (!current.badges.includes("CONG")) current.badges.push("CONG");
    } else {
      current.badges = current.badges.filter((badge) => badge !== "CONG");
    }
  }
  for (const f of allFixtures) {
    const recorded = playedResults.get(f.id);
    if (recorded) {
      f.status = "played";
      f.score = recorded.score;
      f.result = recorded.result;
      if (
        f.comp === "league" &&
        recorded.homeClub &&
        recorded.awayClub
      ) {
        f.homeTeam = recorded.homeClub;
        f.awayTeam = recorded.awayClub;
        f.isHome =
          normalizeFixtureClubName(recorded.homeClub) ===
          normalizeFixtureClubName(clubName);
        f.opponent = f.isHome ? recorded.awayClub : recorded.homeClub;
      }
    }
  }
  const nextFixture = allFixtures.find((f) => f.status !== "played");
  if (nextFixture) {
    nextFixture.status = "next";
  }
  return allFixtures;
}

const STORAGE_KEY = "matchday_played_results";
const HEAD_TO_HEAD_HISTORY_KEY = "matchday_head_to_head_v1:";
export const HEAD_TO_HEAD_HISTORY_UPDATED_EVENT =
  "matchday-head-to-head-history-updated";
let activeCareerSaveId: string | null = null;

export interface RecordedFixtureResult {
  score: string;
  result: "W" | "D" | "L";
  aiSubstitutions?: { home: number; away: number };
  comp?: FixtureComp;
  continentalCompetition?: EuropeanLeaguePhaseCompetition;
  europeanPlayoffTieId?: string;
  europeanKnockoutTieId?: string;
  europeanKnockoutRound?: EuropeanKnockoutDrawRound | "final";
  homeClub?: string;
  awayClub?: string;
  homeScore?: number;
  awayScore?: number;
  winnerClub?: string;
}

export interface RecordedEuropeanFixtureResult {
  fixtureId: string;
  result: RecordedFixtureResult;
}

function loadPlayedResults(): Map<string, RecordedFixtureResult> {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      return new Map(
        JSON.parse(raw) as [string, RecordedFixtureResult][]
      );
    }
  } catch {
    // ignore storage errors
  }
  return new Map();
}

const playedResults = loadPlayedResults();
const recordedFixtureViews = new WeakMap<
  FixtureItem[],
  { resultsVersion: number; fixtures: FixtureItem[] }
>();
const playedResultsPersister = createBatchedPersister(() => {
  const savedResults = JSON.stringify(Array.from(playedResults.entries()));
  measureSync("persistPlayedResults", () => {
    if (activeCareerSaveId) {
      careerStorage.setItem(
        `matchday_played_results_v1:${activeCareerSaveId}`,
        savedResults
      );
    } else {
      sessionStorage.setItem(STORAGE_KEY, savedResults);
    }
  });
});
let userResultsVersion = 0;

function isRecordedFixtureResult(
  value: unknown
): value is RecordedFixtureResult {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return (
    "score" in value &&
    typeof value.score === "string" &&
    "result" in value &&
    (value.result === "W" || value.result === "D" || value.result === "L")
  );
}

function parsePlayedResults(raw: string): Map<string, RecordedFixtureResult> {
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error("Saved match results must be an array.");
  }
  const entries: [string, RecordedFixtureResult][] = [];
  for (const entry of parsed) {
    if (
      !Array.isArray(entry) ||
      typeof entry[0] !== "string" ||
      !isRecordedFixtureResult(entry[1])
    ) {
      throw new Error("Saved match result data is invalid.");
    }
    entries.push([entry[0], entry[1]]);
  }
  return new Map(entries);
}

export async function initializeCareerMatchData(saveId: string): Promise<void> {
  const key = `matchday_played_results_v1:${saveId}`;
  const savedResults = careerStorage.getItem(key);
  const legacySessionResults =
    typeof sessionStorage === "undefined"
      ? null
      : sessionStorage.getItem(STORAGE_KEY);
  const resultData = savedResults ?? legacySessionResults;
  const loadedResults = resultData ? parsePlayedResults(resultData) : new Map();

  if (savedResults === null && legacySessionResults !== null) {
    careerStorage.setItem(key, legacySessionResults);
    await flushCareerStorage();
  }
  if (legacySessionResults !== null && typeof sessionStorage !== "undefined") {
    sessionStorage.removeItem(STORAGE_KEY);
  }

  activeCareerSaveId = saveId;
  playedResults.clear();
  for (const [fixtureId, result] of loadedResults) {
    playedResults.set(fixtureId, result);
  }
  userResultsVersion += 1;
}

export function getUserResultsVersion(): number {
  return userResultsVersion;
}

export function getPlayedResultsCount(): number {
  return playedResults.size;
}

export function beginPlayedResultsBatch(): () => void {
  return playedResultsPersister.beginBatch();
}

export function withRecordedFixtureResults(
  fixtures: FixtureItem[],
  resultsVersion: number
): FixtureItem[] {
  const cached = recordedFixtureViews.get(fixtures);
  if (cached?.resultsVersion === resultsVersion) return cached.fixtures;
  const updatedFixtures = fixtures.map((fixture) => {
    const result = getRecordedFixtureResult(fixture.id);
    return result
      ? {
          ...fixture,
          status: "played" as const,
          score: result.score,
          result: result.result,
        }
      : fixture;
  });
  recordedFixtureViews.set(fixtures, {
    resultsVersion,
    fixtures: updatedFixtures,
  });
  return updatedFixtures;
}

export function getRecordedFixtureResult(
  fixtureId: string
): RecordedFixtureResult | undefined {
  return playedResults.get(fixtureId);
}

function getHeadToHeadHistoryStorageKey(saveId: string): string {
  return `${HEAD_TO_HEAD_HISTORY_KEY}${saveId}`;
}

export function getRecordedHeadToHeadHistory(
  saveId: string
): HeadToHeadRecord[] {
  const raw = careerStorage.getItem(getHeadToHeadHistoryStorageKey(saveId));
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error("Saved head-to-head history must be an array.");
  }
  const records = parsed.map((entry): HeadToHeadRecord => {
    if (
      !entry ||
      typeof entry !== "object" ||
      Array.isArray(entry)
    ) {
      throw new Error("Saved head-to-head history contains an invalid record.");
    }
    const record = entry as Record<string, unknown>;
    if (
      typeof record.id !== "string" ||
      typeof record.date !== "string" ||
      typeof record.competition !== "string" ||
      typeof record.home !== "string" ||
      typeof record.away !== "string" ||
      typeof record.score !== "string"
    ) {
      throw new Error("Saved head-to-head history contains an invalid record.");
    }
    return {
      id: record.id,
      date: record.date,
      competition: record.competition,
      home: record.home,
      away: record.away,
      score: record.score,
    };
  });
  return mergeFullHeadToHeadRecords([], records);
}

export async function archiveHeadToHeadFixtures(
  saveId: string,
  trackedClub: string,
  fixtures: FixtureItem[],
  historicalRecords: HeadToHeadRecord[] = []
): Promise<void> {
  const additions = fixtures.flatMap((fixture) => {
    const result = getRecordedFixtureResult(fixture.id);
    const score = result?.score ?? fixture.score;
    if (
      !score ||
      (normalizeFixtureClubName(trackedClub) !==
        normalizeFixtureClubName(fixture.homeTeam) &&
        normalizeFixtureClubName(trackedClub) !==
          normalizeFixtureClubName(fixture.awayTeam))
    ) {
      return [];
    }
    return [{
      id: `${fixture.date}:${fixture.id}`,
      date: fixture.date,
      competition: fixture.compName,
      home: result?.homeClub ?? fixture.homeTeam,
      away: result?.awayClub ?? fixture.awayTeam,
      score,
    }];
  });
  const trackedHistory = historicalRecords.filter(
    (record) =>
      normalizeFixtureClubName(record.home) ===
        normalizeFixtureClubName(trackedClub) ||
      normalizeFixtureClubName(record.away) ===
        normalizeFixtureClubName(trackedClub)
  );
  if (additions.length === 0 && trackedHistory.length === 0) return;

  const history = getRecordedHeadToHeadHistory(saveId);
  const historyById = new Map(history.map((record) => [record.id, record]));
  const recordsToMerge = [
    ...trackedHistory.filter((record) => !historyById.has(record.id)),
    ...additions.filter((record) => {
      const previous = historyById.get(record.id);
      return (
        !previous ||
        previous.date !== record.date ||
        previous.competition !== record.competition ||
        previous.home !== record.home ||
        previous.away !== record.away ||
        previous.score !== record.score
      );
    }),
  ];
  if (recordsToMerge.length === 0) return;
  careerStorage.setItem(
    getHeadToHeadHistoryStorageKey(saveId),
    JSON.stringify(mergeFullHeadToHeadRecords(history, recordsToMerge))
  );
  await flushCareerStorage();
  dispatchCareerEvent(new Event(HEAD_TO_HEAD_HISTORY_UPDATED_EVENT));
}

function persistHeadToHeadResult(
  fixtureId: string,
  score: string,
  meta: {
    date?: string;
    competitionName?: string;
    headToHeadTrackedClub?: string;
    homeClub?: string;
    awayClub?: string;
  }
): void {
  const { date, competitionName, headToHeadTrackedClub, homeClub, awayClub } =
    meta;
  if (
    !activeCareerSaveId ||
    !date ||
    !competitionName ||
    !headToHeadTrackedClub ||
    !homeClub ||
    !awayClub ||
    (normalizeFixtureClubName(headToHeadTrackedClub) !==
      normalizeFixtureClubName(homeClub) &&
      normalizeFixtureClubName(headToHeadTrackedClub) !==
        normalizeFixtureClubName(awayClub))
  ) {
    return;
  }

  const storageKey = getHeadToHeadHistoryStorageKey(activeCareerSaveId);
  const history = getRecordedHeadToHeadHistory(activeCareerSaveId);
  const nextHistory = mergeFullHeadToHeadRecords(history, [
    {
      id: `${date}:${fixtureId}`,
      date,
      competition: competitionName,
      home: homeClub,
      away: awayClub,
      score,
    },
  ]);
  careerStorage.setItem(storageKey, JSON.stringify(nextHistory));
  dispatchCareerEvent(new Event(HEAD_TO_HEAD_HISTORY_UPDATED_EVENT));
}

export function clearEuropeanKnockoutResults(
  competition: EuropeanCompetitionId,
  seasonYear: number
): void {
  clearEuropeanKnockoutResultsFromRound(
    competition,
    seasonYear,
    "round_of_16"
  );
}

export function clearEuropeanKnockoutResultsFromRound(
  competition: EuropeanCompetitionId,
  seasonYear: number,
  fromRound: EuropeanKnockoutDrawRound
): void {
  const rounds: EuropeanKnockoutDrawRound[] = [
    "round_of_16",
    "quarter_final",
    "semi_final",
  ];
  const firstRoundIndex = rounds.indexOf(fromRound);
  const roundsToClear = rounds.slice(firstRoundIndex);
  const fixturePrefix = `fix-euro-knockout-${competition}-${seasonYear}-`;
  let changed = false;

  for (const fixtureId of playedResults.keys()) {
    const matchedRound = roundsToClear.find((round) =>
      fixtureId.startsWith(`${fixturePrefix}${round}-`)
    );
    const isFinal = fixtureId === getEuropeanFinalFixtureId(competition, seasonYear);
    if (matchedRound || isFinal) {
      playedResults.delete(fixtureId);
      changed = true;
    }
  }

  if (!changed) return;
  userResultsVersion += 1;
  playedResultsPersister.schedule();
  dispatchCareerEvent(new Event(EUROPEAN_PLAYOFF_RESULT_UPDATED_EVENT));
}

export function getRecordedEuropeanFixtureResults(): RecordedEuropeanFixtureResult[] {
  return Array.from(playedResults.entries()).flatMap(([fixtureId, result]) => {
    const match =
      /^fix-euro-(?:(?:qualification|playoff|knockout|final)-)?(ucl|uel|uecl)-(\d+)/.exec(
        fixtureId
      );
    if (!match || (result.comp && result.comp !== "continental")) {
      return [];
    }
    return [{
      fixtureId,
      result: {
        ...result,
        continentalCompetition:
          result.continentalCompetition ??
          (match[1] as EuropeanLeaguePhaseCompetition),
      },
    }];
  });
}

export function getRecordedEuropeanCompetitionChampion(
  competition: EuropeanLeaguePhaseCompetition,
  seasonYear: number
): string | undefined {
  return playedResults.get(
    getEuropeanFinalFixtureId(competition, seasonYear)
  )?.winnerClub;
}

export function getEuropeanPlayoffFixtureId(
  competition: EuropeanLeaguePhaseCompetition,
  seasonYear: number,
  tieId: string,
  leg: 1 | 2
): string {
  return `fix-euro-playoff-${competition}-${seasonYear}-${tieId}-leg${leg}`;
}

export function getEuropeanPlayoffPenaltyShootoutScore(
  fixtureId: string
): { home: number; away: number } {
  const seed = Array.from(fixtureId).reduce(
    (value, char) => Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0,
    2166136261
  );
  const home = 3 + (seed % 3);
  let away = 3 + ((seed >>> 5) % 3);
  if (home === away) away = (away % 5) + 1;
  return { home, away };
}

function getEuropeanClubRating(
  clubName: string,
  teamRoster: CupDrawTeamRosterEntry[]
): number {
  return (
    teamRoster.find(
      (team) =>
        normalizeFixtureClubName(team.club_name) ===
        normalizeFixtureClubName(clubName)
    )?.ovr ?? 75
  );
}

function simulateEuropeanFixture(
  fixtureId: string,
  date: string,
  homeClub: string,
  awayClub: string,
  teamRoster: CupDrawTeamRosterEntry[],
  requiresWinner = false,
  healthContext?: MatchSimulationHealthContext
): ReturnType<typeof simulateSkippedMatch> {
  return simulateSkippedMatch(
    {
      id: fixtureId,
      date,
      time: "20:00",
      comp: "continental",
      compName: "European Competition",
      round: "",
      homeTeam: homeClub,
      awayTeam: awayClub,
      isHome: true,
      opponent: awayClub,
      opponentPos: 1,
      venue: "",
      status: "upcoming",
      restDays: 4,
      daysFromNow: 0,
      badges: [],
      weather: "",
    },
    {
      saveSeed: `${fixtureId}-${date}-${homeClub}-${awayClub}`,
      myRating: getEuropeanClubRating(homeClub, teamRoster),
      oppRating: getEuropeanClubRating(awayClub, teamRoster),
      requiresWinner,
      healthContext,
    }
  );
}

export function getContinentalPlayoffRoundWinners(
  competition: EuropeanLeaguePhaseCompetition,
  seasonYear: number
): ContinentalKnockoutDrawTeam[] {
  const draw = getStoredContinentalPlayoffDraw(competition, seasonYear);
  if (!draw) return [];

  return draw.ties.flatMap((tie) => {
    const firstLeg = playedResults.get(
      getEuropeanPlayoffFixtureId(competition, seasonYear, tie.id, 1)
    );
    const secondLeg = playedResults.get(
      getEuropeanPlayoffFixtureId(competition, seasonYear, tie.id, 2)
    );
    const firstScore = firstLeg && getStoredFixtureScores(firstLeg);
    const secondScore = secondLeg && getStoredFixtureScores(secondLeg);
    if (!firstScore || !secondScore) return [];

    const seededGoals = firstScore.awayScore + secondScore.homeScore;
    const unseededGoals = firstScore.homeScore + secondScore.awayScore;
    const shootout = getEuropeanPlayoffPenaltyShootoutScore(
      getEuropeanPlayoffFixtureId(competition, seasonYear, tie.id, 2)
    );
    const winner =
      seededGoals === unseededGoals
        ? secondLeg.winnerClub ??
          (shootout.home > shootout.away
            ? tie.seededTeam.club
            : tie.unseededTeam.club)
        : seededGoals > unseededGoals
          ? tie.seededTeam.club
          : tie.unseededTeam.club;
    const team =
      normalizeFixtureClubName(winner) ===
      normalizeFixtureClubName(tie.seededTeam.club)
        ? tie.seededTeam
        : tie.unseededTeam;
    return [{ club: team.club, pos: team.pos }];
  });
}

export function simulateEuropeanPlayoffMatchesThroughDate(
  currentDate: string,
  userClubName: string,
  europeanTeams: CupDrawTeamRosterEntry[] = [],
  includeUserClubMatches = false,
  healthContext?: MatchSimulationHealthContext
): number {
  const seasonYear = getSeasonStartYear(currentDate);
  const competitions: EuropeanLeaguePhaseCompetition[] = [
    "ucl",
    "uel",
    "uecl",
  ];
  let simulatedCount = 0;

  for (const competition of competitions) {
    const draw = getStoredContinentalPlayoffDraw(competition, seasonYear);
    const matchDates = getEuropeanPlayoffMatchDates(competition, seasonYear);
    if (!draw || !matchDates) continue;

    for (const tie of draw.ties) {
      for (const leg of [1, 2] as const) {
        const date = matchDates[leg - 1];
        const fixtureId = getEuropeanPlayoffFixtureId(
          competition,
          seasonYear,
          tie.id,
          leg
        );
        const homeClub = leg === 1 ? tie.unseededTeam.club : tie.seededTeam.club;
        const awayClub = leg === 1 ? tie.seededTeam.club : tie.unseededTeam.club;
        if (
          date > currentDate ||
          playedResults.has(fixtureId) ||
          (!includeUserClubMatches &&
            (normalizeFixtureClubName(homeClub) ===
              normalizeFixtureClubName(userClubName) ||
              normalizeFixtureClubName(awayClub) ===
                normalizeFixtureClubName(userClubName)))
        ) {
          continue;
        }

        const result = simulateEuropeanFixture(
          fixtureId,
          date,
          homeClub,
          awayClub,
          europeanTeams,
          false,
          healthContext
        );
        recordFixtureResult(
          fixtureId,
          result.homeScore,
          result.awayScore,
          true,
          result.penalties,
          {
            comp: "continental",
            homeClub,
            awayClub,
            continentalCompetition: competition,
            europeanPlayoffTieId: tie.id,
            aiSubstitutions: {
              home: result.substitutions.my,
              away: result.substitutions.opponent,
            },
          }
        );
        simulatedCount += 1;
      }
    }
  }

  return simulatedCount;
}

export function simulateEuropeanKnockoutMatchesThroughDate(
  currentDate: string,
  userClubName: string,
  europeanTeams: CupDrawTeamRosterEntry[] = [],
  includeUserClubMatches = false,
  healthContext?: MatchSimulationHealthContext
): number {
  const seasonYear = getSeasonStartYear(currentDate);
  const competitions: EuropeanLeaguePhaseCompetition[] = [
    "ucl",
    "uel",
    "uecl",
  ];
  const rounds: EuropeanKnockoutDrawRound[] = [
    "round_of_16",
    "quarter_final",
    "semi_final",
  ];
  let simulatedCount = 0;

  for (const competition of competitions) {
    for (const round of rounds) {
      const draw = getStoredContinentalKnockoutDraw(
        competition,
        seasonYear,
        round
      );
      if (!draw) continue;
      for (const tie of draw.ties) {
        const matchDates = getEuropeanKnockoutMatchDates(
          competition,
          seasonYear,
          round,
          tie.seededTeam.club,
          tie.unseededTeam.club
        );
        for (const leg of [1, 2] as const) {
          const date = matchDates[leg - 1];
          const fixtureId = getEuropeanKnockoutFixtureId(
            competition,
            seasonYear,
            round,
            tie.id,
            leg
          );
          const homeClub =
            leg === 1 ? tie.unseededTeam.club : tie.seededTeam.club;
          const awayClub =
            leg === 1 ? tie.seededTeam.club : tie.unseededTeam.club;
          if (
            date > currentDate ||
            playedResults.has(fixtureId) ||
            (!includeUserClubMatches &&
              (normalizeFixtureClubName(homeClub) ===
                normalizeFixtureClubName(userClubName) ||
                normalizeFixtureClubName(awayClub) ===
                  normalizeFixtureClubName(userClubName)))
          ) {
            continue;
          }
          const result = simulateEuropeanFixture(
            fixtureId,
            date,
            homeClub,
            awayClub,
            europeanTeams,
            false,
            healthContext
          );
          recordFixtureResult(
            fixtureId,
            result.homeScore,
            result.awayScore,
            true,
            result.penalties,
            {
              comp: "continental",
              homeClub,
              awayClub,
              continentalCompetition: competition,
              europeanKnockoutTieId: tie.id,
              europeanKnockoutRound: round,
              aiSubstitutions: {
                home: result.substitutions.my,
                away: result.substitutions.opponent,
              },
            }
          );
          simulatedCount += 1;
        }
      }
    }

    const finalists = getContinentalKnockoutRoundWinners(
      competition,
      seasonYear,
      "semi_final"
    );
    const finalDate = getEuropeanFinalDate(competition, seasonYear);
    const finalFixtureId = getEuropeanFinalFixtureId(
      competition,
      seasonYear
    );
    if (
      finalists.length !== 2 ||
      finalDate > currentDate ||
      playedResults.has(finalFixtureId) ||
      finalists.some(
        (finalist) =>
          normalizeFixtureClubName(finalist.club) ===
          normalizeFixtureClubName(userClubName)
      )
    ) {
      continue;
    }

    const [homeClub, awayClub] = finalists.map((finalist) => finalist.club);
    const result = simulateEuropeanFixture(
      finalFixtureId,
      finalDate,
      homeClub,
      awayClub,
      europeanTeams,
      true,
      healthContext
    );
    recordFixtureResult(
      finalFixtureId,
      result.homeScore,
      result.awayScore,
      true,
      result.penalties,
      {
        comp: "continental",
        homeClub,
        awayClub,
        continentalCompetition: competition,
        europeanKnockoutTieId: "final",
        europeanKnockoutRound: "final",
        aiSubstitutions: {
          home: result.substitutions.my,
          away: result.substitutions.opponent,
        },
      }
    );
    simulatedCount += 1;
  }

  return simulatedCount;
}

export function getContinentalKnockoutRoundWinners(
  competition: EuropeanLeaguePhaseCompetition,
  seasonYear: number,
  round: EuropeanKnockoutDrawRound
): ContinentalKnockoutDrawTeam[] {
  const draw = getStoredContinentalKnockoutDraw(
    competition,
    seasonYear,
    round
  );
  if (!draw) return [];

  return draw.ties.flatMap((tie) => {
    const firstLeg = playedResults.get(
      getEuropeanKnockoutFixtureId(
        competition,
        seasonYear,
        round,
        tie.id,
        1
      )
    );
    const secondLeg = playedResults.get(
      getEuropeanKnockoutFixtureId(
        competition,
        seasonYear,
        round,
        tie.id,
        2
      )
    );
    const firstScore = firstLeg && getStoredFixtureScores(firstLeg);
    const secondScore = secondLeg && getStoredFixtureScores(secondLeg);
    if (!firstLeg || !secondLeg || !firstScore || !secondScore) return [];

    const winner = getContinentalKnockoutAggregateWinner(
      tie.seededTeam.club,
      tie.unseededTeam.club,
      {
        ...firstLeg,
        homeClub: firstLeg.homeClub ?? tie.unseededTeam.club,
        awayClub: firstLeg.awayClub ?? tie.seededTeam.club,
        homeScore: firstScore.homeScore,
        awayScore: firstScore.awayScore,
      },
      {
        ...secondLeg,
        homeClub: secondLeg.homeClub ?? tie.seededTeam.club,
        awayClub: secondLeg.awayClub ?? tie.unseededTeam.club,
        homeScore: secondScore.homeScore,
        awayScore: secondScore.awayScore,
      }
    );
    if (!winner) return [];
    return [
      normalizeFixtureClubName(winner) ===
      normalizeFixtureClubName(tie.seededTeam.club)
        ? tie.seededTeam
        : tie.unseededTeam,
    ];
  });
}

export function reconcileContinentalKnockoutDraws(
  competition: EuropeanLeaguePhaseCompetition,
  seasonYear: number,
  currentDate: string
): boolean {
  let changed = false;
  for (const [round, previousRound, expectedCount] of [
    ["quarter_final", "round_of_16", 8],
    ["semi_final", "quarter_final", 4],
  ] as const) {
    const storedDraw = getStoredContinentalKnockoutDraw(
      competition,
      seasonYear,
      round
    );
    if (!storedDraw) continue;

    const advancingTeams = getContinentalKnockoutRoundWinners(
      competition,
      seasonYear,
      previousRound
    );
    if (advancingTeams.length !== expectedCount) continue;

    const expectedClubs = advancingTeams
      .map((team) => normalizeFixtureClubName(team.club))
      .sort();
    const drawnClubs = storedDraw.ties
      .flatMap((tie) => [tie.seededTeam.club, tie.unseededTeam.club])
      .map(normalizeFixtureClubName)
      .sort();
    if (
      expectedClubs.length === drawnClubs.length &&
      expectedClubs.every((club, index) => club === drawnClubs[index])
    ) {
      continue;
    }

    clearEuropeanKnockoutResultsFromRound(
      competition,
      seasonYear,
      round
    );
    clearContinentalKnockoutDrawsFromRound(
      competition,
      seasonYear,
      round
    );
    const drawDate = getEuropeanKnockoutDrawDate(
      competition,
      seasonYear,
      round
    );
    if (drawDate && currentDate >= drawDate) {
      performContinentalKnockoutDraw(
        competition,
        seasonYear,
        round,
        currentDate,
        advancingTeams
      );
    }
    changed = true;
  }
  return changed;
}

async function advanceUnfollowedEuropeanCompetitionsThroughDate(
  currentDate: string,
  userClubName: string,
  europeanTeams: CupDrawTeamRosterEntry[],
  userFixtures: FixtureItem[],
  includeUserCompetitions: boolean,
  healthContext?: MatchSimulationHealthContext,
  signal?: AbortSignal
): Promise<boolean> {
  const seasonYear = getSeasonStartYear(currentDate);
  const competitions: EuropeanLeaguePhaseCompetition[] = [
    "ucl",
    "uel",
    "uecl",
  ];
  const standingsTeams = europeanTeams.map((club) => ({
    club_name: club.club_name,
    ucl: club.ucl === true,
    uel: club.uel === true,
    uecl: club.uecl === true,
  }));
  const rowsByCompetition = new Map(
    competitions.map((competition) => [
      competition,
      getContinentalStandings(competition, standingsTeams),
    ])
  );
  const isUserParticipant = (competition: EuropeanLeaguePhaseCompetition) =>
    europeanTeams.some(
      (club) =>
        normalizeFixtureClubName(club.club_name) ===
          normalizeFixtureClubName(userClubName) &&
        club[competition] === true
    ) ||
    userFixtures.some(
      (fixture) =>
        fixture.comp === "continental" &&
        !fixture.cupId &&
        getEuropeanCompetitionId(fixture.compName) === competition
    );
  let updatedAny = false;

  for (const competition of competitions) {
    if (signal?.aborted) return updatedAny;
    updatedAny =
      reconcileContinentalKnockoutDraws(
        competition,
        seasonYear,
        currentDate
      ) || updatedAny;
    if (isUserParticipant(competition) && !includeUserCompetitions) continue;
    const rows = rowsByCompetition.get(competition) ?? [];
    const leaguePhaseComplete =
      isEuropeanLeaguePhaseComplete(rows);
    const playoffDrawDate = getEuropeanPlayoffDrawDate(
      competition,
      seasonYear
    );
    if (
      leaguePhaseComplete &&
      playoffDrawDate &&
      playoffDrawDate <= currentDate &&
      !getStoredContinentalPlayoffDraw(competition, seasonYear)
    ) {
      performContinentalPlayoffDraw(
        competition,
        seasonYear,
        currentDate,
        rows
      );
      updatedAny = true;
    }
    if (signal) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  }

  if (signal?.aborted) return updatedAny;
  updatedAny =
    simulateEuropeanPlayoffMatchesThroughDate(
      currentDate,
      userClubName,
      europeanTeams,
      includeUserCompetitions,
      healthContext
    ) > 0 || updatedAny;

  for (const competition of competitions) {
    if (signal?.aborted) return updatedAny;
    if (isUserParticipant(competition) && !includeUserCompetitions) continue;
    const rows = rowsByCompetition.get(competition) ?? [];
    const leaguePhaseComplete = isEuropeanLeaguePhaseComplete(rows);
    const playoffWinners = getContinentalPlayoffRoundWinners(
      competition,
      seasonYear
    ).flatMap((winner) => {
      const row = rows.find(
        (standing) =>
          normalizeFixtureClubName(standing.club) ===
          normalizeFixtureClubName(winner.club)
      );
      return row ? [row] : [];
    });
    const { seededTeams, unseededTeams } =
      getContinentalRoundOf16DrawTeams(rows, playoffWinners);
    const roundOf16Date = getEuropeanKnockoutDrawDate(
      competition,
      seasonYear,
      "round_of_16"
    );
    if (
      leaguePhaseComplete &&
      roundOf16Date &&
      roundOf16Date <= currentDate &&
      !getStoredContinentalKnockoutDraw(
        competition,
        seasonYear,
        "round_of_16"
      ) &&
      seededTeams.length === 8 &&
      unseededTeams.length === 8
    ) {
      performContinentalRoundOf16Draw(
        competition,
        seasonYear,
        currentDate,
        seededTeams,
        unseededTeams
      );
      updatedAny = true;
    }
    if (signal) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  }

  if (signal?.aborted) return updatedAny;
  updatedAny =
    simulateEuropeanKnockoutMatchesThroughDate(
      currentDate,
      userClubName,
      europeanTeams,
      includeUserCompetitions,
      healthContext
    ) > 0 || updatedAny;

  for (const [round, previousRound] of [
    ["quarter_final", "round_of_16"],
    ["semi_final", "quarter_final"],
  ] as const) {
    for (const competition of competitions) {
      if (signal?.aborted) return updatedAny;
      if (isUserParticipant(competition) && !includeUserCompetitions) continue;
      const drawDate = getEuropeanKnockoutDrawDate(
        competition,
        seasonYear,
        round
      );
      const teams = getContinentalKnockoutRoundWinners(
        competition,
        seasonYear,
        previousRound
      );
      const expectedCount = round === "quarter_final" ? 8 : 4;
      if (
        drawDate &&
        drawDate <= currentDate &&
        teams.length === expectedCount &&
        !getStoredContinentalKnockoutDraw(
          competition,
          seasonYear,
          round
        )
      ) {
        performContinentalKnockoutDraw(
          competition,
          seasonYear,
          round,
          currentDate,
          teams
        );
        updatedAny = true;
      }
      if (signal) {
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
      }
    }
    if (signal?.aborted) return updatedAny;
    updatedAny =
      simulateEuropeanKnockoutMatchesThroughDate(
        currentDate,
        userClubName,
        europeanTeams,
        includeUserCompetitions,
        healthContext
      ) > 0 || updatedAny;
    if (signal) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  }

  return updatedAny;
}

export interface RecordedStandingsMatch {
  competition: "ucl" | "uel" | "uecl" | "league";
  home: string;
  away: string;
  homeScore: number;
  awayScore: number;
}

export function getRecordedLeagueResults(
  teams: string[]
): RecordedStandingsMatch[] {
  const teamNames = new Set(teams.map(normalizeFixtureClubName));
  return Array.from(playedResults.entries()).flatMap(([id, result]) => {
    if (
      result.comp !== "league" &&
      !(result.comp === undefined && /^(fix-lg-|auto-lg-|other-)/.test(id))
    ) {
      return [];
    }
    if (
      !result.homeClub ||
      !result.awayClub ||
      !teamNames.has(normalizeFixtureClubName(result.homeClub)) ||
      !teamNames.has(normalizeFixtureClubName(result.awayClub))
    ) {
      return [];
    }
    const scores = getStoredFixtureScores(result);
    return scores
      ? [{
          competition: "league" as const,
          home: result.homeClub,
          away: result.awayClub,
          ...scores,
        }]
      : [];
  });
}

export function getRecordedContinentalResults(
  competition: EuropeanLeaguePhaseCompetition
): RecordedStandingsMatch[] {
  return Array.from(playedResults.entries()).flatMap(([id, result]) => {
    if (
      result.europeanPlayoffTieId ||
      result.europeanKnockoutTieId ||
      (
      !(
        result.comp === "continental" &&
        result.continentalCompetition === competition
      ) &&
      !(result.comp === undefined && id.startsWith(`fix-euro-${competition}-`))
      )
    ) {
      return [];
    }
    if (
      !result.homeClub ||
      !result.awayClub
    ) {
      return [];
    }
    const scores = getStoredFixtureScores(result);
    return scores
      ? [{
          competition,
          home: result.homeClub,
          away: result.awayClub,
          ...scores,
        }]
      : [];
  });
}

function getStoredFixtureScores(
  result: RecordedFixtureResult
): { homeScore: number; awayScore: number } | undefined {
  if (
    result.homeScore !== undefined &&
    result.awayScore !== undefined
  ) {
    return { homeScore: result.homeScore, awayScore: result.awayScore };
  }
  const score = /^(\d+)-(\d+)/.exec(result.score);
  return score
    ? { homeScore: Number(score[1]), awayScore: Number(score[2]) }
    : undefined;
}

export function resetCareerMatchData(
  options: { preserveDraws?: boolean } = {}
): void {
  playedResultsPersister.cancel();
  playedResults.clear();
  userResultsVersion += 1;
  if (activeCareerSaveId) {
    careerStorage.setItem(
      `matchday_played_results_v1:${activeCareerSaveId}`,
      "[]"
    );
  }
  backgroundFixtureCache.clear();
  scheduleSeed = Math.floor(Math.random() * 0xffffffff);
  if (!options.preserveDraws) {
    clearStoredCupDraws();
    clearEuropeanLeaguePhaseDraws();
    clearCupDrawAutoSkipCompetitions();
    resetContinentalPlayoffDraws();
    resetContinentalKnockoutDraws();
  }
  try {
    sessionStorage.removeItem(STORAGE_KEY);
    for (let index = sessionStorage.length - 1; index >= 0; index -= 1) {
      const key = sessionStorage.key(index);
      if (key?.startsWith("matchday_league_schedule:")) {
        sessionStorage.removeItem(key);
      }
    }
  } catch {
    // ignore storage errors
  }
  resetLeagueStandings();
}

export function recordFixtureResult(
  fixtureId: string,
  homeScore: number,
  awayScore: number,
  isHome: boolean,
  penalties?: { home: number; away: number },
  meta?: {
    comp?: FixtureComp;
    homeClub?: string;
    awayClub?: string;
    cupId?: CupCompetitionId;
    cupSeasonYear?: number;
    cupLeg?: 1 | 2;
    continentalCompetition?: EuropeanLeaguePhaseCompetition;
    continentalFixtureKey?: string;
    europeanPlayoffTieId?: string;
    europeanKnockoutTieId?: string;
    europeanKnockoutRound?: EuropeanKnockoutDrawRound | "final";
    aiSubstitutions?: { home: number; away: number };
    date?: string;
    competitionName?: string;
    headToHeadTrackedClub?: string;
    notify?: boolean;
  }
): void {
  if (playedResults.has(fixtureId)) return;
  if (meta?.cupId && meta.cupSeasonYear === undefined) {
    throw new Error(`Cup result ${fixtureId} is missing its season year.`);
  }
  let shootout = penalties;
  const cupFixtureMatch =
    /^(efl_cup|fa_cup|domestic_cup|ucl_qualifying|uel_qualifying|uecl_qualifying)-r(-?\d+)-\d+(?:-leg([12]))?$/.exec(
      fixtureId
    );
  if (
    !shootout &&
    meta?.cupId &&
    meta.cupSeasonYear !== undefined &&
    cupFixtureMatch?.[1] === meta.cupId
  ) {
    const roundNumber = Number(cupFixtureMatch[2]);
    const legCount =
      meta.cupLeg !== undefined || cupFixtureMatch[3] !== undefined
        ? 2
        : getCupRoundLegCount(meta.cupId, roundNumber);
    let firstLegScores:
      | { homeScore: number; awayScore: number }
      | undefined;
    let firstLeg: RecordedFixtureResult | undefined;
    if (legCount === 2 && cupFixtureMatch[3] === "2") {
      firstLeg = playedResults.get(fixtureId.replace(/-leg2$/, ""));
      firstLegScores = firstLeg
        ? getStoredFixtureScores(firstLeg)
        : undefined;
    }
    if (firstLeg && firstLegScores && firstLeg.homeClub && firstLeg.awayClub) {
      firstLeg = {
        ...firstLeg,
        homeScore: firstLegScores.homeScore,
        awayScore: firstLegScores.awayScore,
      };
    } else {
      firstLeg = undefined;
    }
    shootout =
      getCupPenaltyShootoutScore({
        fixtureId,
        cupId: meta.cupId,
        seasonYear: meta.cupSeasonYear,
        roundLegCount: legCount,
        leg: meta.cupLeg ?? (cupFixtureMatch[3] === "2" ? 2 : 1),
        homeScore,
        awayScore,
        homeClub: meta.homeClub,
        awayClub: meta.awayClub,
        firstLeg:
          firstLeg?.homeClub &&
          firstLeg.awayClub &&
          firstLeg.homeScore !== undefined &&
          firstLeg.awayScore !== undefined
            ? {
                homeClub: firstLeg.homeClub,
                awayClub: firstLeg.awayClub,
                homeScore: firstLeg.homeScore,
                awayScore: firstLeg.awayScore,
              }
            : undefined,
      }) ?? shootout;
  }
  if (meta?.comp === "playoff" && homeScore === awayScore && !shootout) {
    const seed = Array.from(fixtureId).reduce(
      (value, char) => (Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0),
      2166136261
    );
    const homePenalties = 3 + (seed % 3);
    let awayPenalties = 3 + ((seed >>> 5) % 3);
    if (homePenalties === awayPenalties) {
      awayPenalties = (awayPenalties % 5) + 1;
    }
    shootout = { home: homePenalties, away: awayPenalties };
  }
  const myScore = isHome ? homeScore : awayScore;
  const oppScore = isHome ? awayScore : homeScore;
  let result: "W" | "D" | "L" = myScore > oppScore ? "W" : myScore < oppScore ? "L" : "D";
  let score = `${homeScore}-${awayScore}`;
  let europeanPlayoffWinner: string | undefined;
  let europeanKnockoutWinner: string | undefined;
  const europeanPlayoffLegMatch =
    /^fix-euro-playoff-(ucl|uel|uecl)-(\d+)-(.+)-leg([12])$/.exec(fixtureId);
  if (
    meta?.europeanPlayoffTieId &&
    meta.continentalCompetition &&
    meta.homeClub &&
    meta.awayClub &&
    europeanPlayoffLegMatch?.[4] === "2"
  ) {
    const firstLeg = playedResults.get(
      getEuropeanPlayoffFixtureId(
        meta.continentalCompetition,
        Number(europeanPlayoffLegMatch[2]),
        meta.europeanPlayoffTieId,
        1
      )
    );
    const firstLegScores = firstLeg
      ? getStoredFixtureScores(firstLeg)
      : undefined;
    if (firstLeg && firstLegScores && firstLeg.homeClub && firstLeg.awayClub) {
      const totals = new Map<string, number>([
        [firstLeg.homeClub, firstLegScores.homeScore],
        [firstLeg.awayClub, firstLegScores.awayScore],
      ]);
      totals.set(
        meta.homeClub,
        (totals.get(meta.homeClub) ?? 0) + homeScore
      );
      totals.set(
        meta.awayClub,
        (totals.get(meta.awayClub) ?? 0) + awayScore
      );
      const homeTotal = totals.get(meta.homeClub) ?? 0;
      const awayTotal = totals.get(meta.awayClub) ?? 0;
      if (homeTotal === awayTotal) {
        shootout ??= getEuropeanPlayoffPenaltyShootoutScore(fixtureId);
        score = `${score} (${shootout.home}-${shootout.away}p)`;
        europeanPlayoffWinner =
          shootout.home > shootout.away ? meta.homeClub : meta.awayClub;
      } else {
        europeanPlayoffWinner =
          homeTotal > awayTotal ? meta.homeClub : meta.awayClub;
      }
    }
  }
  if (
    meta?.europeanKnockoutTieId &&
    meta.europeanKnockoutRound &&
    meta.europeanKnockoutRound !== "final" &&
    meta.continentalCompetition &&
    meta.homeClub &&
    meta.awayClub &&
    fixtureId.endsWith("-leg2")
  ) {
    const firstLeg = playedResults.get(
      getEuropeanKnockoutFixtureId(
        meta.continentalCompetition,
        Number(
          /^fix-euro-knockout-(?:ucl|uel|uecl)-(\d+)-/.exec(fixtureId)?.[1]
        ),
        meta.europeanKnockoutRound,
        meta.europeanKnockoutTieId,
        1
      )
    );
    const firstLegScores = firstLeg
      ? getStoredFixtureScores(firstLeg)
      : undefined;
    if (firstLeg && firstLegScores && firstLeg.homeClub && firstLeg.awayClub) {
      const totals = new Map<string, number>([
        [firstLeg.homeClub, firstLegScores.homeScore],
        [firstLeg.awayClub, firstLegScores.awayScore],
      ]);
      totals.set(meta.homeClub, (totals.get(meta.homeClub) ?? 0) + homeScore);
      totals.set(meta.awayClub, (totals.get(meta.awayClub) ?? 0) + awayScore);
      const homeTotal = totals.get(meta.homeClub) ?? 0;
      const awayTotal = totals.get(meta.awayClub) ?? 0;
      if (homeTotal === awayTotal) {
        shootout ??= getEuropeanPlayoffPenaltyShootoutScore(fixtureId);
        score = `${score} (${shootout.home}-${shootout.away}p)`;
        europeanKnockoutWinner =
          shootout.home > shootout.away ? meta.homeClub : meta.awayClub;
      } else {
        europeanKnockoutWinner =
          homeTotal > awayTotal ? meta.homeClub : meta.awayClub;
      }
    }
  }
  if (shootout) {
    if (homeScore === awayScore) {
      const myPen = isHome ? shootout.home : shootout.away;
      const oppPen = isHome ? shootout.away : shootout.home;
      result = myPen > oppPen ? "W" : "L";
    }
    if (!score.includes("p)")) {
      score = formatScoreWithPenalties(
        `${homeScore}-${awayScore}`,
        shootout
      );
    }
  }
  const europeanFinalWinner =
    meta?.europeanKnockoutRound === "final" &&
    meta.homeClub &&
    meta.awayClub
      ? homeScore === awayScore
        ? shootout && shootout.home !== shootout.away
          ? shootout.home > shootout.away
            ? meta.homeClub
            : meta.awayClub
          : undefined
        : homeScore > awayScore
          ? meta.homeClub
          : meta.awayClub
      : undefined;
  const winnerClub =
    europeanPlayoffWinner ??
    europeanKnockoutWinner ??
    europeanFinalWinner ??
    (meta?.comp === "playoff" && meta.homeClub && meta.awayClub
      ? homeScore === awayScore
        ? shootout && shootout.home > shootout.away
          ? meta.homeClub
          : meta.awayClub
        : homeScore > awayScore
          ? meta.homeClub
          : meta.awayClub
      : undefined);
  playedResults.set(fixtureId, {
    score,
    result,
    aiSubstitutions: meta?.aiSubstitutions,
    comp: meta?.comp,
    continentalCompetition: meta?.continentalCompetition,
    europeanPlayoffTieId: meta?.europeanPlayoffTieId,
    europeanKnockoutTieId: meta?.europeanKnockoutTieId,
    europeanKnockoutRound: meta?.europeanKnockoutRound,
    homeClub: meta?.homeClub,
    awayClub: meta?.awayClub,
    homeScore,
    awayScore,
    winnerClub,
  });
  playedResultsPersister.schedule();
  try {
    if (meta) persistHeadToHeadResult(fixtureId, score, meta);
  } catch (error) {
    console.error("Could not save head-to-head history.", error);
  }
  if (!fixtureId.startsWith("auto-lg-")) userResultsVersion += 1;
  if (meta?.europeanPlayoffTieId) {
    dispatchCareerEvent(new Event(EUROPEAN_PLAYOFF_RESULT_UPDATED_EVENT));
  }
  if (meta?.europeanKnockoutTieId) {
    dispatchCareerEvent(new Event(CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT));
  }
  if (meta?.comp === "playoff") {
    dispatchCareerEvent(new Event(PLAYOFF_FIXTURES_UPDATED_EVENT));
  }
  if (meta?.comp === "league" && meta.homeClub && meta.awayClub) {
    recordLeagueMatchToStandings(meta.homeClub, meta.awayClub, homeScore, awayScore);
    if (meta.notify !== false) notifyLeagueStandingsUpdated();
  } else if (
    meta?.cupId &&
    meta.cupSeasonYear !== undefined &&
    meta.homeClub &&
    meta.awayClub
  ) {
    const winner =
      homeScore === awayScore && penalties
        ? penalties.home > penalties.away
          ? meta.homeClub
          : meta.awayClub
        : homeScore > awayScore
          ? meta.homeClub
          : meta.awayClub;
    recordStoredCupDrawWinner(
      fixtureId,
      meta.cupSeasonYear,
      winner,
      score,
      shootout
    );
  } else if (
    meta?.comp === "continental" &&
    meta.continentalCompetition &&
    meta.homeClub &&
    meta.awayClub &&
    !meta.europeanPlayoffTieId &&
    !meta.europeanKnockoutTieId
  ) {
    recordContinentalMatchToStandings(
      meta.continentalCompetition,
      meta.homeClub,
      meta.awayClub,
      homeScore,
      awayScore,
      meta.continentalFixtureKey ?? fixtureId
    );
    if (meta.notify !== false) notifyLeagueStandingsUpdated();
  }
}

export async function syncEuropeanMatchesThroughDate(
  currentDate: string,
  userClubName: string,
  europeanTeams: CupDrawTeamRosterEntry[],
  userFixtures: FixtureItem[],
  includeCurrentDate = false,
  includeUserCompetitions = false,
  healthContext?: MatchSimulationHealthContext,
  signal?: AbortSignal,
  options: {
    onProgress?: (processedMatches: number) => void;
    yieldEvery?: number;
  } = {}
): Promise<boolean> {
  let updatedAny = false;
  let processedMatches = 0;
  const yieldEvery = Math.max(1, options.yieldEvery ?? 24);
  const seasonYear = getSeasonStartYear(currentDate);
  const competitions: EuropeanLeaguePhaseCompetition[] = [
    "ucl",
    "uel",
    "uecl",
  ];

  for (const competition of competitions) {
    if (signal?.aborted) break;
    if (
      getEuropeanLeaguePhaseParticipantCount(competition, europeanTeams) === 0
    ) {
      continue;
    }
    const eligibleMatchdays: number[] = [];
    for (let matchday = 1; matchday <= 8; matchday += 1) {
      const dateWindow = getEuropeanMatchdayDateWindow(
        competition,
        matchday,
        seasonYear
      );
      if (dateWindow && dateWindow.earliest <= currentDate) {
        eligibleMatchdays.push(matchday);
      }
    }
    if (eligibleMatchdays.length === 0) continue;

    let schedule = getStoredEuropeanLeaguePhaseSchedule(
      competition,
      europeanTeams,
      seasonYear
    );
    if (!schedule) {
      schedule = await ensureEuropeanLeaguePhaseSchedule(
        competition,
        europeanTeams,
        seasonYear
      );
    }
    if (signal?.aborted) break;
    for (const matchday of eligibleMatchdays) {
      const matches = schedule[matchday - 1] ?? [];
      for (const match of matches) {
        if (signal?.aborted) break;
        processedMatches += 1;
        const fixtureDate = getEuropeanMatchScheduleSlot(
          competition,
          matchday,
          seasonYear,
          match.home,
          match.away
        ).date;
        const fixtureId = getEuropeanLeaguePhaseFixtureId(
          competition,
          seasonYear,
          matchday,
          match.home,
          match.away
        );
        if (
          fixtureDate > currentDate ||
          (fixtureDate === currentDate && !includeCurrentDate)
        ) {
          continue;
        }

        const includesUserClub =
          normalizeFixtureClubName(match.home) ===
            normalizeFixtureClubName(userClubName) ||
          normalizeFixtureClubName(match.away) ===
            normalizeFixtureClubName(userClubName);
        const userFixture = includesUserClub
          ? userFixtures.find(
              (fixture) => fixture.europeanFixtureKey === fixtureId
            )
          : undefined;
        const resultId = userFixture?.id ?? fixtureId;
        const storedResult = playedResults.get(resultId);
        const parsedStoredScore = storedResult
          ? /^(\d+)-(\d+)/.exec(storedResult.score)
          : null;
        const storedScore =
          storedResult &&
          (storedResult.homeScore !== undefined &&
          storedResult.awayScore !== undefined
            ? {
                homeScore: storedResult.homeScore,
                awayScore: storedResult.awayScore,
              }
            : parsedStoredScore
              ? {
                  homeScore: Number(parsedStoredScore[1]),
                  awayScore: Number(parsedStoredScore[2]),
                }
              : undefined);
        const homeRating =
          europeanTeams.find(
            (team) =>
              normalizeFixtureClubName(team.club_name) ===
              normalizeFixtureClubName(match.home)
          )?.ovr ?? 75;
        const awayRating =
          europeanTeams.find(
            (team) =>
              normalizeFixtureClubName(team.club_name) ===
              normalizeFixtureClubName(match.away)
          )?.ovr ?? 75;
        const score =
          storedScore ??
          getEuropeanLeaguePhaseScore(
            fixtureDate,
            match.home,
            match.away,
            homeRating,
            awayRating
          );
        if (
          healthContext &&
          !healthContext.staminaWorldState.processedTickKeys.includes(
            `match:${fixtureId}`
          )
        ) {
          simulateEuropeanFixture(
            fixtureId,
            fixtureDate,
            match.home,
            match.away,
            europeanTeams,
            false,
            healthContext
          );
        }
        const statsUpdated = recordContinentalMatchToStandings(
          competition,
          match.home,
          match.away,
          score.homeScore,
          score.awayScore,
          fixtureId
        );
        const hasCurrentCompetitionMetadata =
          storedResult?.comp === "continental" &&
          storedResult.continentalCompetition === competition &&
          normalizeFixtureClubName(storedResult.homeClub ?? "") ===
            normalizeFixtureClubName(match.home) &&
          normalizeFixtureClubName(storedResult.awayClub ?? "") ===
            normalizeFixtureClubName(match.away);
        if (!hasCurrentCompetitionMetadata) {
          recordFixtureResult(
            resultId,
            score.homeScore,
            score.awayScore,
            userFixture
              ? userFixture.isHome
              : true,
            undefined,
            {
              comp: "continental",
              continentalCompetition: competition,
              continentalFixtureKey: fixtureId,
              homeClub: match.home,
              awayClub: match.away,
              notify: false,
            }
          );
          updatedAny = true;
        }
        updatedAny ||= statsUpdated;
        if (
          processedMatches % yieldEvery === 0 &&
          (signal || options.onProgress)
        ) {
          options.onProgress?.(processedMatches);
          await new Promise<void>((resolve) => setTimeout(resolve, 0));
          if (signal?.aborted) break;
        }
      }
      if (signal?.aborted) break;
    }
  }

  if (!signal?.aborted) {
    updatedAny =
      (await advanceUnfollowedEuropeanCompetitionsThroughDate(
        currentDate,
        userClubName,
        europeanTeams,
        userFixtures,
        includeUserCompetitions,
        healthContext,
        signal
      )) || updatedAny;
  }
  options.onProgress?.(processedMatches);
  if (updatedAny) notifyLeagueStandingsUpdated();
  return updatedAny;
}

function simulatePlayoffFixture(
  fixture: FixtureItem,
  healthContext?: MatchSimulationHealthContext
): void {
  const simulated = simulateSkippedMatch(
    { ...fixture, isHome: true, opponent: fixture.awayTeam },
    {
      saveSeed: fixture.id,
      myTeamId: fixture.homeTeam,
      oppTeamId: fixture.awayTeam,
      requiresWinner: true,
      healthContext,
    }
  );
  recordFixtureResult(
    fixture.id,
    simulated.homeScore,
    simulated.awayScore,
    true,
    simulated.penalties,
    {
      comp: "playoff",
      homeClub: fixture.homeTeam,
      awayClub: fixture.awayTeam,
      aiSubstitutions: {
        home: simulated.substitutions.my,
        away: simulated.substitutions.opponent,
      },
    }
  );
}

export function simulateOtherPlayoffMatchesForDate(
  date: string,
  leagueName: string,
  teams: string[],
  userClubName: string,
  healthContext?: MatchSimulationHealthContext
): void {
  const [year, month] = date.split("-").map(Number);
  const fixtures = getLeaguePlayoffFixtures(
    leagueName,
    teams,
    month >= 7 ? year : year - 1
  );
  for (const fixture of fixtures) {
    if (
      fixture.date !== date ||
      playedResults.has(fixture.id) ||
      normalizeFixtureClubName(fixture.homeTeam) ===
        normalizeFixtureClubName(userClubName) ||
      normalizeFixtureClubName(fixture.awayTeam) ===
        normalizeFixtureClubName(userClubName)
    ) {
      continue;
    }
    simulatePlayoffFixture(fixture, healthContext);
  }
}

export function simulateBackgroundLeaguePlayoffMatchesForDate(
  date: string,
  seasonYear: number,
  rosters: BackgroundLeagueRoster[],
  activeLeagueName: string,
  activeLeagueCountry?: string,
  healthContext?: MatchSimulationHealthContext
): void {
  for (const roster of rosters) {
    if (
      roster.country !== "England" ||
      isActiveBackgroundLeague(roster, activeLeagueName, activeLeagueCountry)
    ) {
      continue;
    }
    const fixtures = getLeaguePlayoffFixtures(
      roster.leagueName,
      roster.teams,
      seasonYear
    );
    for (const fixture of fixtures) {
      if (fixture.date === date && fixture.status !== "played") {
        simulatePlayoffFixture(fixture, healthContext);
      }
    }
  }
}

export function simulateLeaguePlayoffsThroughDate(
  beforeDate: string,
  seasonYear: number,
  rosters: BackgroundLeagueRoster[],
  activeLeagueName: string,
  userClubName: string,
  activeLeagueCountry?: string,
  healthContext?: MatchSimulationHealthContext
): number {
  let settledCount = 0;
  for (const roster of rosters) {
    if (roster.country !== "England") continue;
    for (let round = 0; round < 4; round += 1) {
      const overdueFixtures = getLeaguePlayoffFixtures(
        roster.leagueName,
        roster.teams,
        seasonYear
      ).filter(
        (fixture) =>
          fixture.date < beforeDate &&
          fixture.status !== "played" &&
          !(
            isActiveBackgroundLeague(
              roster,
              activeLeagueName,
              activeLeagueCountry
            ) &&
            (normalizeFixtureClubName(fixture.homeTeam) ===
              normalizeFixtureClubName(userClubName) ||
              normalizeFixtureClubName(fixture.awayTeam) ===
                normalizeFixtureClubName(userClubName))
          )
      );
      if (overdueFixtures.length === 0) break;
      for (const fixture of overdueFixtures) {
        simulatePlayoffFixture(fixture, healthContext);
        settledCount += 1;
      }
    }
  }
  return settledCount;
}

export function ensureLeaguePlayoffsCompleteThroughDate(
  throughDate: string,
  seasonYear: number,
  rosters: BackgroundLeagueRoster[],
  activeLeagueName: string,
  userClubName: string,
  activeLeagueCountry?: string,
  healthContext?: MatchSimulationHealthContext
): number {
  let settledCount = 0;
  for (const roster of rosters) {
    if (roster.country !== "England") continue;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const fixtures = getLeaguePlayoffFixtures(
        roster.leagueName,
        roster.teams,
        seasonYear
      );
      const overdue = fixtures.filter(
        (fixture) =>
          fixture.date <= throughDate &&
          fixture.status !== "played" &&
          !(
            isActiveBackgroundLeague(
              roster,
              activeLeagueName,
              activeLeagueCountry
            ) &&
            (normalizeFixtureClubName(fixture.homeTeam) ===
              normalizeFixtureClubName(userClubName) ||
              normalizeFixtureClubName(fixture.awayTeam) ===
                normalizeFixtureClubName(userClubName))
          )
      );
      if (overdue.length === 0) break;
      for (const fixture of overdue) {
        simulatePlayoffFixture(fixture, healthContext);
        settledCount += 1;
      }
    }
  }
  return settledCount;
}

export function areAllLeaguePlayoffsComplete(
  rosters: BackgroundLeagueRoster[],
  seasonYear: number,
  activeLeagueName?: string,
  activeLeagueCountry?: string
): boolean {
  const leaguesToWaitFor = getPlayoffLeaguesToWaitFor(
    Object.values(PROMOTION_RELEGATION_RULES),
    rosters,
    activeLeagueName,
    activeLeagueCountry
  );
  return leaguesToWaitFor.every((leagueName) => {
    const finalId = playoffFixtureId(leagueName, seasonYear, "final", 1);
    return Boolean(playedResults.get(finalId)?.winnerClub);
  });
}

export interface OtherMatchItem {
  id: string;
  date: string;
  home: string;
  away: string;
  time: string;
  score?: string;
}

const OTHER_MATCH_TIMES = ["20:00", "12:30", "15:00", "15:00", "17:30", "14:00", "14:00", "16:30", "20:00"];
const OTHER_MATCH_DAY_OFFSETS = [-1, 0, 0, 0, 0, 1, 1, 1, 2];

function shiftDate(dateStr: string, offsetDays: number): string {
  if (offsetDays === 0) return dateStr;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + offsetDays);
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function getLeagueRosterKey(teams: string[]): string {
  let hash = 2166136261;
  for (const char of teams.map(normalizeFixtureClubName).join("|")) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export function getOtherMatchesForDate(
  date: string,
  userClub: string,
  userOpponent: string,
  isFinalWeek = false,
  teams: string[] = DEFAULT_EPL_TEAMS
): OtherMatchItem[] {
  const excludedClubs = new Set([
    normalizeFixtureClubName(userClub),
    normalizeFixtureClubName(userOpponent),
  ]);
  const remaining = teams.filter(
    (club) => !excludedClubs.has(normalizeFixtureClubName(club))
  );
  // Deterministic shuffle based on date
  let seed = 0;
  for (let i = 0; i < date.length; i++) {
    seed = (seed * 31 + date.charCodeAt(i)) >>> 0;
  }
  const shuffled = [...remaining];
  for (let i = shuffled.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const matches: OtherMatchItem[] = [];
  const rosterKey = getLeagueRosterKey(teams);
  for (let i = 0; i + 1 < shuffled.length; i += 2) {
    const idx = i / 2;
    const id = `other-${rosterKey}-${date}-${idx}`;
    const recorded = playedResults.get(id);
    const matchDate = isFinalWeek
      ? date
      : shiftDate(date, OTHER_MATCH_DAY_OFFSETS[idx % OTHER_MATCH_DAY_OFFSETS.length]);
    matches.push({
      id,
      date: matchDate,
      home: shuffled[i],
      away: shuffled[i + 1],
      time: isFinalWeek ? "16:00" : OTHER_MATCH_TIMES[idx % OTHER_MATCH_TIMES.length],
      score: recorded?.score,
    });
  }
  return matches.sort((a, b) => a.date.localeCompare(b.date));
}

export function simulateOtherMatchesForDate(
  date: string,
  userClub: string,
  userOpponent: string,
  teams: string[] = DEFAULT_EPL_TEAMS,
  healthContext?: MatchSimulationHealthContext,
  skipPlayerMatchRecord = false
): void {
  const others = getOtherMatchesForDate(
    date,
    userClub,
    userOpponent,
    false,
    teams
  );
  let simulatedAny = false;
  for (const m of others) {
    if (playedResults.has(m.id)) continue;
    const simulated = simulateSkippedMatch(
      {
        id: m.id,
        date: m.date,
        time: m.time,
        comp: "league",
        compName: "League",
        round: "",
        homeTeam: m.home,
        awayTeam: m.away,
        isHome: true,
        opponent: m.away,
        opponentPos: 0,
        venue: "",
        status: "upcoming",
        restDays: 7,
        daysFromNow: 0,
        badges: [],
        weather: "clear",
      },
      {
        saveSeed: m.id,
        myTeamId: m.home,
        oppTeamId: m.away,
        healthContext,
        skipPlayerMatchRecord,
      }
    );
    recordFixtureResult(m.id, simulated.homeScore, simulated.awayScore, true, undefined, {
      comp: "league",
      homeClub: m.home,
      awayClub: m.away,
      aiSubstitutions: {
        home: simulated.substitutions.my,
        away: simulated.substitutions.opponent,
      },
      notify: false,
    });
    simulatedAny = true;
  }
  if (simulatedAny) notifyLeagueStandingsUpdated();
}

export function rebuildLeagueStandingsFromResults(
  fixtures: FixtureItem[],
  userClub: string,
  currentDate: string,
  teams: string[]
): void {
  resetLeagueTable();
  const completedFixtures = fixtures
    .filter(
      (fixture) =>
        fixture.comp === "league" &&
        fixture.date <= currentDate &&
        playedResults.has(fixture.id)
    )
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const fixture of completedFixtures) {
    const recorded = playedResults.get(fixture.id)!;
    const userScore =
      /^(\d+)-(\d+)/.exec(recorded.score) ??
      (recorded.homeScore !== undefined && recorded.awayScore !== undefined
        ? [recorded.score, String(recorded.homeScore), String(recorded.awayScore)]
        : null);
    if (!userScore) {
      throw new Error(`Cannot rebuild standings from result ${fixture.id}.`);
    }
    recordLeagueMatchToStandings(
      recorded.homeClub ?? fixture.homeTeam,
      recorded.awayClub ?? fixture.awayTeam,
      Number(userScore[1]),
      Number(userScore[2])
    );

    const backgroundMatches = getOtherMatchesForDate(
      fixture.date,
      userClub,
      fixture.opponent,
      false,
      teams
    );
    for (const match of backgroundMatches) {
      const savedResult = playedResults.get(match.id);
      if (!savedResult) continue;
      const score = /^(\d+)-(\d+)/.exec(savedResult.score);
      if (!score) {
        throw new Error(`Cannot rebuild standings from result ${match.id}.`);
      }
      recordLeagueMatchToStandings(
        savedResult.homeClub ?? match.home,
        savedResult.awayClub ?? match.away,
        Number(score[1]),
        Number(score[2])
      );
    }
    simulateOtherMatchesForDate(
      fixture.date,
      userClub,
      fixture.opponent,
      teams
    );
  }
  notifyLeagueStandingsUpdated();
}
