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
  zone?: "ucl" | "uel" | "uecl" | "relegation";
}

export interface BracketMatch {
  id: string;
  home: string;
  away: string;
  score?: string;
}

export interface BracketRound {
  name: string;
  matches: BracketMatch[];
}

export const EPL_TEAMS = [
  "Arsenal", "Aston Villa", "Bournemouth", "Brentford", "Brighton",
  "Burnley", "Chelsea", "Crystal Palace", "Everton", "Fulham",
  "Leeds United", "Liverpool", "Man City", "Man United", "Newcastle",
  "Nott'm Forest", "Sunderland", "Tottenham", "West Ham", "Wolves",
];

export const EFL_CHAMPIONSHIP_TEAMS = [
  "Birmingham City", "Blackburn Rovers", "Bolton Wanderers", "Bristol City",
  "Burnley", "Cardiff City", "Charlton Athletic", "Derby County",
  "Lincoln City", "Middlesbrough", "Millwall", "Norwich City",
  "Portsmouth", "Preston North End", "Queens Park Rangers", "Sheffield United",
  "Southampton", "Stoke City", "Swansea City", "Watford",
  "West Bromwich Albion", "West Ham United", "Wolverhampton Wanderers", "Wrexham",
];

export const EFL_LEAGUE_ONE_TEAMS = [
  "AFC Wimbledon", "Barnsley", "Blackpool", "Bradford City",
  "Bromley", "Burton Albion", "Cambridge United", "Doncaster Rovers",
  "Huddersfield Town", "Leicester City", "Leyton Orient", "Luton Town",
  "Mansfield Town", "Milton Keynes Dons", "Notts County", "Oxford United",
  "Peterborough United", "Plymouth Argyle", "Reading", "Sheffield Wednesday",
  "Stevenage", "Stockport County", "Wigan Athletic", "Wycombe Wanderers",
];

export const EFL_LEAGUE_TWO_TEAMS = [
  "Accrington Stanley", "Barnet", "Bristol Rovers", "Cheltenham Town",
  "Chesterfield", "Colchester United", "Crawley Town", "Crewe Alexandra",
  "Exeter City", "Fleetwood Town", "Gillingham", "Grimsby Town",
  "Newport County", "Northampton Town", "Oldham Athletic", "Port Vale",
  "Rochdale", "Rotherham United", "Salford City", "Shrewsbury Town",
  "Swindon Town", "Tranmere Rovers", "Walsall", "York City",
];

export const COUNTRY_LEAGUES: Record<
  string,
  { name: string; tier: number; teams: string[] }[]
> = {
  England: [
    { name: "Premier League", tier: 1, teams: EPL_TEAMS },
    { name: "EFL Championship", tier: 2, teams: EFL_CHAMPIONSHIP_TEAMS },
    { name: "EFL League One", tier: 3, teams: EFL_LEAGUE_ONE_TEAMS },
    { name: "EFL League Two", tier: 4, teams: EFL_LEAGUE_TWO_TEAMS },
  ],
};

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
const cupResultsMap = new Map<string, { score: string; winner: string }>();
const cupUserPairings = new Map<string, { home: string; away: string }>();

export function resetLeagueStandings(): void {
  leagueStatsMap.clear();
  cupResultsMap.clear();
  cupUserPairings.clear();
}

function normalizeClubName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\bmanchester\b/g, "man")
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
  let s = leagueStatsMap.get(club);
  if (!s) {
    s = { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0, form: [] };
    leagueStatsMap.set(club, s);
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

export function getLeagueStandings(teams: string[] = EPL_TEAMS): StandingRow[] {
  const rows = teams.map((club) => {
    const s = leagueStatsMap.get(club);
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

  return rows.map((row, idx) => {
    const pos = idx + 1;
    let zone: StandingRow["zone"];
    if (pos <= 4) zone = "ucl";
    else if (pos === 5) zone = "uel";
    else if (pos >= rows.length - 2) zone = "relegation";
    return { ...row, pos, zone };
  });
}

export function getContinentalStandings(
  comp: "ucl" | "uel" | "uecl",
  teams: string[] = EPL_TEAMS
): StandingRow[] {
  // Hanya tampilkan tim yang benar-benar ada di database
  const list =
    comp === "ucl"
      ? teams.filter((c) => ["Arsenal", "Liverpool", "Man City", "Chelsea"].includes(c))
      : comp === "uel"
      ? teams.filter((c) => ["Aston Villa", "Tottenham", "Man United", "Newcastle"].includes(c))
      : teams.filter((c) => ["Crystal Palace", "Brighton"].includes(c));

  return list.map((club, idx) => ({
    pos: idx + 1,
    club,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    gd: 0,
    pts: 0,
    zone: "ucl",
  }));
}

export function generateDomesticCupBracket(
  teams: string[] = EPL_TEAMS,
  userPairing?: { home: string; away: string } | null,
  cupName = "FA Cup"
): BracketRound[] {
  const pool = teams.slice(0, 16);
  const round1Matches: BracketMatch[] = [];
  const activePairing = userPairing ?? cupUserPairings.get(cupName) ?? null;
  const key = (id: string) => `${cupName}:${id}`;
  if (activePairing) {
    const uHome = activePairing.home;
    const uAway = activePairing.away;
    const rest = pool.filter(
      (t) =>
        normalizeClubName(t) !== normalizeClubName(uHome) &&
        normalizeClubName(t) !== normalizeClubName(uAway)
    );
    const id0 = "r1-0";
    round1Matches.push({
      id: id0,
      home: uHome,
      away: uAway,
      score: cupResultsMap.get(key(id0))?.score,
    });
    for (let i = 0; i < rest.length && round1Matches.length < 8; i += 2) {
      const id = `r1-${round1Matches.length}`;
      round1Matches.push({
        id,
        home: rest[i],
        away: rest[i + 1] ?? "TBD",
        score: cupResultsMap.get(key(id))?.score,
      });
    }
  } else {
    for (let i = 0; i < pool.length; i += 2) {
      const id = `r1-${i / 2}`;
      const res = cupResultsMap.get(key(id));
      round1Matches.push({
        id,
        home: pool[i],
        away: pool[i + 1] ?? "TBD",
        score: res?.score,
      });
    }
  }

  const getWinner = (id: string, fallback: string) =>
    cupResultsMap.get(key(id))?.winner ?? fallback;

  const qfMatches: BracketMatch[] = Array.from({ length: 4 }, (_, i) => {
    const id = `qf-${i}`;
    const res = cupResultsMap.get(key(id));
    return {
      id,
      home: getWinner(`r1-${i * 2}`, `Winner R1-${i * 2 + 1}`),
      away: getWinner(`r1-${i * 2 + 1}`, `Winner R1-${i * 2 + 2}`),
      score: res?.score,
    };
  });

  const sfMatches: BracketMatch[] = Array.from({ length: 2 }, (_, i) => {
    const id = `sf-${i}`;
    const res = cupResultsMap.get(key(id));
    return {
      id,
      home: getWinner(`qf-${i * 2}`, `Winner QF-${i * 2 + 1}`),
      away: getWinner(`qf-${i * 2 + 1}`, `Winner QF-${i * 2 + 2}`),
      score: res?.score,
    };
  });

  const finalId = "final-1";
  const finalRes = cupResultsMap.get(key(finalId));
  const finalMatches: BracketMatch[] = [
    {
      id: finalId,
      home: getWinner("sf-0", "Winner SF-1"),
      away: getWinner("sf-1", "Winner SF-2"),
      score: finalRes?.score,
    },
  ];

  return [
    { name: "Round 1 (R16)", matches: round1Matches },
    { name: "Quarter-Finals", matches: qfMatches },
    { name: "Semi-Finals", matches: sfMatches },
    { name: "Final", matches: finalMatches },
  ];
}

export function recordCupMatchFromFixture(
  homeClub: string,
  awayClub: string,
  score: string,
  winner: string,
  cupName = "FA Cup"
): void {
  const key = (id: string) => `${cupName}:${id}`;
  const rounds = generateDomesticCupBracket(EPL_TEAMS, undefined, cupName);
  for (const r of rounds) {
    const match = r.matches.find(
      (m) =>
        (normalizeClubName(m.home) === normalizeClubName(homeClub) &&
          normalizeClubName(m.away) === normalizeClubName(awayClub)) ||
        (normalizeClubName(m.home) === normalizeClubName(awayClub) &&
          normalizeClubName(m.away) === normalizeClubName(homeClub))
    );
    if (match) {
      cupResultsMap.set(key(match.id), { score, winner });
      simulateNextCupRound(EPL_TEAMS, cupName);
      return;
    }
  }
  cupUserPairings.set(cupName, { home: homeClub, away: awayClub });
  cupResultsMap.set(key("r1-0"), { score, winner });
  simulateNextCupRound(EPL_TEAMS, cupName);
}

export function simulateNextCupRound(
  teams: string[] = EPL_TEAMS,
  cupName = "FA Cup"
): void {
  const key = (id: string) => `${cupName}:${id}`;
  const rounds = generateDomesticCupBracket(teams, undefined, cupName);
  const nextRound = rounds.find((r) =>
    r.matches.some(
      (m) =>
        !cupResultsMap.has(key(m.id)) &&
        !m.home.startsWith("Winner ") &&
        !m.away.startsWith("Winner ")
    )
  );
  if (!nextRound) return;

  for (const m of nextRound.matches) {
    if (cupResultsMap.has(key(m.id))) continue;
    const hg = Math.floor(Math.random() * 4);
    const ag = Math.floor(Math.random() * 4);
    if (hg !== ag) {
      cupResultsMap.set(key(m.id), {
        score: `${hg}-${ag}`,
        winner: hg > ag ? m.home : m.away,
      });
    } else {
      const hp = 3 + Math.floor(Math.random() * 3);
      let ap = 3 + Math.floor(Math.random() * 3);
      if (ap === hp) ap = hp === 5 ? 4 : hp + 1;
      cupResultsMap.set(key(m.id), {
        score: `${hg}-${ag} (${hp}-${ap}p)`,
        winner: hp > ap ? m.home : m.away,
      });
    }
  }
}
