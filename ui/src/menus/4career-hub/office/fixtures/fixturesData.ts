import {
  notifyLeagueStandingsUpdated,
  recordLeagueMatchToStandings,
  resetLeagueTable,
  resetLeagueStandings,
  getLeagueStandings,
  getContinentalStandings,
  recordContinentalMatchToStandings,
} from "../standings/standingsData";
import { PROMOTION_RELEGATION_RULES } from "../../../../competitionLogic/england/promotionRelegationRules";
import {
  EFL_CUP_RULES,
  FA_CUP_RULES,
  getDomesticCupRules,
  getEuropeanQualificationRules,
  type EuropeanQualificationCupId,
  type CupCompetitionId,
} from "../../../../competitionLogic/england/rulesLogic";
import {
  getEuropeanMatchdayDateWindow,
  getEuropeanCompetitionId,
  getEuropeanPlayoffDrawDate,
  getEuropeanPlayoffMatchDates,
  getEuropeanRoundOf16DrawDate,
  getEuropeanKnockoutDrawDate,
  getEuropeanMatchScheduleSlot,
  getUclKnockoutScheduleSlots,
  type EuropeanCompetitionId,
  type UclKnockoutRound,
} from "../../../../competitionLogic/europe/europeanScheduleLogic";
import {
  getStoredContinentalPlayoffDraw,
  getStoredContinentalKnockoutDraw,
  getStoredContinentalRoundOf16Draw,
  performContinentalKnockoutDraw,
  performContinentalRoundOf16Draw,
  type ContinentalRoundOf16Draw,
  resetContinentalPlayoffDraws,
} from "../standings/continentalPlayoffBracketLogic";
import {
  getEuropeanLeaguePhaseScheduleAsync,
  getEuropeanLeaguePhaseFixtureId,
  getEuropeanLeaguePhaseOpponents,
  getEuropeanLeaguePhaseScore,
  type EuropeanLeaguePhaseCompetition,
} from "../../../../competitionLogic/europe/europeanLeaguePhaseLogic";
import {
  CUP_DRAW_UPDATED_EVENT,
  clearCupDrawAutoSkipCompetitions,
  clearStoredCupDraws,
  getCupDrawCalendarEvents,
  getStoredCupDraw,
  getCupRoundParticipants,
  getQualificationCompetitionId,
  recordStoredCupDrawWinner,
  type CupDrawMatch,
  type CupDrawTeamRosterEntry,
} from "../cup_draw/cupDrawLogic";
import {
  getCupMatchFixtureDate,
  getEuropeanStageMatchDate,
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
export const CONTINENTAL_PLAYOFF_RESULTS_UPDATED_EVENT =
  "matchday-continental-playoff-results-updated";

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
  cupRoundNumber?: number;
  cupLeg?: 1 | 2;
  europeanFixtureKey?: string;
  europeanStage?: "QUALIFYING_PLAYOFF";
  europeanPlayoffTieId?: string;
  europeanKnockoutRound?: UclKnockoutRound;
  europeanKnockoutTieId?: string;
  playoffRound?: PlayoffRound;
  playoffMatchNumber?: number;
  playoffWinner?: string;
  leagueTeams?: string[];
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
  const seasonStart = new Date(seasonYear, 7, 15);
  const seasonEnd = new Date(seasonYear + 1, 4, 31);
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
  leagueName: string;
  teams: string[];
}

export interface OtherCountryLeagueRoster {
  country: string;
  leagueName: string;
  tier: number;
  teams: string[];
}

export const OTHER_LEAGUE_ROSTERS_UPDATED_EVENT =
  "matchday-other-league-rosters-updated";

const OTHER_LEAGUE_ROSTER_STORAGE_PREFIX =
  "matchday-other-league-rosters:";

interface BackgroundLeagueFixture {
  id: string;
  date: string;
  homeTeam: string;
  awayTeam: string;
}

export function saveOtherLeagueRoster(
  saveId: string,
  country: string,
  teams: Array<{
    country: string;
    league: string;
    tier: number;
    club_name: string;
  }>
): void {
  const grouped = new Map<string, { tier: number; teams: Set<string> }>();
  for (const team of teams) {
    if (team.country !== country || !team.league || !team.club_name) continue;
    const division = grouped.get(team.league) ?? {
      tier: team.tier,
      teams: new Set<string>(),
    };
    division.tier = Math.min(division.tier, team.tier);
    division.teams.add(team.club_name);
    grouped.set(team.league, division);
  }
  const rosters: OtherCountryLeagueRoster[] =
    country === "England"
      ? []
      : Array.from(grouped, ([leagueName, division]) => ({
          country,
          leagueName,
          tier: division.tier,
          teams: Array.from(division.teams),
        }));
  const savedRosters = getSavedOtherLeagueRosters(saveId).filter(
    (roster) => roster.country !== country
  );
  try {
    sessionStorage.setItem(
      `${OTHER_LEAGUE_ROSTER_STORAGE_PREFIX}${encodeURIComponent(saveId)}`,
      JSON.stringify([...savedRosters, ...rosters])
    );
    window.dispatchEvent(new Event(OTHER_LEAGUE_ROSTERS_UPDATED_EVENT));
  } catch (error) {
    console.error("Could not save the selected other-league roster.", error);
    throw new Error("Could not enable automatic matches for this league.");
  }
}

export function getSavedOtherLeagueRosters(
  saveId: string
): OtherCountryLeagueRoster[] {
  try {
    const raw = sessionStorage.getItem(
      `${OTHER_LEAGUE_ROSTER_STORAGE_PREFIX}${encodeURIComponent(saveId)}`
    );
    if (!raw) return [];
    const rosters: unknown = JSON.parse(raw);
    if (
      !Array.isArray(rosters) ||
      rosters.some(
        (roster) =>
          typeof roster !== "object" ||
          roster === null ||
          typeof (roster as OtherCountryLeagueRoster).country !== "string" ||
          typeof (roster as OtherCountryLeagueRoster).leagueName !== "string" ||
          (roster as OtherCountryLeagueRoster).tier !== undefined &&
            typeof (roster as OtherCountryLeagueRoster).tier !== "number" ||
          !Array.isArray((roster as OtherCountryLeagueRoster).teams) ||
          !(roster as OtherCountryLeagueRoster).teams.every(
            (club) => typeof club === "string"
          )
      )
    ) {
      throw new Error("Saved other-league roster data has an invalid format.");
    }
    return (rosters as OtherCountryLeagueRoster[]).map((roster) => ({
      ...roster,
      tier: roster.tier ?? 1,
    }));
  } catch (error) {
    console.error("Could not read saved other-league rosters.", error);
    throw new Error("Could not load automatic other-league schedules.");
  }
}

function getBackgroundLeagueFixtures(
  leagueName: string,
  teams: string[],
  seasonYear: number
): BackgroundLeagueFixture[] {
  const rules = Object.values(PROMOTION_RELEGATION_RULES).find(
    (division) => division.name === leagueName
  );
  const roster = [...new Set(teams)].sort((a, b) => a.localeCompare(b));
  if (!rules || roster.length !== rules.teamCount) return [];

  const dates = getLeagueMatchDates(seasonYear, (roster.length - 1) * 2);
  const rotation: (string | null)[] = [...roster];
  if (rotation.length % 2 !== 0) rotation.push(null);
  const firstLegRounds = rotation.length - 1;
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
          id: `auto-lg-${seasonYear}-${normalizeFixtureClubName(leagueName)}-${firstLegNumber}-${matchIndex + 1}`,
          date: formatLocalDate(dates[firstLegNumber - 1]),
          homeTeam: firstLegHome,
          awayTeam: firstLegAway,
        },
        {
          id: `auto-lg-${seasonYear}-${normalizeFixtureClubName(leagueName)}-${secondLegNumber}-${matchIndex + 1}`,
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

function getOtherCountryLeagueFixtures(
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
  const fixtures: BackgroundLeagueFixture[] = [];
  const rotated = [...rotation];
  const leagueKey = [
    normalizeFixtureClubName(country),
    normalizeFixtureClubName(leagueName),
  ].join("-");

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
      const scheduleIndex = matchIndex + 1;

      fixtures.push(
        {
          id: `other-lg-${seasonYear}-${leagueKey}-${firstLegNumber}-${scheduleIndex}`,
          date: formatLocalDate(dates[firstLegNumber - 1]),
          homeTeam: firstLegHome,
          awayTeam: firstLegAway,
        },
        {
          id: `other-lg-${seasonYear}-${leagueKey}-${secondLegNumber}-${scheduleIndex}`,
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

function simulateBackgroundLeagueFixture(
  fixture: BackgroundLeagueFixture,
  notifyStandings: boolean
): void {
  const { homeScore, awayScore } = getDeterministicBackgroundLeagueScore(
    fixture.id
  );
  recordFixtureResult(
    fixture.id,
    homeScore,
    awayScore,
    true,
    undefined,
    {
      comp: "league",
      homeClub: fixture.homeTeam,
      awayClub: fixture.awayTeam,
      notify: notifyStandings,
    }
  );
}

function getDeterministicBackgroundLeagueScore(fixtureId: string): {
  homeScore: number;
  awayScore: number;
} {
  let seed = 2166136261;
  for (const char of fixtureId) {
    seed = Math.imul(seed ^ char.charCodeAt(0), 16777619) >>> 0;
  }
  return { homeScore: seed % 4, awayScore: (seed >>> 8) % 4 };
}

export function simulateBackgroundLeagueMatchesForDate(
  date: string,
  seasonYear: number,
  divisions: BackgroundLeagueRoster[],
  excludedLeague: string
): void {
  let simulatedAny = false;
  for (const division of divisions) {
    if (division.leagueName === excludedLeague) continue;
    for (const fixture of getBackgroundLeagueFixtures(
      division.leagueName,
      division.teams,
      seasonYear
    )) {
      if (fixture.date !== date || playedResults.has(fixture.id)) continue;
      simulateBackgroundLeagueFixture(fixture, false);
      simulatedAny = true;
    }
  }
  if (simulatedAny) notifyLeagueStandingsUpdated();
}

export function simulateOtherCountryLeagueMatchesThroughDate(
  country: string,
  leagueName: string,
  teams: string[],
  currentDate: string,
  seasonYear: number
): number {
  let simulatedCount = 0;
  for (const fixture of getOtherCountryLeagueFixtures(
    country,
    leagueName,
    teams,
    seasonYear
  )) {
    if (fixture.date >= currentDate || playedResults.has(fixture.id)) continue;
    simulateBackgroundLeagueFixture(fixture, false);
    simulatedCount += 1;
  }
  if (simulatedCount > 0) notifyLeagueStandingsUpdated();
  return simulatedCount;
}

export function getOtherCountryLeagueResultsThroughDate(
  country: string,
  leagueName: string,
  teams: string[],
  currentDate: string,
  seasonYear: number
): { home: string; away: string; homeScore: number; awayScore: number }[] {
  return getOtherCountryLeagueFixtures(
    country,
    leagueName,
    teams,
    seasonYear
  )
    .filter((fixture) => fixture.date < currentDate)
    .map((fixture) => {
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
            `Cannot read the recorded result for ${fixture.id}.`
          );
        }
        return {
          home: recorded.homeClub ?? fixture.homeTeam,
          away: recorded.awayClub ?? fixture.awayTeam,
          homeScore: Number(score[1]),
          awayScore: Number(score[2]),
        };
      }
      const { homeScore, awayScore } =
        getDeterministicBackgroundLeagueScore(fixture.id);
      return {
        home: fixture.homeTeam,
        away: fixture.awayTeam,
        homeScore,
        awayScore,
      };
    });
}

export function rebuildBackgroundLeagueStandingsThroughDate(
  currentDate: string,
  seasonYear: number,
  divisions: BackgroundLeagueRoster[],
  excludedLeague: string
): void {
  let addedAny = false;
  for (const division of divisions) {
    if (division.leagueName === excludedLeague) continue;
    for (const fixture of getBackgroundLeagueFixtures(
      division.leagueName,
      division.teams,
      seasonYear
    )) {
      if (fixture.date >= currentDate) continue;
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
      } else {
        simulateBackgroundLeagueFixture(fixture, false);
        addedAny = true;
      }
    }
  }
  if (addedAny) notifyLeagueStandingsUpdated();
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

interface KnockoutTeam {
  club: string;
  pos: number;
}

interface KnockoutTie {
  id: string;
  round: UclKnockoutRound;
  firstLegHome: KnockoutTeam;
  firstLegAway: KnockoutTeam;
  secondLegHome: KnockoutTeam;
  secondLegAway: KnockoutTeam;
}

interface KnockoutFixtureSchedule {
  id: string;
  tieId: string;
  round: UclKnockoutRound;
  leg: 1 | 2 | null;
  date: string;
  home: KnockoutTeam;
  away: KnockoutTeam;
}

function getKnockoutFixtureId(
  competition: EuropeanLeaguePhaseCompetition,
  seasonYear: number,
  round: UclKnockoutRound,
  tieId: string,
  leg: 1 | 2 | null
): string {
  return `fix-euro-knockout-${competition}-${seasonYear}-${round}-${tieId}${leg ? `-leg${leg}` : ""}`;
}

function createKnockoutTie(
  competition: EuropeanLeaguePhaseCompetition,
  seasonYear: number,
  round: UclKnockoutRound,
  id: string,
  firstTeam: KnockoutTeam,
  secondTeam: KnockoutTeam
): { tie: KnockoutTie; fixtures: KnockoutFixtureSchedule[] } {
  const secondLegHome =
    firstTeam.pos <= secondTeam.pos ? firstTeam : secondTeam;
  const secondLegAway =
    secondLegHome === firstTeam ? secondTeam : firstTeam;
  const firstLegHome = secondLegAway;
  const firstLegAway = secondLegHome;
  const firstLegDate = getUclKnockoutScheduleSlots(
    seasonYear,
    firstLegHome.club
  ).find((slot) => slot.round === round && slot.leg === 1)?.date;
  const secondLegDate = getUclKnockoutScheduleSlots(
    seasonYear,
    secondLegHome.club
  ).find((slot) => slot.round === round && slot.leg === 2)?.date;
  if (!firstLegDate || !secondLegDate) {
    throw new Error(`Missing ${round} schedule dates for ${competition}.`);
  }
  const tie: KnockoutTie = {
    id,
    round,
    firstLegHome,
    firstLegAway,
    secondLegHome,
    secondLegAway,
  };
  return {
    tie,
    fixtures: [
      {
        id: getKnockoutFixtureId(competition, seasonYear, round, id, 1),
        tieId: id,
        round,
        leg: 1,
        date: firstLegDate,
        home: firstLegHome,
        away: firstLegAway,
      },
      {
        id: getKnockoutFixtureId(competition, seasonYear, round, id, 2),
        tieId: id,
        round,
        leg: 2,
        date: secondLegDate,
        home: secondLegHome,
        away: secondLegAway,
      },
    ],
  };
}

function getKnockoutTieWinner(
  competition: EuropeanLeaguePhaseCompetition,
  seasonYear: number,
  tie: KnockoutTie
): KnockoutTeam | undefined {
  const firstLegResult = playedResults.get(
    getKnockoutFixtureId(competition, seasonYear, tie.round, tie.id, 1)
  );
  const secondLegResult = playedResults.get(
    getKnockoutFixtureId(competition, seasonYear, tie.round, tie.id, 2)
  );
  if (!firstLegResult || !secondLegResult) return undefined;
  const firstLeg = getStoredFixtureScores(firstLegResult);
  const secondLeg = getStoredFixtureScores(secondLegResult);
  if (!firstLeg || !secondLeg) return undefined;
  const firstAggregate =
    firstLeg.homeScore + secondLeg.awayScore;
  const secondAggregate =
    firstLeg.awayScore + secondLeg.homeScore;
  if (firstAggregate !== secondAggregate) {
    return firstAggregate > secondAggregate
      ? tie.firstLegHome
      : tie.firstLegAway;
  }
  if (secondLegResult.winnerClub) {
    const winnerKey = normalizeFixtureClubName(secondLegResult.winnerClub);
    if (winnerKey === normalizeFixtureClubName(tie.firstLegHome.club)) {
      return tie.firstLegHome;
    }
    if (winnerKey === normalizeFixtureClubName(tie.firstLegAway.club)) {
      return tie.firstLegAway;
    }
  }
  const penalties = /\((\d+)-(\d+)p\)/.exec(secondLegResult.score);
  if (penalties && secondLegResult.homeClub && secondLegResult.awayClub) {
    const winnerClub =
      Number(penalties[1]) > Number(penalties[2])
        ? secondLegResult.homeClub
        : secondLegResult.awayClub;
    const winnerKey = normalizeFixtureClubName(winnerClub);
    if (winnerKey === normalizeFixtureClubName(tie.firstLegHome.club)) {
      return tie.firstLegHome;
    }
    if (winnerKey === normalizeFixtureClubName(tie.firstLegAway.club)) {
      return tie.firstLegAway;
    }
  }
  return tie.firstLegHome.pos < tie.firstLegAway.pos
    ? tie.firstLegHome
    : tie.firstLegAway;
}

function getEuropeanKnockoutFixtures(
  competition: EuropeanLeaguePhaseCompetition,
  seasonYear: number
): KnockoutFixtureSchedule[] {
  const draw: ContinentalRoundOf16Draw | undefined =
    getStoredContinentalRoundOf16Draw(competition, seasonYear);
  if (!draw || draw.ties.length !== 8) return [];

  const fixtures: KnockoutFixtureSchedule[] = [];
  const roundOf16Ties = draw.ties.map((drawnTie) => {
    const { tie, fixtures: tieFixtures } = createKnockoutTie(
      competition,
      seasonYear,
      "round_of_16",
      drawnTie.id,
      drawnTie.playoffWinner,
      drawnTie.directTeam
    );
    fixtures.push(...tieFixtures);
    return tie;
  });
  let advancingTeams = roundOf16Ties.map((tie) =>
    getKnockoutTieWinner(competition, seasonYear, tie)
  );
  if (advancingTeams.some((team) => !team)) return fixtures;

  const quarterFinalDraw = getStoredContinentalKnockoutDraw(
    competition,
    seasonYear,
    "quarter_final"
  );
  if (!quarterFinalDraw) return fixtures;
  const quarterFinalTies = quarterFinalDraw.ties.map((drawnTie) => {
    const { tie, fixtures: tieFixtures } = createKnockoutTie(
      competition,
      seasonYear,
      "quarter_final",
      drawnTie.id,
      drawnTie.firstTeam,
      drawnTie.secondTeam
    );
    fixtures.push(...tieFixtures);
    return tie;
  });
  advancingTeams = quarterFinalTies.map((tie) =>
    getKnockoutTieWinner(competition, seasonYear, tie)
  );
  if (advancingTeams.some((team) => !team)) return fixtures;

  const semiFinalDraw = getStoredContinentalKnockoutDraw(
    competition,
    seasonYear,
    "semi_final"
  );
  if (!semiFinalDraw) return fixtures;
  const semiFinalTies = semiFinalDraw.ties.map((drawnTie) => {
    const { tie, fixtures: tieFixtures } = createKnockoutTie(
      competition,
      seasonYear,
      "semi_final",
      drawnTie.id,
      drawnTie.firstTeam,
      drawnTie.secondTeam
    );
    fixtures.push(...tieFixtures);
    return tie;
  });
  advancingTeams = semiFinalTies.map((tie) =>
    getKnockoutTieWinner(competition, seasonYear, tie)
  );
  if (advancingTeams.some((team) => !team)) {
    return fixtures;
  }

  const finalists = advancingTeams as KnockoutTeam[];
  if (finalists.length === 2) {
    const finalHome = finalists[0];
    const finalAway = finalists[1];
    const date = getUclKnockoutScheduleSlots(
      seasonYear,
      finalHome.club
    ).find((slot) => slot.round === "final")?.date;
    if (!date) {
      throw new Error(`Missing final schedule date for ${competition}.`);
    }
    const tieId = "final-tie-1";
    fixtures.push({
      id: getKnockoutFixtureId(
        competition,
        seasonYear,
        "final",
        tieId,
        null
      ),
      tieId,
      round: "final",
      leg: null,
      date,
      home: finalHome,
      away: finalAway,
    });
  }
  return fixtures;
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
  uclLeaguePhaseTeams: CupDrawTeamRosterEntry[] = europeanTeams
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
  const isQualificationParticipant = (
    competition: EuropeanCompetitionId
  ) =>
    getCupRoundParticipants(
      getQualificationCompetitionId(competition),
      1,
      europeanTeams
    ).some(
      (club) =>
        normalizeFixtureClubName(club) ===
        normalizeFixtureClubName(clubName)
    );
  const qualificationCupNames: Record<EuropeanCompetitionId, string> = {
    ucl: "UEFA Champions League Qualification",
    uel: "UEFA Europa League Qualification",
    uecl: "UEFA Conference League Qualification",
  };
  for (const competition of ["ucl", "uel", "uecl"] as const) {
    if (
      isQualificationParticipant(competition) &&
      !hasCompetition(/qualification/i)
    ) {
      cups.push(qualificationCupNames[competition]);
    }
  }
  if (europeanQualification?.ucl && !hasCompetition(/champions|ucl/i)) {
    cups.push("Champions League");
  }
  if (europeanQualification?.uel && !hasCompetition(/europa|uel/i)) {
    cups.push("Europa League");
  }
  if (europeanQualification?.uecl && !hasCompetition(/conference|uecl/i)) {
    cups.push("Conference League");
  }
  for (const competition of ["ucl", "uel", "uecl"] as const) {
    if (
      cups.some(
        (cupName) => getEuropeanCompetitionId(cupName) === competition
      )
    ) {
      continue;
    }
    const isDrawnKnockoutParticipant = getEuropeanKnockoutFixtures(
      competition,
      seasonYear
    ).some(
      (fixture) =>
        normalizeFixtureClubName(fixture.home.club) ===
          normalizeFixtureClubName(clubName) ||
        normalizeFixtureClubName(fixture.away.club) ===
          normalizeFixtureClubName(clubName)
    );
    if (isDrawnKnockoutParticipant) {
      cups.push(
        competition === "ucl"
          ? "Champions League"
          : competition === "uel"
            ? "Europa League"
            : "Conference League"
      );
    }
  }

  cups.forEach((cupName, cIdx) => {
    const qualificationCompetitionId: EuropeanQualificationCupId | undefined =
      /champions league qualification/i.test(cupName)
        ? "ucl_qualifying"
        : /europa league qualification/i.test(cupName)
          ? "uel_qualifying"
          : /conference league qualification/i.test(cupName)
            ? "uecl_qualifying"
            : undefined;
    if (qualificationCompetitionId) {
      const qualificationCompetition: EuropeanCompetitionId =
        qualificationCompetitionId === "ucl_qualifying"
          ? "ucl"
          : qualificationCompetitionId === "uel_qualifying"
            ? "uel"
            : "uecl";
      const rules = getEuropeanQualificationRules(
        getCupRoundParticipants(
          qualificationCompetitionId,
          1,
          europeanTeams
        ).length,
        qualificationCompetitionId
      );
      for (const round of rules.rounds) {
        const drawnMatches = getStoredCupDraw(
          qualificationCompetitionId,
          round.round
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
          {
            length: getCupRoundLegCount(
              qualificationCompetitionId,
              round.round
            ),
          },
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
            date: getEuropeanStageMatchDate({
              competitionId: qualificationCompetition,
              stage: "QUALIFYING_PLAYOFF",
              roundNumber: round.round,
              matchIndex,
              leg,
              seasonYear,
            }),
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
            badges: [qualificationCompetition.toUpperCase(), "TV"],
            weather: "Clear 15°C",
            cupId: qualificationCompetitionId,
            cupRoundNumber: round.round,
            cupLeg: leg,
            europeanStage: "QUALIFYING_PLAYOFF",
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
      const leaguePhaseOpponents =
        getEuropeanLeaguePhaseOpponents(
          leaguePhaseCompetition,
          clubName,
          leaguePhaseCompetition === "ucl"
            ? uclLeaguePhaseTeams
            : europeanTeams
        );
      if (leaguePhaseOpponents.length === roundsCount) {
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
          allFixtures.push({
            id: `fix-cup-${cIdx}-${r + 1}`,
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
            europeanFixtureKey: getEuropeanLeaguePhaseFixtureId(
              leaguePhaseCompetition,
              r + 1,
              homeTeam,
              awayTeam
            ),
          });
        }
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
          const tieDates = getEuropeanPlayoffMatchDates(
            leaguePhaseCompetition,
            seasonYear,
            tie.unseededTeam.club,
            tie.seededTeam.club
          );
          if (!tieDates) {
            throw new Error(
              `Missing playoff schedule dates for ${leaguePhaseCompetition}.`
            );
          }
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
            const fixtureId =
              `fix-euro-playoff-${leaguePhaseCompetition}-${seasonYear}-${tie.id}-leg${leg}`;
            const recorded = playedResults.get(fixtureId);
            const userIsHome =
              normalizeFixtureClubName(homeTeam) ===
              normalizeFixtureClubName(clubName);
            allFixtures.push({
              id: fixtureId,
              date: tieDates[leg - 1],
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
                tieDates[leg - 1]
              ),
              badges: [leaguePhaseCompetition.toUpperCase(), "TV"],
              weather: "Clear 15°C",
              europeanPlayoffTieId: tie.id,
            });
          }
        }
      }
      for (const scheduled of getEuropeanKnockoutFixtures(
        leaguePhaseCompetition,
        seasonYear
      )) {
        const userIsHome =
          normalizeFixtureClubName(scheduled.home.club) ===
          normalizeFixtureClubName(clubName);
        const userIsAway =
          normalizeFixtureClubName(scheduled.away.club) ===
          normalizeFixtureClubName(clubName);
        if (!userIsHome && !userIsAway) continue;
        const opponent = userIsHome
          ? scheduled.away
          : scheduled.home;
        const recorded = playedResults.get(scheduled.id);
        const roundName =
          scheduled.round === "round_of_16"
            ? "Round of 16"
            : scheduled.round === "quarter_final"
              ? "Quarter-final"
              : scheduled.round === "semi_final"
                ? "Semi-final"
                : "Final";
        allFixtures.push({
          id: scheduled.id,
          date: scheduled.date,
          time: "21:00",
          timezone: "Europe",
          comp: "continental",
          compName: cupName,
          round:
            scheduled.leg === null
              ? roundName
              : `${roundName} · Leg ${scheduled.leg}`,
          homeTeam: scheduled.home.club,
          awayTeam: scheduled.away.club,
          isHome: userIsHome,
          opponent: opponent.club,
          opponentPos: opponent.pos,
          venue: userIsHome
            ? homeStadium ?? CLUB_STADIUMS[clubName] ?? `${clubName} Stadium`
            : CLUB_STADIUMS[opponent.club] ??
              `${opponent.club} Stadium`,
          status: recorded ? "played" : "upcoming",
          score: recorded?.score,
          result: recorded?.result,
          restDays: 7,
          daysFromNow: daysBetween(
            formatLocalDate(startDate),
            scheduled.date
          ),
          badges: [leaguePhaseCompetition.toUpperCase(), "TV"],
          weather: "Clear 15°C",
          europeanKnockoutRound: scheduled.round,
          europeanKnockoutTieId: scheduled.tieId,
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
      const drawnMatches: CupDrawMatch[] = getStoredCupDraw(cupId, roundNumber);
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
    const playoffDraw = getStoredContinentalPlayoffDraw(
      competition,
      seasonYear
    );
    const roundOf16DrawDate = playoffDraw
      ? getEuropeanRoundOf16DrawDate(
          competition,
          seasonYear,
          playoffDraw.ties.map((tie) => ({
            homeClub: tie.unseededTeam.club,
            awayClub: tie.seededTeam.club,
          }))
        )
      : undefined;
    return [
      ...(roundOf16DrawDate ? [roundOf16DrawDate] : []),
      getEuropeanKnockoutDrawDate(seasonYear, "quarter_final"),
      getEuropeanKnockoutDrawDate(seasonYear, "semi_final"),
    ];
  });
  const continentalMatchDates = allFixtures
    .filter((fixture) => fixture.comp === "continental")
    .map((fixture) => fixture.date);
  const hasQualificationParticipants = (
    competition: EuropeanCompetitionId
  ) =>
    getCupRoundParticipants(
      getQualificationCompetitionId(competition),
      1,
      europeanTeams
    ).length > 0;
  const cupDrawDates = getCupDrawCalendarEvents(
    cupCompetitions,
    seasonYear,
    teams.length,
    hasQualificationParticipants("ucl"),
    continentalMatchDates,
    hasQualificationParticipants("uel"),
    hasQualificationParticipants("uecl")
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

interface RecordedFixtureResult {
  score: string;
  result: "W" | "D" | "L";
  comp?: FixtureComp;
  continentalCompetition?: EuropeanLeaguePhaseCompetition;
  europeanPlayoffTieId?: string;
  europeanKnockoutRound?: UclKnockoutRound;
  europeanKnockoutTieId?: string;
  homeClub?: string;
  awayClub?: string;
  homeScore?: number;
  awayScore?: number;
  winnerClub?: string;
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

export function getRecordedFixtureResult(
  fixtureId: string
): RecordedFixtureResult | undefined {
  return playedResults.get(fixtureId);
}

export function getRecordedEuropeanKnockoutWinner(
  competition: EuropeanLeaguePhaseCompetition,
  seasonYear: number
): string | undefined {
  const finalPrefix =
    `fix-euro-knockout-${competition}-${seasonYear}-final-`;
  for (const [fixtureId, result] of playedResults) {
    if (!fixtureId.startsWith(finalPrefix) || result.europeanKnockoutRound !== "final") {
      continue;
    }
    if (result.winnerClub) return result.winnerClub;
    if (!result.homeClub || !result.awayClub) continue;
    if (
      result.homeScore !== undefined &&
      result.awayScore !== undefined &&
      result.homeScore !== result.awayScore
    ) {
      return result.homeScore > result.awayScore
        ? result.homeClub
        : result.awayClub;
    }
    const penalties = /\((\d+)-(\d+)p\)/.exec(result.score);
    if (penalties) {
      return Number(penalties[1]) > Number(penalties[2])
        ? result.homeClub
        : result.awayClub;
    }
  }
  return undefined;
}

export function clearEuropeanKnockoutResults(
  competition: EuropeanLeaguePhaseCompetition,
  seasonYear: number
): boolean {
  const fixturePrefix =
    `fix-euro-knockout-${competition}-${seasonYear}-`;
  const staleIds = Array.from(playedResults.keys()).filter((fixtureId) =>
    fixtureId.startsWith(fixturePrefix)
  );
  if (staleIds.length === 0) return false;

  const staleIdSet = new Set(staleIds);
  const remainingResults = Array.from(playedResults.entries()).filter(
    ([fixtureId]) => !staleIdSet.has(fixtureId)
  );
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(remainingResults));
  } catch (error) {
    console.error("Could not clear stale European knockout results.", error);
    throw new Error("Could not clear stale European knockout results.");
  }
  for (const fixtureId of staleIds) playedResults.delete(fixtureId);
  window.dispatchEvent(
    new Event(CONTINENTAL_PLAYOFF_RESULTS_UPDATED_EVENT)
  );
  return true;
}

export function clearEuropeanKnockoutResultsFromRound(
  competition: EuropeanLeaguePhaseCompetition,
  seasonYear: number,
  round: UclKnockoutRound
): boolean {
  const rounds: UclKnockoutRound[] = [
    "round_of_16",
    "quarter_final",
    "semi_final",
    "final",
  ];
  const firstRoundIndex = rounds.indexOf(round);
  const fixturePrefix =
    `fix-euro-knockout-${competition}-${seasonYear}-`;
  const staleIds = Array.from(playedResults.keys()).filter((fixtureId) => {
    if (!fixtureId.startsWith(fixturePrefix)) return false;
    const fixtureRoundIndex = rounds.findIndex((fixtureRound) =>
      fixtureId.startsWith(`${fixturePrefix}${fixtureRound}-`)
    );
    return fixtureRoundIndex >= firstRoundIndex;
  });
  if (staleIds.length === 0) return false;

  const staleIdSet = new Set(staleIds);
  const remainingResults = Array.from(playedResults.entries()).filter(
    ([fixtureId]) => !staleIdSet.has(fixtureId)
  );
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(remainingResults));
  } catch (error) {
    console.error("Could not clear later European knockout results.", error);
    throw new Error("Could not clear later European knockout results.");
  }
  for (const fixtureId of staleIds) playedResults.delete(fixtureId);
  window.dispatchEvent(
    new Event(CONTINENTAL_PLAYOFF_RESULTS_UPDATED_EVENT)
  );
  return true;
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
  competition: EuropeanLeaguePhaseCompetition,
  teams: string[]
): RecordedStandingsMatch[] {
  const teamNames = new Set(teams.map(normalizeFixtureClubName));
  return Array.from(playedResults.entries()).flatMap(([id, result]) => {
    if (
      result.europeanPlayoffTieId ||
      result.europeanKnockoutRound ||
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
      !result.awayClub ||
      !teamNames.has(normalizeFixtureClubName(result.homeClub)) ||
      !teamNames.has(normalizeFixtureClubName(result.awayClub))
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

function simulatePenaltyShootout(
  fixtureId: string
): { home: number; away: number } {
  const seed = Array.from(fixtureId).reduce(
    (value, char) =>
     Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0,
    2166136261
  );
  const home = 3 + (seed % 3);
  let away = 3 + ((seed >>> 5) % 3);
  if (home === away) away = (away % 5) + 1;
  return { home, away };
}

function getLegacyEuropeanTieWinner(
  fixtureId: string,
  result: RecordedFixtureResult
): string | undefined {
  if (
    result.europeanPlayoffTieId &&
    result.homeClub &&
    result.awayClub
  ) {
    const homeScore = result.homeScore ?? 0;
    const awayScore = result.awayScore ?? 0;
    return homeScore >= awayScore ? result.homeClub : result.awayClub;
  }
  if (
    !result.europeanKnockoutTieId ||
    !result.europeanKnockoutRound ||
    result.europeanKnockoutRound === "final" ||
    !result.continentalCompetition
  ) {
    return undefined;
  }
  const seasonYear = Number(
    /^fix-euro-knockout-(?:ucl|uel|uecl)-(\d+)-/.exec(fixtureId)?.[1]
  );
  if (!Number.isInteger(seasonYear)) return undefined;
  const round = result.europeanKnockoutRound;
  if (round === "round_of_16") {
    const tie = getStoredContinentalRoundOf16Draw(
        result.continentalCompetition,
        seasonYear
    )?.ties.find((entry) => entry.id === result.europeanKnockoutTieId);
    if (!tie) return undefined;
    return tie.directTeam.pos < tie.playoffWinner.pos
        ? tie.directTeam.club
        : tie.playoffWinner.club;
  }
  if (round !== "quarter_final" && round !== "semi_final") {
    return undefined;
  }
  const tie = getStoredContinentalKnockoutDraw(
    result.continentalCompetition,
    seasonYear,
    round
  )?.ties.find((entry) => entry.id === result.europeanKnockoutTieId);
  if (!tie) return undefined;
  return tie.firstTeam.pos < tie.secondTeam.pos
    ? tie.firstTeam.club
    : tie.secondTeam.club;
}

function migrateLegacyEuropeanTieShootouts(): void {
  let changed = false;
  for (const [fixtureId, storedResult] of playedResults) {
    const result = { ...storedResult };
    const isFinal = result.europeanKnockoutRound === "final";
    const isSecondLeg =
      fixtureId.endsWith("-leg2") &&
      (Boolean(result.europeanPlayoffTieId) ||
        Boolean(result.europeanKnockoutTieId));
    if (!isFinal && !isSecondLeg) continue;

    const scores = getStoredFixtureScores(result);
    if (!scores) continue;
    let aggregateTied = false;
    if (isSecondLeg) {
      const firstLegResult = playedResults.get(
        fixtureId.replace(/-leg2$/, "-leg1")
      );
      const firstLegScores = firstLegResult
        ? getStoredFixtureScores(firstLegResult)
        : undefined;
      if (!firstLegScores) continue;
      aggregateTied =
        firstLegScores.homeScore + scores.awayScore ===
        firstLegScores.awayScore + scores.homeScore;
    }
    if (
      isFinal
        ? scores.homeScore !== scores.awayScore
        : !aggregateTied
    ) {
      continue;
    }
    if (!result.homeClub || !result.awayClub) continue;

    const recordedPenalties = /\((\d+)-(\d+)p\)/.exec(result.score);
    const penalties = recordedPenalties
      ? {
          home: Number(recordedPenalties[1]),
          away: Number(recordedPenalties[2]),
        }
      : simulatePenaltyShootout(fixtureId);
    let winnerClub =
      penalties.home > penalties.away
        ? result.homeClub
        : result.awayClub;
    if (!recordedPenalties) {
      const legacyWinner = getLegacyEuropeanTieWinner(fixtureId, result);
      if (
        legacyWinner &&
        normalizeFixtureClubName(legacyWinner) !==
          normalizeFixtureClubName(winnerClub)
      ) {
        [penalties.home, penalties.away] = [
          penalties.away,
          penalties.home,
        ];
        winnerClub = legacyWinner;
      }
      result.score =
        `${scores.homeScore}-${scores.awayScore} ` +
        `(${penalties.home}-${penalties.away}p)`;
    }
    if (result.winnerClub !== winnerClub || !recordedPenalties) {
      result.winnerClub = winnerClub;
      playedResults.set(fixtureId, result);
      changed = true;
    }
  }
  if (!changed) return;
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(Array.from(playedResults.entries()))
    );
  } catch (error) {
    console.error(
      "Could not persist migrated continental penalty shootouts.",
      error
    );
  }
}

migrateLegacyEuropeanTieShootouts();

export function resetCareerMatchData(): void {
  playedResults.clear();
  scheduleSeed = Math.floor(Math.random() * 0xffffffff);
  clearStoredCupDraws();
  clearCupDrawAutoSkipCompetitions();
  resetContinentalPlayoffDraws();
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
    continentalCompetition?: EuropeanLeaguePhaseCompetition;
    continentalFixtureKey?: string;
    europeanPlayoffTieId?: string;
    europeanKnockoutRound?: UclKnockoutRound;
    europeanKnockoutTieId?: string;
    notify?: boolean;
  }
): void {
  if (playedResults.has(fixtureId)) return;
  let shootout = penalties;
  const isKnockoutFinal = meta?.europeanKnockoutRound === "final";
  const isEuropeanTwoLegTie =
    Boolean(meta?.europeanPlayoffTieId) ||
    Boolean(
      meta?.europeanKnockoutTieId &&
        meta.europeanKnockoutRound &&
        meta.europeanKnockoutRound !== "final"
    );
  const isSecondLeg = isEuropeanTwoLegTie && fixtureId.endsWith("-leg2");
  const firstLegResult = isSecondLeg
    ? playedResults.get(fixtureId.replace(/-leg2$/, "-leg1"))
    : undefined;
  const firstLegScores = firstLegResult
    ? getStoredFixtureScores(firstLegResult)
    : undefined;
  const aggregateTied = firstLegScores
    ? firstLegScores.homeScore + awayScore ===
      firstLegScores.awayScore + homeScore
    : false;
  const requiresShootout =
    (meta?.comp === "playoff" && homeScore === awayScore) ||
    (isKnockoutFinal && homeScore === awayScore) ||
    aggregateTied;
  if (requiresShootout && !shootout) {
    shootout = simulatePenaltyShootout(fixtureId);
  }
  const myScore = isHome ? homeScore : awayScore;
  const oppScore = isHome ? awayScore : homeScore;
  let result: "W" | "D" | "L" = myScore > oppScore ? "W" : myScore < oppScore ? "L" : "D";
  let score = `${homeScore}-${awayScore}`;
  if (shootout && (homeScore === awayScore || aggregateTied)) {
    const myPen = isHome ? shootout.home : shootout.away;
    const oppPen = isHome ? shootout.away : shootout.home;
    if (homeScore === awayScore) {
      result = myPen > oppPen ? "W" : "L";
    }
    score = `${homeScore}-${awayScore} (${shootout.home}-${shootout.away}p)`;
  }
  let winnerClub: string | undefined;
  if (meta?.homeClub && meta.awayClub) {
    if (isSecondLeg && firstLegScores && firstLegResult) {
      const firstLegHomeAggregate = firstLegScores.homeScore + awayScore;
      const firstLegAwayAggregate = firstLegScores.awayScore + homeScore;
      winnerClub =
        firstLegHomeAggregate > firstLegAwayAggregate
          ? firstLegResult.homeClub
          : firstLegAwayAggregate > firstLegHomeAggregate
            ? firstLegResult.awayClub
            : shootout
              ? shootout.home > shootout.away
                ? meta.homeClub
                : meta.awayClub
              : undefined;
    } else if (meta.comp === "playoff" || isKnockoutFinal) {
      winnerClub =
        homeScore > awayScore
          ? meta.homeClub
          : awayScore > homeScore
            ? meta.awayClub
            : shootout
              ? shootout.home > shootout.away
                ? meta.homeClub
                : meta.awayClub
              : undefined;
    }
  }
  playedResults.set(fixtureId, {
    score,
    result,
    comp: meta?.comp,
    continentalCompetition: meta?.continentalCompetition,
    europeanPlayoffTieId: meta?.europeanPlayoffTieId,
    europeanKnockoutRound: meta?.europeanKnockoutRound,
    europeanKnockoutTieId: meta?.europeanKnockoutTieId,
    homeClub: meta?.homeClub,
    awayClub: meta?.awayClub,
    homeScore,
    awayScore,
    winnerClub,
  });
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(playedResults.entries())));
  } catch {
    // ignore storage errors
  }
  if (meta?.comp === "playoff") {
    window.dispatchEvent(new Event(PLAYOFF_FIXTURES_UPDATED_EVENT));
  }
  if (
    (meta?.europeanPlayoffTieId || meta?.europeanKnockoutRound) &&
    meta.notify !== false
  ) {
    window.dispatchEvent(
      new Event(CONTINENTAL_PLAYOFF_RESULTS_UPDATED_EVENT)
    );
  }
  if (meta?.comp === "league" && meta.homeClub && meta.awayClub) {
    recordLeagueMatchToStandings(meta.homeClub, meta.awayClub, homeScore, awayScore);
    if (meta.notify !== false) notifyLeagueStandingsUpdated();
  } else if (meta?.comp === "cup" && meta.homeClub && meta.awayClub) {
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
    !meta.europeanKnockoutRound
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

export function performContinentalRoundOf16DrawForCompetition(
  competition: EuropeanLeaguePhaseCompetition,
  currentDate: string,
  europeanTeams: CupDrawTeamRosterEntry[]
): boolean {
  const seasonYear = getSeasonStartYear(currentDate);
  const standingsTeams = europeanTeams.map((team) => ({
    club_name: team.club_name,
    ucl: team.ucl === true,
    uel: team.uel === true,
    uecl: team.uecl === true,
  }));
  const playoffDraw = getStoredContinentalPlayoffDraw(
    competition,
    seasonYear
  );
  if (
    !playoffDraw ||
    getStoredContinentalRoundOf16Draw(competition, seasonYear)
  ) {
    return false;
  }
  const roundOf16DrawDate = getEuropeanRoundOf16DrawDate(
    competition,
    seasonYear,
    playoffDraw.ties.map((tie) => ({
      homeClub: tie.unseededTeam.club,
      awayClub: tie.seededTeam.club,
    }))
  );
  if (!roundOf16DrawDate || currentDate < roundOf16DrawDate) return false;

  const rows = getContinentalStandings(competition, standingsTeams);
  const directTeams = rows
    .filter((row) => row.pos >= 1 && row.pos <= 8)
    .sort((first, second) => first.pos - second.pos);
  const playoffWinners = playoffDraw.ties.flatMap((tie) => {
    const leg1 = playedResults.get(
      `fix-euro-playoff-${competition}-${seasonYear}-${tie.id}-leg1`
    );
    const leg2 = playedResults.get(
      `fix-euro-playoff-${competition}-${seasonYear}-${tie.id}-leg2`
    );
    if (!leg1 || !leg2) return [];
    const leg1Score = getStoredFixtureScores(leg1);
    const leg2Score = getStoredFixtureScores(leg2);
    if (!leg1Score || !leg2Score) return [];

    const seededAggregate = leg1Score.awayScore + leg2Score.homeScore;
    const unseededAggregate = leg1Score.homeScore + leg2Score.awayScore;
    let winner =
      seededAggregate > unseededAggregate
        ? tie.seededTeam
        : unseededAggregate > seededAggregate
          ? tie.unseededTeam
          : undefined;
    if (!winner && leg2.winnerClub) {
      const winnerKey = normalizeFixtureClubName(leg2.winnerClub);
      winner =
        winnerKey === normalizeFixtureClubName(tie.seededTeam.club)
          ? tie.seededTeam
          : winnerKey === normalizeFixtureClubName(tie.unseededTeam.club)
            ? tie.unseededTeam
            : undefined;
    }
    if (!winner && seededAggregate === unseededAggregate) {
      const penalties = /\((\d+)-(\d+)p\)/.exec(leg2.score);
      if (penalties && leg2.homeClub && leg2.awayClub) {
        const winnerClub =
          Number(penalties[1]) > Number(penalties[2])
            ? leg2.homeClub
            : leg2.awayClub;
        const winnerKey = normalizeFixtureClubName(winnerClub);
        winner =
          winnerKey === normalizeFixtureClubName(tie.seededTeam.club)
            ? tie.seededTeam
            : winnerKey === normalizeFixtureClubName(tie.unseededTeam.club)
              ? tie.unseededTeam
              : undefined;
      }
    }
    winner ??= tie.seededTeam;
    const row = rows.find(
      (entry) =>
        normalizeFixtureClubName(entry.club) ===
        normalizeFixtureClubName(winner.club)
    );
    return row ? [row] : [];
  });
  if (directTeams.length !== 8 || playoffWinners.length !== 8) return false;

  clearEuropeanKnockoutResults(competition, seasonYear);
  performContinentalRoundOf16Draw(
    competition,
    seasonYear,
    roundOf16DrawDate,
    directTeams,
    playoffWinners
  );
  return true;
}

export function performContinentalKnockoutDrawForCompetition(
  competition: EuropeanLeaguePhaseCompetition,
  currentDate: string,
  round: "quarter_final" | "semi_final"
): boolean {
  const seasonYear = getSeasonStartYear(currentDate);
  let sourceTies: KnockoutTie[];
  if (round === "quarter_final") {
    const sourceDraw = getStoredContinentalRoundOf16Draw(
      competition,
      seasonYear
    );
    if (!sourceDraw) return false;
    sourceTies = sourceDraw.ties.map(
      (tie) =>
        createKnockoutTie(
          competition,
          seasonYear,
          "round_of_16",
          tie.id,
          tie.playoffWinner,
          tie.directTeam
        ).tie
    );
  } else {
    const sourceDraw = getStoredContinentalKnockoutDraw(
      competition,
      seasonYear,
      "quarter_final"
    );
    if (!sourceDraw) return false;
    sourceTies = sourceDraw.ties.map(
      (tie) =>
        createKnockoutTie(
          competition,
          seasonYear,
          "quarter_final",
          tie.id,
          tie.firstTeam,
          tie.secondTeam
        ).tie
    );
  }
  const qualifiedTeams = sourceTies.map((tie) =>
    getKnockoutTieWinner(competition, seasonYear, tie)
  );
  if (qualifiedTeams.some((team) => !team)) return false;

  clearEuropeanKnockoutResultsFromRound(competition, seasonYear, round);
  performContinentalKnockoutDraw(
    competition,
    seasonYear,
    currentDate,
    round,
    qualifiedTeams as KnockoutTeam[]
  );
  return true;
}

export function simulateContinentalPlayoffMatchesThroughDate(
  currentDate: string
): boolean {
  const seasonYear = getSeasonStartYear(currentDate);
  const competitions = ["ucl", "uel", "uecl"] as const;
  let updated = false;
  for (const competition of competitions) {
    const draw = getStoredContinentalPlayoffDraw(competition, seasonYear);
    const matchDates = getEuropeanPlayoffMatchDates(
      competition,
      seasonYear
    );
    if (!draw || !matchDates) continue;

    for (const tie of draw.ties) {
      const tieDates = getEuropeanPlayoffMatchDates(
        competition,
        seasonYear,
        tie.unseededTeam.club,
        tie.seededTeam.club
      );
      if (!tieDates) {
        throw new Error(
          `Missing playoff schedule dates for ${competition}.`
        );
      }
      for (const leg of [1, 2] as const) {
        if (tieDates[leg - 1] > currentDate) continue;
        const fixtureId =
          `fix-euro-playoff-${competition}-${seasonYear}-${tie.id}-leg${leg}`;
        if (playedResults.has(fixtureId)) continue;

        let seed = 2166136261;
        for (const character of fixtureId) {
          seed = Math.imul(seed ^ character.charCodeAt(0), 16777619) >>> 0;
        }
        const homeScore = seed % 4;
        const awayScore = (seed >>> 8) % 4;
        const homeClub =
          leg === 1 ? tie.unseededTeam.club : tie.seededTeam.club;
        const awayClub =
          leg === 1 ? tie.seededTeam.club : tie.unseededTeam.club;
        recordFixtureResult(
          fixtureId,
          homeScore,
          awayScore,
          true,
          undefined,
          {
            comp: "continental",
            continentalCompetition: competition,
            europeanPlayoffTieId: tie.id,
            homeClub,
            awayClub,
            notify: false,
          }
        );
        updated = true;
      }
    }
  }
  for (const competition of competitions) {
    for (const round of [
      "round_of_16",
      "quarter_final",
      "semi_final",
      "final",
    ] as const) {
      const scheduledMatches = getEuropeanKnockoutFixtures(
        competition,
        seasonYear
      ).filter(
        (fixture) =>
          fixture.round === round &&
          fixture.date <= currentDate &&
          !playedResults.has(fixture.id)
      );
      for (const fixture of scheduledMatches) {
        let seed = 2166136261;
        for (const character of fixture.id) {
          seed = Math.imul(seed ^ character.charCodeAt(0), 16777619) >>> 0;
        }
        const homeScore = seed % 4;
        const awayScore = (seed >>> 8) % 4;
        recordFixtureResult(
          fixture.id,
          homeScore,
          awayScore,
          true,
          undefined,
          {
            comp: "continental",
            continentalCompetition: competition,
            europeanKnockoutRound: fixture.round,
            europeanKnockoutTieId: fixture.tieId,
            homeClub: fixture.home.club,
            awayClub: fixture.away.club,
            notify: false,
          }
        );
        updated = true;
      }
    }
  }
  if (updated) {
    window.dispatchEvent(
      new Event(CONTINENTAL_PLAYOFF_RESULTS_UPDATED_EVENT)
    );
  }
  return updated;
}

export async function syncEuropeanMatchesThroughDate(
  currentDate: string,
  userClubName: string,
  europeanTeams: CupDrawTeamRosterEntry[],
  userFixtures: FixtureItem[],
  includeCurrentDate = false
): Promise<boolean> {
  let updatedAny = false;
  const seasonYear = getSeasonStartYear(currentDate);
  const competitions: EuropeanLeaguePhaseCompetition[] = [
    "ucl",
    "uel",
    "uecl",
  ];

  for (const competition of competitions) {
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

    const schedule = await getEuropeanLeaguePhaseScheduleAsync(
      competition,
      europeanTeams
    );
    for (const matchday of eligibleMatchdays) {
      const matches = schedule[matchday - 1] ?? [];
      for (const match of matches) {
        const fixtureDate = getEuropeanMatchScheduleSlot(
          competition,
          matchday,
          seasonYear,
          match.home,
          match.away
        ).date;
        const fixtureId = getEuropeanLeaguePhaseFixtureId(
          competition,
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
        const score =
          storedScore ??
          getEuropeanLeaguePhaseScore(fixtureDate, match.home, match.away);
        const statsUpdated = recordContinentalMatchToStandings(
          competition,
          match.home,
          match.away,
          score.homeScore,
          score.awayScore,
          fixtureId
        );
        if (!storedResult) {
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
      }
    }
  }

  if (updatedAny) notifyLeagueStandingsUpdated();
  return updatedAny;
}

function simulatePlayoffFixture(fixture: FixtureItem): void {
  const seed = Array.from(fixture.id).reduce(
    (value, char) => (Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0),
    2166136261
  );
  const homeScore = seed % 4;
  let awayScore = (seed >>> 8) % 4;
  if (homeScore === awayScore) awayScore = (awayScore + 1) % 4;
  recordFixtureResult(
    fixture.id,
    homeScore,
    awayScore,
    true,
    undefined,
    {
      comp: "playoff",
      homeClub: fixture.homeTeam,
      awayClub: fixture.awayTeam,
    }
  );
}

export function simulateOtherPlayoffMatchesForDate(
  date: string,
  leagueName: string,
  teams: string[],
  userClubName: string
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
    simulatePlayoffFixture(fixture);
  }
}

export function simulateBackgroundLeaguePlayoffMatchesForDate(
  date: string,
  seasonYear: number,
  rosters: BackgroundLeagueRoster[],
  activeLeagueName: string
): void {
  for (const roster of rosters) {
    if (roster.leagueName === activeLeagueName) continue;
    const fixtures = getLeaguePlayoffFixtures(
      roster.leagueName,
      roster.teams,
      seasonYear
    );
    for (const fixture of fixtures) {
      if (fixture.date === date && fixture.status !== "played") {
        simulatePlayoffFixture(fixture);
      }
    }
  }
}

export function simulateLeaguePlayoffsThroughDate(
  beforeDate: string,
  seasonYear: number,
  rosters: BackgroundLeagueRoster[],
  activeLeagueName: string,
  userClubName: string
): number {
  let settledCount = 0;
  for (const roster of rosters) {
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
            roster.leagueName === activeLeagueName &&
            (normalizeFixtureClubName(fixture.homeTeam) ===
              normalizeFixtureClubName(userClubName) ||
              normalizeFixtureClubName(fixture.awayTeam) ===
                normalizeFixtureClubName(userClubName))
          )
      );
      if (overdueFixtures.length === 0) break;
      for (const fixture of overdueFixtures) {
        simulatePlayoffFixture(fixture);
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
  userClubName: string
): number {
  let settledCount = 0;
  for (const roster of rosters) {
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
            roster.leagueName === activeLeagueName &&
            (normalizeFixtureClubName(fixture.homeTeam) ===
              normalizeFixtureClubName(userClubName) ||
              normalizeFixtureClubName(fixture.awayTeam) ===
                normalizeFixtureClubName(userClubName))
          )
      );
      if (overdue.length === 0) break;
      for (const fixture of overdue) {
        simulatePlayoffFixture(fixture);
        settledCount += 1;
      }
    }
  }
  return settledCount;
}

export function areAllLeaguePlayoffsComplete(
  rosters: BackgroundLeagueRoster[],
  seasonYear: number,
  activeLeagueName?: string
): boolean {
  return Object.values(PROMOTION_RELEGATION_RULES).every((rules) => {
    if (rules.playoffPositions.length === 0) return true;
    if (activeLeagueName && rules.name !== activeLeagueName) return true;
    const finalId = playoffFixtureId(rules.name, seasonYear, "final", 1);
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
  teams: string[] = DEFAULT_EPL_TEAMS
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
    const homeGoals = Math.floor(Math.random() * 4);
    const awayGoals = Math.floor(Math.random() * 3);
    recordFixtureResult(m.id, homeGoals, awayGoals, true, undefined, {
      comp: "league",
      homeClub: m.home,
      awayClub: m.away,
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
        fixture.date < currentDate &&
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

export const MOCK_FIXTURES: FixtureItem[] = generateLeagueFixtures();
