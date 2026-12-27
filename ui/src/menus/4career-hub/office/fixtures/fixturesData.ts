import {
  EPL_TEAMS,
  recordCupMatchFromFixture,
  recordLeagueMatchToStandings,
  resetLeagueStandings,
} from "../standings/standingsData";
import {
  CUP_DRAW_UPDATED_EVENT,
  clearStoredCupDraws,
  getStoredCupDraw,
  recordStoredCupDrawWinner,
  type CupDrawMatch,
} from "../cup_draw/cupDrawLogic";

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

const DOMESTIC_CUP_MATCH_DATES: Record<
  "efl_cup" | "fa_cup",
  Record<number, string>
> = {
  efl_cup: {
    1: "2026-08-24",
    2: "2026-09-07",
    3: "2026-09-28",
    4: "2026-11-02",
    5: "2026-12-01",
    6: "2027-01-04",
    7: "2027-02-14",
  },
  fa_cup: {
    1: "2026-11-07",
    2: "2026-12-05",
    3: "2027-01-09",
    4: "2027-02-06",
    5: "2027-02-20",
    6: "2027-03-13",
    7: "2027-04-17",
    8: "2027-05-15",
  },
};

export function getCupRoundFixtureDate(
  cupId: "efl_cup" | "fa_cup",
  roundNumber: number
): string {
  return DOMESTIC_CUP_MATCH_DATES[cupId][roundNumber] ?? "2027-05-22";
}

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

export function normalizeFixtureClubName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\bmanchester\b/g, "man")
    .replace(/\bnottingham forest\b/g, "nott'm forest")
    .replace(/\bwolverhampton wanderers\b/g, "wolves")
    .replace(/[^a-z0-9]/g, "");
}

export function generateLeagueFixtures(
  clubName = "Man City",
  leagueName = "Premier League",
  cupCompetitions = "FA Cup, Carabao Cup, Champions League",
  homeStadium?: string,
  teams: string[] = DEFAULT_EPL_TEAMS
): FixtureItem[] {
  const opponents = seededShuffle(
    teams.filter(
      (t) => normalizeFixtureClubName(t) !== normalizeFixtureClubName(clubName)
    ),
    scheduleSeed
  );
  const fullSeasonOpponents = [...opponents, ...opponents]; // Home & Away
  const startDate = new Date(2026, 7, 15); // Aug 15, 2026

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
        const cupDate = new Date(2026, 8 + r, 16 + (cIdx * 3) % 7);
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
    const rules = cupId === "efl_cup"
      ? { 1: "Round 1", 2: "Round 2", 3: "Round 3", 4: "Round 4", 5: "Quarter-Finals", 6: "Semi-Finals", 7: "Final" }
      : { 1: "First Round", 2: "Second Round", 3: "Third Round", 4: "Fourth Round", 5: "Fifth Round", 6: "Quarter-Finals", 7: "Semi-Finals", 8: "Final" };

    for (let roundNumber = 1; roundNumber <= Object.keys(rules).length; roundNumber++) {
      const drawnMatches: CupDrawMatch[] = getStoredCupDraw(cupId, roundNumber);
      const match = drawnMatches.find(
        (m) =>
          normalizeFixtureClubName(m.home) === normalizeFixtureClubName(clubName) ||
          normalizeFixtureClubName(m.away) === normalizeFixtureClubName(clubName)
      );
      if (!match) continue;

      const isHome =
        normalizeFixtureClubName(match.home) === normalizeFixtureClubName(clubName);
      const opp = isHome ? match.away : match.home;
      allFixtures.push({
        id: match.id,
        date: getCupRoundFixtureDate(cupId, roundNumber),
        time: "20:00",
        comp: "cup",
        compName: cupName,
        round: rules[roundNumber as keyof typeof rules] ?? `Round ${roundNumber}`,
        homeTeam: match.home,
        awayTeam: match.away,
        isHome,
        opponent: opp,
        opponentPos: ((roundNumber * 4) % opponents.length) + 1,
        venue: match.neutralVenue
          ? "Wembley"
          : isHome
          ? homeStadium ?? CLUB_STADIUMS[clubName] ?? `${clubName} Stadium`
          : CLUB_STADIUMS[opp] ?? `${opp} Stadium`,
        status: "upcoming",
        restDays: 3,
        daysFromNow: 30 + roundNumber * 28,
        badges: ["CUP"],
        weather: "Clear 15°C",
      });
    }
  });

  allFixtures.sort((a, b) => a.date.localeCompare(b.date));
  for (const f of allFixtures) {
    const recorded = playedResults.get(f.id);
    if (recorded) {
      f.status = "played";
      f.score = recorded.score;
      f.result = recorded.result;
    }
  }
  const nextFixture = allFixtures.find((f) => f.status !== "played");
  if (nextFixture) {
    nextFixture.status = "next";
  }
  return allFixtures;
}

const STORAGE_KEY = "matchday_played_results";

function loadPlayedResults(): Map<string, { score: string; result: "W" | "D" | "L" }> {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      return new Map(JSON.parse(raw) as [string, { score: string; result: "W" | "D" | "L" }][]);
    }
  } catch {
    // ignore storage errors
  }
  return new Map();
}

const playedResults = loadPlayedResults();

export function getRecordedFixtureResult(
  fixtureId: string
): { score: string; result: "W" | "D" | "L" } | undefined {
  return playedResults.get(fixtureId);
}

export function resetCareerMatchData(): void {
  playedResults.clear();
  scheduleSeed = Math.floor(Math.random() * 0xffffffff);
  clearStoredCupDraws();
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
  meta?: { comp?: FixtureComp; homeClub?: string; awayClub?: string }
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
  });
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(playedResults.entries())));
  } catch {
    // ignore storage errors
  }
  if (meta?.comp === "league" && meta.homeClub && meta.awayClub) {
    recordLeagueMatchToStandings(meta.homeClub, meta.awayClub, homeScore, awayScore);
  } else if (meta?.comp === "cup" && meta.homeClub && meta.awayClub) {
    const winner =
      homeScore === awayScore && penalties
        ? penalties.home > penalties.away
          ? meta.homeClub
          : meta.awayClub
        : homeScore > awayScore
          ? meta.homeClub
          : meta.awayClub;
    recordCupMatchFromFixture(meta.homeClub, meta.awayClub, score, winner);
    recordStoredCupDrawWinner(fixtureId, winner);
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

export function getOtherMatchesForDate(
  date: string,
  userClub: string,
  userOpponent: string,
  isFinalWeek = false
): OtherMatchItem[] {
  const remaining = EPL_TEAMS.filter(
    (t) => t !== userClub && t !== userOpponent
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
  for (let i = 0; i + 1 < shuffled.length; i += 2) {
    const idx = i / 2;
    const id = `other-${date}-${idx}`;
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
  userOpponent: string
): void {
  const others = getOtherMatchesForDate(date, userClub, userOpponent);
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

export const MOCK_FIXTURES: FixtureItem[] = generateLeagueFixtures();
