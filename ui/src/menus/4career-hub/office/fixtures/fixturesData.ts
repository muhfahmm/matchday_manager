import {
  notifyLeagueStandingsUpdated,
  recordLeagueMatchToStandings,
  resetLeagueTable,
  resetLeagueStandings,
} from "../standings/standingsData";
import {
  EFL_CUP_RULES,
  FA_CUP_RULES,
  type EnglandCupId,
} from "../../../../competitionLogic/england/rulesLogic";
import {
  CUP_DRAW_UPDATED_EVENT,
  clearCupDrawAutoSkipCompetitions,
  clearStoredCupDraws,
  getStoredCupDraw,
  recordStoredCupDrawWinner,
  type CupDrawMatch,
} from "../cup_draw/cupDrawLogic";
import { getCupMatchFixtureDate } from "./cupSchedule";
export {
  getCupMatchFixtureDate,
  getCupRoundFixtureDate,
  getSeasonStartYear,
} from "./cupSchedule";

export type FixtureComp = "league" | "cup" | "continental";
export type FixtureStatus = "upcoming" | "next" | "played" | "postponed";

export interface FixtureItem {
  id: string;
  date: string;
  time: string;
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
  cupId?: EnglandCupId;
  cupRoundNumber?: number;
  cupLeg?: 1 | 2;
  leagueTeams?: string[];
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

function rescheduleLeagueFixtures(fixtures: FixtureItem[]): void {
  const leagueFixtures = fixtures
    .filter((fixture) => fixture.comp === "league")
    .sort((a, b) => a.date.localeCompare(b.date));

  for (let index = 0; index < leagueFixtures.length; index += 1) {
    const leagueFixture = leagueFixtures[index];
    if (playedResults.has(leagueFixture.id)) continue;
    const otherFixtures = fixtures.filter((fixture) => fixture !== leagueFixture);
    const conflicts = (date: string) =>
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
    for (let distance = 1; distance <= 14 && !replacementDate; distance += 1) {
      for (const offset of [-distance, distance]) {
        const candidate = shiftDate(leagueFixture.date, offset);
        if (
          (leagueFixtures[index - 1] &&
            candidate <= leagueFixtures[index - 1].date) ||
          (leagueFixtures[index + 1] &&
            candidate >= leagueFixtures[index + 1].date)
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
  seasonYear = 2026
): FixtureItem[] {
  const opponents = seededShuffle(
    teams.filter(
      (t) => normalizeFixtureClubName(t) !== normalizeFixtureClubName(clubName)
    ),
    scheduleSeed
  );
  const fullSeasonOpponents = [...opponents, ...opponents]; // Home & Away
  const startDate = new Date(seasonYear, 7, 15);

  const allFixtures: FixtureItem[] = fullSeasonOpponents.map((opp, idx) => {
    const matchDate = new Date(startDate);
    matchDate.setDate(startDate.getDate() + idx * 7);
    const yyyy = matchDate.getFullYear();
    const mm = String(matchDate.getMonth() + 1).padStart(2, "0");
    const dd = String(matchDate.getDate()).padStart(2, "0");

    const isHome = idx % 2 === 0;
    return {
      id: `fix-lg-${idx + 1}`,
      date: `${yyyy}-${mm}-${dd}`,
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
      restDays: 7,
      daysFromNow: idx * 7,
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

  cups.forEach((cupName, cIdx) => {
    const isContinental =
      /champions|europa|conference|continental|ucl|uel/i.test(cupName);
    if (isContinental) {
      const roundsCount = 6;
      for (let r = 0; r < roundsCount; r++) {
        const cupDate = new Date(seasonYear, 8 + r, 16 + (cIdx * 3) % 7);
        const opp = opponents[(r * 4 + cIdx * 3) % opponents.length] ?? "Arsenal";
        const isHome = (r + cIdx) % 2 === 0;
        allFixtures.push({
          id: `fix-cup-${cIdx}-${r + 1}`,
          date: `${cupDate.getFullYear()}-${String(cupDate.getMonth() + 1).padStart(2, "0")}-${String(cupDate.getDate()).padStart(2, "0")}`,
          time: "20:00",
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
          badges: ["UCL", "TV"],
          weather: "Clear 15°C",
        });
      }
      return;
    }

    const cupId = /carabao|efl cup/i.test(cupName) ? "efl_cup" : "fa_cup";
    const rules = cupId === "efl_cup" ? EFL_CUP_RULES : FA_CUP_RULES;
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
          round: round.legs === 2 ? `${round.name} · Leg ${leg}` : round.name,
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

  rescheduleLeagueFixtures(allFixtures);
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
    cupId?: EnglandCupId;
  }
): void {
  if (playedResults.has(fixtureId)) return;
  const myScore = isHome ? homeScore : awayScore;
  const oppScore = isHome ? awayScore : homeScore;
  let result: "W" | "D" | "L" =
    myScore > oppScore ? "W" : myScore < oppScore ? "L" : "D";
  let score = `${homeScore}-${awayScore}`;
  if (penalties && homeScore === awayScore) {
    const myPen = isHome ? penalties.home : penalties.away;
    const oppPen = isHome ? penalties.away : penalties.home;
    result = myPen > oppPen ? "W" : "L";
    score = `${homeScore}-${awayScore} (${penalties.home}-${penalties.away}p)`;
  }
  playedResults.set(fixtureId, {
    score,
    result,
    homeClub: meta?.homeClub,
    awayClub: meta?.awayClub,
    homeScore,
    awayScore,
  });
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(playedResults.entries())));
  } catch {
    // ignore storage errors
  }
  if (meta?.comp === "league" && meta.homeClub && meta.awayClub) {
    recordLeagueMatchToStandings(meta.homeClub, meta.awayClub, homeScore, awayScore);
    notifyLeagueStandingsUpdated();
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
      penalties
    );
  }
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
  for (const m of others) {
    if (playedResults.has(m.id)) continue;
    const homeGoals = Math.floor(Math.random() * 4);
    const awayGoals = Math.floor(Math.random() * 3);
    recordFixtureResult(m.id, homeGoals, awayGoals, true, undefined, {
      comp: "league",
      homeClub: m.home,
      awayClub: m.away,
    });
  }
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
