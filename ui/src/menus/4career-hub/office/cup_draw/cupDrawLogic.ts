import {
  COMPETITION_RULES_CONFIG,
  EFL_CUP_RULES,
  FA_CUP_RULES,
  type EnglandCupId,
} from "../../../../competitionLogic/england/rulesLogic";
import {
  EFL_CHAMPIONSHIP_TEAMS,
  EFL_LEAGUE_ONE_TEAMS,
  EFL_LEAGUE_TWO_TEAMS,
  EPL_TEAMS,
} from "../standings/standingsData";

export type RegionalZone = "North" | "South" | "Open";

export interface CupDrawMatch {
  id: string;
  roundNumber: number;
  home: string;
  away: string;
  zone: RegionalZone;
  neutralVenue: boolean;
  winner?: string;
}

export interface CupDrawInput {
  competitionId: EnglandCupId;
  roundNumber: number;
  participants: string[];
  seasonSeed: number;
  cityMap?: Record<string, string>;
}

export interface CupDrawCalendarEvent {
  id: string;
  date: string;
  competitionId: EnglandCupId;
  roundNumber: number;
}

export interface CupScheduleSelection {
  competitionId: EnglandCupId;
  roundNumber: number;
  matchId: string;
}

const CUP_DRAW_STORAGE_KEY = "matchday_cup_draw_v3";
const PREVIOUS_CUP_DRAW_STORAGE_KEY = "matchday_cup_draw_v2";
const LEGACY_CUP_DRAW_STORAGE_KEY = "matchday_cup_draw";
export const CUP_DRAW_UPDATED_EVENT = "matchday-cup-draw-updated";

export function notifyCupDrawUpdated(): void {
  window.dispatchEvent(new Event(CUP_DRAW_UPDATED_EVENT));
}

const CUP_DRAW_DATES: Record<EnglandCupId, { date: string; roundNumber: number }[]> = {
  efl_cup: [
    { date: "2026-07-20", roundNumber: 1 },
    { date: "2026-08-25", roundNumber: 2 },
    { date: "2026-09-08", roundNumber: 3 },
    { date: "2026-09-29", roundNumber: 4 },
    { date: "2026-11-03", roundNumber: 5 },
    { date: "2026-12-02", roundNumber: 6 },
  ],
  fa_cup: [
    { date: "2026-10-19", roundNumber: 1 },
    { date: "2026-11-09", roundNumber: 2 },
    { date: "2026-12-07", roundNumber: 3 },
    { date: "2027-01-11", roundNumber: 4 },
    { date: "2027-02-08", roundNumber: 5 },
    { date: "2027-02-22", roundNumber: 6 },
    { date: "2027-03-15", roundNumber: 7 },
  ],
};

export function getCupDrawCalendarEvents(
  cupCompetitions: string
): CupDrawCalendarEvent[] {
  const cups = cupCompetitions
    .split(/[|,]/)
    .map((cup) => cup.trim().toLowerCase());
  const includesFaCup = cups.some((cup) => cup.includes("fa cup"));
  const includesEflCup = cups.some(
    (cup) => cup.includes("carabao") || cup.includes("efl cup")
  );
  return [
    ...(includesEflCup
      ? CUP_DRAW_DATES.efl_cup.map((draw) => ({
          ...draw,
          id: `efl_cup-draw-r${draw.roundNumber}`,
          competitionId: "efl_cup" as const,
        }))
      : []),
    ...(includesFaCup
      ? CUP_DRAW_DATES.fa_cup.map((draw) => ({
          ...draw,
          id: `fa_cup-draw-r${draw.roundNumber}`,
          competitionId: "fa_cup" as const,
        }))
      : []),
  ].sort((a, b) => a.date.localeCompare(b.date));
}

export function getCupRoundParticipants(
  competitionId: EnglandCupId,
  roundNumber: number
): string[] {
  const previousRoundMatches =
    roundNumber > 1
      ? getStoredCupDraw(competitionId, roundNumber - 1)
      : [];
  const previousRoundWinners =
    previousRoundMatches.length > 0 &&
    previousRoundMatches.every((match) => Boolean(match.winner))
      ? previousRoundMatches.map((match) => match.winner!)
      : [];

  if (competitionId === "fa_cup") {
    const qualifyingTeams = Array.from(
      { length: 32 },
      (_, index) => `Non-League Qualifier ${String(index + 1).padStart(2, "0")}`
    );
    if (roundNumber === 1) {
      return [
        ...EFL_LEAGUE_TWO_TEAMS,
        ...EFL_LEAGUE_ONE_TEAMS,
        ...qualifyingTeams,
      ];
    }
    if (previousRoundWinners.length === 0) return [];
    if (roundNumber === 2) return previousRoundWinners;
    if (roundNumber === 3) {
      return [
        ...EPL_TEAMS,
        ...EFL_CHAMPIONSHIP_TEAMS,
        ...previousRoundWinners,
      ];
    }
    return previousRoundWinners;
  }

  if (roundNumber === 1) {
    return [
      ...EFL_LEAGUE_TWO_TEAMS,
      ...EFL_LEAGUE_ONE_TEAMS,
      ...EFL_CHAMPIONSHIP_TEAMS.slice(8),
    ];
  }
  if (previousRoundWinners.length === 0) return [];
  if (roundNumber === 2) {
    return [...previousRoundWinners, ...EFL_CHAMPIONSHIP_TEAMS.slice(0, 8)];
  }
  if (roundNumber === 3) {
    return [...previousRoundWinners, ...EPL_TEAMS.slice(0, 12)];
  }
  return previousRoundWinners;
}

export function isCupDrawCompleted(event: CupDrawCalendarEvent): boolean {
  return getStoredCupDraw(event.competitionId, event.roundNumber).length > 0;
}

export function prepareCupRoundParticipants(
  competitionId: EnglandCupId,
  roundNumber: number
): string[] {
  return getCupRoundParticipants(competitionId, roundNumber);
}

export function performCupDraw(event: CupDrawCalendarEvent): CupDrawMatch[] | null {
  const participants = prepareCupRoundParticipants(
    event.competitionId,
    event.roundNumber
  );
  if (participants.length < 2) return null;

  const drawn = drawCupRound({
    competitionId: event.competitionId,
    roundNumber: event.roundNumber,
    participants,
    seasonSeed: Number(event.date.replace(/-/g, "")),
  });
  if (drawn.length === 0) return null;
  saveCupDraw(event.competitionId, event.roundNumber, drawn);
  return drawn;
}

export function saveCupDraw(
  competitionId: EnglandCupId,
  roundNumber: number,
  matches: CupDrawMatch[]
): void {
  try {
    const raw = sessionStorage.getItem(CUP_DRAW_STORAGE_KEY);
    const draws: Record<string, CupDrawMatch[]> = raw ? JSON.parse(raw) : {};
    for (const key of Object.keys(draws)) {
      const storedRound = new RegExp(`^${competitionId}-r(\\d+)$`).exec(key);
      if (storedRound && Number(storedRound[1]) > roundNumber) {
        delete draws[key];
      }
    }
    draws[`${competitionId}-r${roundNumber}`] = matches;
    sessionStorage.setItem(CUP_DRAW_STORAGE_KEY, JSON.stringify(draws));
    notifyCupDrawUpdated();
  } catch {
    // Ignore storage errors; the in-memory draw remains usable.
  }
}

export function getStoredCupDraw(
  competitionId: EnglandCupId,
  roundNumber: number
): CupDrawMatch[] {
  try {
    const raw = sessionStorage.getItem(CUP_DRAW_STORAGE_KEY);
    if (!raw) return [];
    const draws = JSON.parse(raw) as Record<string, CupDrawMatch[]>;
    return draws[`${competitionId}-r${roundNumber}`] ?? [];
  } catch {
    return [];
  }
}

export function clearStoredCupDraws(): void {
  try {
    sessionStorage.removeItem(CUP_DRAW_STORAGE_KEY);
    sessionStorage.removeItem(PREVIOUS_CUP_DRAW_STORAGE_KEY);
    sessionStorage.removeItem(LEGACY_CUP_DRAW_STORAGE_KEY);
    notifyCupDrawUpdated();
  } catch {
    // Ignore storage errors.
  }
}

export function recordStoredCupDrawWinner(
  fixtureId: string,
  winner: string
): void {
  const matchId = /^(efl_cup|fa_cup)-r(\d+)-/.exec(fixtureId);
  if (!matchId) return;

  const competitionId = matchId[1] as EnglandCupId;
  const roundNumber = Number(matchId[2]);
  const matches = getStoredCupDraw(competitionId, roundNumber);
  const matchIndex = matches.findIndex((match) => match.id === fixtureId);
  if (matchIndex < 0) return;

  matches[matchIndex] = { ...matches[matchIndex], winner };
  for (const [index, match] of matches.entries()) {
    if (index !== matchIndex && !match.winner) {
      matches[index] = {
        ...match,
        winner: Math.random() < 0.5 ? match.home : match.away,
      };
    }
  }
  saveCupDraw(competitionId, roundNumber, matches);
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
 * Lazy deterministic cup draw per round.
 * Supports regional North/South pools (EFL Cup R1-R2), open draw (R3+),
 * neutral venue (Wembley) for SF/Final, and same-city home collision guard.
 */
export function drawCupRound(input: CupDrawInput): CupDrawMatch[] {
  const { competitionId, roundNumber, participants, seasonSeed, cityMap } = input;
  const config = COMPETITION_RULES_CONFIG[competitionId];
  const rules = competitionId === "efl_cup" ? EFL_CUP_RULES : FA_CUP_RULES;
  const roundMeta = rules.rounds.find((r) => r.round === roundNumber);
  const neutralVenue = roundMeta?.neutralVenue ?? false;
  const isRegional = config.regional_draw_rounds.includes(roundNumber);
  const baseSeed = hashString(`${seasonSeed}-${competitionId}-${roundNumber}`);

  const matches: CupDrawMatch[] = [];
  const usedHomeCities = new Set<string>();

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

  if (isRegional) {
    const north = participants.filter((c) => NORTH_CLUBS.has(c));
    const south = participants.filter((c) => !NORTH_CLUBS.has(c));
    if (north.length % 2 === 1 && south.length % 2 === 1) {
      south.push(north.pop()!);
    }
    pairPool(north, "North", 11);
    pairPool(south, "South", 29);
  } else {
    pairPool(participants, "Open", 7);
  }

  return matches;
}
