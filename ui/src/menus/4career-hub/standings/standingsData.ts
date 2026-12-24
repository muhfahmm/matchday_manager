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

const EPL_TEAMS = [
  "Arsenal", "Aston Villa", "Bournemouth", "Brentford", "Brighton",
  "Burnley", "Chelsea", "Crystal Palace", "Everton", "Fulham",
  "Leeds United", "Liverpool", "Man City", "Man United", "Newcastle",
  "Nott'm Forest", "Sunderland", "Tottenham", "West Ham", "Wolves",
];

export function getLeagueStandings(teams: string[] = EPL_TEAMS): StandingRow[] {
  return teams.map((club, idx) => {
    const pos = idx + 1;
    let zone: StandingRow["zone"];
    if (pos <= 4) zone = "ucl";
    else if (pos === 5) zone = "uel";
    else if (pos >= teams.length - 2) zone = "relegation";

    return {
      pos,
      club,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      pts: 0,
      zone,
    };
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
  teams: string[] = EPL_TEAMS
): BracketRound[] {
  // Ambil 16 tim (pangkat 2 terdekat) untuk bracket Round 1 -> QF -> SF -> Final
  const pool = teams.slice(0, 16);
  const round1Matches: BracketMatch[] = [];
  for (let i = 0; i < pool.length; i += 2) {
    round1Matches.push({
      id: `r1-${i}`,
      home: pool[i],
      away: pool[i + 1] ?? "TBD",
    });
  }

  return [
    { name: "Round 1 (R16)", matches: round1Matches },
    {
      name: "Quarter-Finals",
      matches: Array.from({ length: 4 }, (_, i) => ({
        id: `qf-${i}`,
        home: `Winner R1-${i * 2 + 1}`,
        away: `Winner R1-${i * 2 + 2}`,
      })),
    },
    {
      name: "Semi-Finals",
      matches: Array.from({ length: 2 }, (_, i) => ({
        id: `sf-${i}`,
        home: `Winner QF-${i * 2 + 1}`,
        away: `Winner QF-${i * 2 + 2}`,
      })),
    },
    {
      name: "Final",
      matches: [
        {
          id: "final-1",
          home: "Winner SF-1",
          away: "Winner SF-2",
        },
      ],
    },
  ];
}
