import {
  notifyLeagueStandingsUpdated,
  recordLeagueMatchToStandings,
  resetLeagueTable,
  resetLeagueStandings,
  getLeagueStandings,
} from "../standings/standingsData";
import { PROMOTION_RELEGATION_RULES } from "../../../../competitionLogic/england/promotionRelegationRules";
import {
  EFL_CUP_RULES,
  FA_CUP_RULES,
  getDomesticCupRules,
  type CupCompetitionId,
} from "../../../../competitionLogic/england/rulesLogic";
import {
  getEuropeanCompetitionId,
  getEuropeanScheduleSlot,
} from "../../../../competitionLogic/europe/europeanScheduleLogic";
import {
  CUP_DRAW_UPDATED_EVENT,
  clearCupDrawAutoSkipCompetitions,
  clearStoredCupDraws,
  getStoredCupDraw,
  recordStoredCupDrawWinner,
  type CupDrawMatch,
} from "../cup_draw/cupDrawLogic";
import {
  getCupMatchFixtureDate,
  getCupRoundDrawDate,
  getCupRoundFixtureDates,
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
  } catch {
    storedDates = {};
  }

  for (const fixture of leagueFixtures) {
    const storedDate = storedDates[fixture.id];
    if (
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
    if (storedDates[leagueFixture.id]) continue;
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
    for (let distance = 1; distance <= 90 && !replacementDate; distance += 1) {
      for (const offset of [-distance, distance]) {
        const candidate = shiftDate(leagueFixture.date, offset);
        if (
          candidate < seasonStartDate ||
          candidate > seasonEndDate
        ) {
          continue;
        }
        if (!conflicts(candidate)) {
          replacementDate = candidate;
          break;
        }
      }
    }

    if (!replacementDate) {
      throw new Error(
        `Could not reschedule league fixture ${leagueFixture.id} around cup fixtures.`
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
  } catch {
    // Schedule storage is optional; the in-memory fixture list remains usable.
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

function getScheduledCupDrawDates(
  cupCompetitions: string,
  seasonYear: number,
  teamCount = 18
): string[] {
  const cups = cupCompetitions
    .split(/[|,]/)
    .map((cup) => cup.trim().toLowerCase());
  const includesFaCup = cups.some((cup) => cup.includes("fa cup"));
  const includesEflCup = cups.some(
    (cup) => cup.includes("carabao") || cup.includes("efl cup")
  );
  const domesticCupName = cups.find(
    (cup) =>
      !cup.includes("fa cup") &&
      !cup.includes("carabao") &&
      !cup.includes("efl cup") &&
      !/champions|europa|conference|continental|ucl|uel/i.test(cup)
  );
  return [
    ...(includesFaCup
      ? FA_CUP_RULES.rounds.map((round) =>
          getCupRoundDrawDate("fa_cup", round.round, seasonYear)
        )
      : []),
    ...(includesEflCup
      ? EFL_CUP_RULES.rounds.map((round) =>
          getCupRoundDrawDate("efl_cup", round.round, seasonYear)
        )
      : []),
    ...(domesticCupName
      ? getDomesticCupRules(domesticCupName, teamCount).rounds.map((round) =>
          getCupRoundDrawDate("domestic_cup", round.round, seasonYear)
        )
      : []),
  ];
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

interface BackgroundLeagueFixture {
  id: string;
  date: string;
  homeTeam: string;
  awayTeam: string;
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

function simulateBackgroundLeagueFixture(
  fixture: BackgroundLeagueFixture,
  notifyStandings: boolean
): void {
  let seed = 2166136261;
  for (const char of fixture.id) {
    seed = Math.imul(seed ^ char.charCodeAt(0), 16777619) >>> 0;
  }
  recordFixtureResult(
    fixture.id,
    seed % 4,
    (seed >>> 8) % 4,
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

export function generateLeagueFixtures(
  clubName = "Man City",
  leagueName = "Premier League",
  cupCompetitions = "FA Cup, Carabao Cup, Champions League",
  homeStadium?: string,
  teams: string[] = DEFAULT_EPL_TEAMS,
  seasonYear = 2026,
  europeanQualification?: EuropeanQualification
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
  if (europeanQualification?.ucl && !hasCompetition(/champions|ucl/i)) {
    cups.push("Champions League");
  }
  if (europeanQualification?.uel && !hasCompetition(/europa|uel/i)) {
    cups.push("Europa League");
  }
  if (europeanQualification?.uecl && !hasCompetition(/conference|uecl/i)) {
    cups.push("Conference League");
  }

  cups.forEach((cupName, cIdx) => {
    const europeanCompetitionId = getEuropeanCompetitionId(cupName);
    const isContinental = Boolean(europeanCompetitionId);
    if (isContinental) {
      const roundsCount = 8;
      for (let r = 0; r < roundsCount; r++) {
        const schedule = getEuropeanScheduleSlot(
          europeanCompetitionId!,
          r + 1,
          seasonYear,
          clubName
        );
        const opp = opponents[(r * 4 + cIdx * 3) % opponents.length] ?? "Arsenal";
        const isHome = (r + cIdx) % 2 === 0;
        allFixtures.push({
          id: `fix-cup-${cIdx}-${r + 1}`,
          date: schedule.date,
          time: schedule.time,
          timezone: schedule.timezone,
          comp: "continental",
          compName: cupName,
          round: `MD ${r + 1}`,
          homeTeam: isHome ? clubName : opp,
          awayTeam: isHome ? opp : clubName,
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

  rescheduleLeagueFixtures(
    allFixtures,
    formatLocalDate(startDate),
    formatLocalDate(seasonEndDate),
    Array.from(
      new Set([
        ...getScheduledCupDrawDates(cupCompetitions, seasonYear, teams.length),
        ...getScheduledCupFixtureDates(cupCompetitions, seasonYear, teams.length),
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

export function resetCareerMatchData(): void {
  playedResults.clear();
  scheduleSeed = Math.floor(Math.random() * 0xffffffff);
  clearStoredCupDraws();
  clearCupDrawAutoSkipCompetitions();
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
    notify?: boolean;
  }
): void {
  if (playedResults.has(fixtureId)) return;
  let shootout = penalties;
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
  if (shootout && homeScore === awayScore) {
    const myPen = isHome ? shootout.home : shootout.away;
    const oppPen = isHome ? shootout.away : shootout.home;
    result = myPen > oppPen ? "W" : "L";
    score = `${homeScore}-${awayScore} (${shootout.home}-${shootout.away}p)`;
  }
  const winnerClub =
    meta?.comp === "playoff" && meta.homeClub && meta.awayClub
      ? homeScore === awayScore
        ? shootout && shootout.home > shootout.away
          ? meta.homeClub
          : meta.awayClub
        : homeScore > awayScore
          ? meta.homeClub
          : meta.awayClub
      : undefined;
  playedResults.set(fixtureId, {
    score,
    result,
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
  }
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
