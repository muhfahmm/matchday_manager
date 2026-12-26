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

export function generateLeagueFixtures(
  clubName = "Man City",
  leagueName = "Premier League",
  cupCompetitions = "FA Cup, Carabao Cup, Champions League",
  homeStadium?: string,
  teams: string[] = DEFAULT_EPL_TEAMS
): FixtureItem[] {
  const opponents = teams.filter(
    (t) => t.toLowerCase() !== clubName.toLowerCase()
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

  // Tambahkan jadwal piala domestik & kontinental sesuai cup_competitions di SQL
  const cups = cupCompetitions
    .split(/[|,]/)
    .map((c) => c.trim())
    .filter(Boolean);

  cups.forEach((cupName, cIdx) => {
    const isContinental =
      /champions|europa|conference|continental|ucl|uel/i.test(cupName);
    const roundsCount = isContinental ? 6 : 3;
    const baseMonth = isContinental ? 8 : 8 + cIdx; // Sep / Oct 2026

    for (let r = 0; r < roundsCount; r++) {
      const cupDate = new Date(2026, baseMonth + r, 16 + (cIdx * 3) % 7);
      const yyyy = cupDate.getFullYear();
      const mm = String(cupDate.getMonth() + 1).padStart(2, "0");
      const dd = String(cupDate.getDate()).padStart(2, "0");
      const opp = opponents[(r * 4 + cIdx * 3) % opponents.length] ?? "Arsenal";
      const isHome = (r + cIdx) % 2 === 0;

      allFixtures.push({
        id: `fix-cup-${cIdx}-${r + 1}`,
        date: `${yyyy}-${mm}-${dd}`,
        time: "20:00",
        comp: isContinental ? "continental" : "cup",
        compName: cupName,
        round: isContinental ? `MD ${r + 1}` : `Round ${r + 3}`,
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
        badges: isContinental ? ["UCL", "TV"] : ["CUP"],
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

const playedResults = new Map<string, { score: string; result: "W" | "D" | "L" }>();

export function recordFixtureResult(
  fixtureId: string,
  homeScore: number,
  awayScore: number,
  isHome: boolean
): void {
  const myScore = isHome ? homeScore : awayScore;
  const oppScore = isHome ? awayScore : homeScore;
  const result: "W" | "D" | "L" =
    myScore > oppScore ? "W" : myScore < oppScore ? "L" : "D";
  playedResults.set(fixtureId, {
    score: `${homeScore}-${awayScore}`,
    result,
  });
}

export const MOCK_FIXTURES: FixtureItem[] = generateLeagueFixtures();
