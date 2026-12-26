import {
  COMPETITION_RULES_CONFIG,
  EFL_CUP_RULES,
  FA_CUP_RULES,
  type EnglandCupId,
} from "../../../../competitionLogic/england/rulesLogic";

export type RegionalZone = "North" | "South" | "Open";

export interface CupDrawMatch {
  id: string;
  roundNumber: number;
  home: string;
  away: string;
  zone: RegionalZone;
  neutralVenue: boolean;
}

export interface CupDrawInput {
  competitionId: EnglandCupId;
  roundNumber: number;
  participants: string[];
  seasonSeed: number;
  cityMap?: Record<string, string>;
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
    pairPool(north, "North", 11);
    pairPool(south, "South", 29);
  } else {
    pairPool(participants, "Open", 7);
  }

  return matches;
}
