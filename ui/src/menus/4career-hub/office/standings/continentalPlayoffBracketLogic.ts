import {
  UCL_LEAGUE_PHASE_RULES,
  getEuropeanKnockoutDrawDate,
  getEuropeanPlayoffDrawDate,
  type EuropeanKnockoutDrawRound,
  type EuropeanCompetitionId,
} from "../../../../competitionLogic/europe/europeanScheduleLogic";
import type { StandingRow } from "./standingsData";

const PLAYOFF_DRAWS_STORAGE_KEY = "matchday_continental_playoff_draws";
const ROUND_OF_16_DRAWS_STORAGE_KEY =
  "matchday_continental_round_of_16_draws";
const KNOCKOUT_DRAWS_STORAGE_KEY =
  "matchday_continental_knockout_draws";
export const CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT =
  "matchday-continental-playoff-draw-updated";

// Conference League hanya memainkan 6 matchday di fase liga, UCL/UEL 8.
const UECL_LEAGUE_PHASE_MATCHDAY_COUNT = 6;

function getLeaguePhaseMatchdayCount(
  competition: EuropeanCompetitionId
): number {
  return competition === "uecl"
    ? UECL_LEAGUE_PHASE_MATCHDAY_COUNT
    : UCL_LEAGUE_PHASE_RULES.matchdayCount;
}

export interface DrawnContinentalPlayoffTie {
  id: string;
  seededTeam: { club: string; pos: number };
  unseededTeam: { club: string; pos: number };
}

export interface ContinentalPlayoffDraw {
  competition: EuropeanCompetitionId;
  seasonYear: number;
  drawDate: string;
  ties: DrawnContinentalPlayoffTie[];
}

export interface DrawnContinentalRoundOf16Tie {
  id: string;
  directTeam: { club: string; pos: number };
  playoffWinner: { club: string; pos: number };
}

export interface ContinentalRoundOf16Draw {
  competition: EuropeanCompetitionId;
  seasonYear: number;
  drawDate: string;
  conducted: boolean;
  ties: DrawnContinentalRoundOf16Tie[];
}

export interface DrawnContinentalKnockoutTie {
  id: string;
  firstTeam: { club: string; pos: number };
  secondTeam: { club: string; pos: number };
}

export interface ContinentalKnockoutDraw {
  competition: EuropeanCompetitionId;
  seasonYear: number;
  round: "quarter_final" | "semi_final";
  drawDate: string;
  conducted: boolean;
  ties: DrawnContinentalKnockoutTie[];
}

export interface ContinentalPlayoffSeedGroup {
  id: string;
  seededTeams: StandingRow[];
  unseededTeams: StandingRow[];
}

export interface ContinentalPlayoffBracket {
  competition: EuropeanCompetitionId;
  directRoundOf16Teams: StandingRow[];
  seedGroups: ContinentalPlayoffSeedGroup[];
  draw?: ContinentalPlayoffDraw;
}

function getStoredDraws(): Record<string, ContinentalPlayoffDraw> {
  try {
    const stored = sessionStorage.getItem(PLAYOFF_DRAWS_STORAGE_KEY);
    return stored
      ? (JSON.parse(stored) as Record<string, ContinentalPlayoffDraw>)
      : {};
  } catch (error) {
    console.error("Could not read saved continental playoff draws.", error);
    throw new Error("Could not read saved continental playoff draws.");
  }
}

function drawStorageId(
  competition: EuropeanCompetitionId,
  seasonYear: number
): string {
  return `${competition}-${seasonYear}`;
}

function getStoredRoundOf16Draws(): Record<string, ContinentalRoundOf16Draw> {
  try {
    const stored = sessionStorage.getItem(ROUND_OF_16_DRAWS_STORAGE_KEY);
    return stored
      ? (JSON.parse(stored) as Record<string, ContinentalRoundOf16Draw>)
      : {};
  } catch (error) {
    console.error("Could not read saved continental Round of 16 draws.", error);
    throw new Error("Could not read saved continental Round of 16 draws.");
  }
}

function getStoredKnockoutDraws(): Record<string, ContinentalKnockoutDraw> {
  try {
    const stored = sessionStorage.getItem(KNOCKOUT_DRAWS_STORAGE_KEY);
    return stored
      ? (JSON.parse(stored) as Record<string, ContinentalKnockoutDraw>)
      : {};
  } catch (error) {
    console.error("Could not read saved continental knockout draws.", error);
    throw new Error("Could not read saved continental knockout draws.");
  }
}

function knockoutDrawStorageId(
  competition: EuropeanCompetitionId,
  seasonYear: number,
  round: "quarter_final" | "semi_final"
): string {
  return `${drawStorageId(competition, seasonYear)}-${round}`;
}

export function getStoredContinentalPlayoffDraw(
  competition: EuropeanCompetitionId,
  seasonYear: number
): ContinentalPlayoffDraw | undefined {
  return getStoredDraws()[drawStorageId(competition, seasonYear)];
}

export function getStoredContinentalRoundOf16Draw(
  competition: EuropeanCompetitionId,
  seasonYear: number
): ContinentalRoundOf16Draw | undefined {
  const draw = getStoredRoundOf16Draws()[drawStorageId(competition, seasonYear)];
  return draw?.conducted === true ? draw : undefined;
}

export function getStoredContinentalKnockoutDraw(
  competition: EuropeanCompetitionId,
  seasonYear: number,
  round: "quarter_final" | "semi_final"
): ContinentalKnockoutDraw | undefined {
  const draw = getStoredKnockoutDraws()[
    knockoutDrawStorageId(competition, seasonYear, round)
  ];
  return draw?.conducted === true ? draw : undefined;
}

export function performContinentalKnockoutDraw(
  competition: EuropeanCompetitionId,
  seasonYear: number,
  currentDate: string,
  round: "quarter_final" | "semi_final",
  qualifiedTeams: Array<{ club: string; pos: number }>
): ContinentalKnockoutDraw {
  const existingDraw = getStoredContinentalKnockoutDraw(
    competition,
    seasonYear,
    round
  );
  if (existingDraw) return existingDraw;
  const drawDate = getEuropeanKnockoutDrawDate(seasonYear, round);
  if (currentDate < drawDate) {
    throw new Error(`The scheduled ${round} draw date has not been reached.`);
  }
  const teamCount = round === "quarter_final" ? 8 : 4;
  if (
    qualifiedTeams.length !== teamCount ||
    new Set(qualifiedTeams.map((team) => team.club)).size !== teamCount
  ) {
    throw new Error(`All ${teamCount} teams must qualify before the ${round} draw.`);
  }

  const shuffledTeams = [...qualifiedTeams];
  for (let index = shuffledTeams.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffledTeams[index], shuffledTeams[swapIndex]] = [
      shuffledTeams[swapIndex],
      shuffledTeams[index],
    ];
  }
  const ties = Array.from({ length: teamCount / 2 }, (_, index) => ({
    id: `${round}-tie-${index + 1}`,
    firstTeam: shuffledTeams[index * 2],
    secondTeam: shuffledTeams[index * 2 + 1],
  }));
  const draw: ContinentalKnockoutDraw = {
    competition,
    seasonYear,
    round,
    drawDate,
    conducted: true,
    ties,
  };
  const draws = getStoredKnockoutDraws();
  draws[knockoutDrawStorageId(competition, seasonYear, round)] = draw;
  try {
    sessionStorage.setItem(KNOCKOUT_DRAWS_STORAGE_KEY, JSON.stringify(draws));
  } catch (error) {
    console.error(`Could not save continental ${round} draw.`, error);
    throw new Error(`Could not save continental ${round} draw.`);
  }
  window.dispatchEvent(new Event(CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT));
  return draw;
}

export function performContinentalRoundOf16Draw(
  competition: EuropeanCompetitionId,
  seasonYear: number,
  currentDate: string,
  directTeams: StandingRow[],
  playoffWinners: StandingRow[]
): ContinentalRoundOf16Draw {
  const existingDraw = getStoredContinentalRoundOf16Draw(
    competition,
    seasonYear
  );
  if (existingDraw) return existingDraw;
  if (directTeams.length !== 8 || playoffWinners.length !== 8) {
    throw new Error("All 16 Round of 16 teams must be confirmed before drawing.");
  }

  const directByPosition = new Map(
    directTeams.map((team) => [team.pos, team])
  );
  const playoffDraw = getStoredContinentalPlayoffDraw(
    competition,
    seasonYear
  );
  if (!playoffDraw || playoffDraw.ties.length !== 8 || playoffWinners.length !== 8) {
    throw new Error("All eight playoff winners must be confirmed before the draw.");
  }
  const winnersByClub = new Map(
    playoffWinners.map((team) => [team.club, team])
  );
  const winnersBySeedPosition = new Map<number, StandingRow>();
  for (const tie of playoffDraw.ties) {
    const winner =
      winnersByClub.get(tie.seededTeam.club) ??
      winnersByClub.get(tie.unseededTeam.club);
    if (!winner) {
      throw new Error("A playoff winner is missing from the qualified teams.");
    }
    winnersBySeedPosition.set(tie.seededTeam.pos, winner);
  }
  const ties: DrawnContinentalRoundOf16Tie[] = [];
  for (let groupIndex = 0; groupIndex < 4; groupIndex += 1) {
    const directGroup = [
      directByPosition.get(groupIndex * 2 + 1),
      directByPosition.get(groupIndex * 2 + 2),
    ];
    const playoffPositions = [15 - groupIndex * 2, 16 - groupIndex * 2];
    const playoffGroup = playoffPositions.map((position) =>
      winnersBySeedPosition.get(position)
    );
    const [firstDirect, secondDirect] = directGroup;
    const [firstWinner, secondWinner] = playoffGroup;
    if (
      !firstDirect ||
      !secondDirect ||
      !firstWinner ||
      !secondWinner
    ) {
      throw new Error("A Round of 16 path is missing a qualified team.");
    }
    const pairings =
      Math.random() < 0.5
        ? [
            [firstDirect, firstWinner],
            [secondDirect, secondWinner],
          ]
        : [
            [firstDirect, secondWinner],
            [secondDirect, firstWinner],
          ];
    for (const [direct, winner] of pairings) {
      ties.push({
        id: `round-of-16-tie-${direct.pos}`,
        directTeam: { club: direct.club, pos: direct.pos },
        playoffWinner: { club: winner.club, pos: winner.pos },
      });
    }
  }

  const draw: ContinentalRoundOf16Draw = {
    competition,
    seasonYear,
    drawDate: currentDate,
    conducted: true,
    ties,
  };
  const draws = getStoredRoundOf16Draws();
  draws[drawStorageId(competition, seasonYear)] = draw;
  try {
    sessionStorage.setItem(
      ROUND_OF_16_DRAWS_STORAGE_KEY,
      JSON.stringify(draws)
    );
    const knockoutDraws = getStoredKnockoutDraws();
    delete knockoutDraws[
      knockoutDrawStorageId(competition, seasonYear, "quarter_final")
    ];
    delete knockoutDraws[
      knockoutDrawStorageId(competition, seasonYear, "semi_final")
    ];
    sessionStorage.setItem(
      KNOCKOUT_DRAWS_STORAGE_KEY,
      JSON.stringify(knockoutDraws)
    );
  } catch (error) {
    console.error("Could not save continental Round of 16 draw.", error);
    throw new Error("Could not save continental Round of 16 draw.");
  }
  window.dispatchEvent(new Event(CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT));
  return draw;
}

export function performContinentalPlayoffDraw(
  competition: EuropeanCompetitionId,
  seasonYear: number,
  currentDate: string,
  rows: StandingRow[]
): ContinentalPlayoffDraw {
  const existingDraw = getStoredContinentalPlayoffDraw(competition, seasonYear);
  if (existingDraw) return existingDraw;

  const drawDate = getEuropeanPlayoffDrawDate(competition, seasonYear);
  if (!drawDate || currentDate < drawDate) {
    throw new Error("The scheduled playoff draw date has not been reached.");
  }

  const rowsByPosition = new Map(rows.map((row) => [row.pos, row]));
  const matchdayCount = getLeaguePhaseMatchdayCount(competition);
  if (
    rows.length < UCL_LEAGUE_PHASE_RULES.teamCount ||
    rows.some((row) => row.played < matchdayCount) ||
    Array.from({ length: 24 }, (_, index) => index + 1).some(
      (position) => !rowsByPosition.has(position)
    )
  ) {
    throw new Error(
      `All ${matchdayCount} ${competition.toUpperCase()} league-phase matchdays must finish before the draw.`
    );
  }

  const ties: DrawnContinentalPlayoffTie[] = [];
  for (let groupIndex = 0; groupIndex < 4; groupIndex += 1) {
    const firstSeededPosition = 9 + groupIndex * 2;
    const unseededPositions = [
      24 - groupIndex * 2,
      23 - groupIndex * 2,
    ];
    const firstOpponentIndex = Math.random() < 0.5 ? 0 : 1;
    for (let tieIndex = 0; tieIndex < 2; tieIndex += 1) {
      const seededPosition = firstSeededPosition + tieIndex;
      const unseededPosition =
        unseededPositions[(tieIndex + firstOpponentIndex) % 2];
      const seededTeam = rowsByPosition.get(seededPosition);
      const unseededTeam = rowsByPosition.get(unseededPosition);
      if (!seededTeam || !unseededTeam) {
        throw new Error("A playoff seed is missing from the final standings.");
      }
      ties.push({
        id: `playoff-tie-${seededPosition}`,
        seededTeam: { club: seededTeam.club, pos: seededTeam.pos },
        unseededTeam: { club: unseededTeam.club, pos: unseededTeam.pos },
      });
    }
  }

  const draw: ContinentalPlayoffDraw = {
    competition,
    seasonYear,
    drawDate,
    ties,
  };
  const draws = getStoredDraws();
  draws[drawStorageId(competition, seasonYear)] = draw;
  try {
    sessionStorage.setItem(PLAYOFF_DRAWS_STORAGE_KEY, JSON.stringify(draws));
  } catch (error) {
    console.error("Could not save continental playoff draw.", error);
    throw new Error("Could not save continental playoff draw.");
  }
  window.dispatchEvent(new Event(CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT));
  return draw;
}

export function resetContinentalPlayoffDraws(): void {
  try {
    sessionStorage.removeItem(PLAYOFF_DRAWS_STORAGE_KEY);
    sessionStorage.removeItem(ROUND_OF_16_DRAWS_STORAGE_KEY);
    sessionStorage.removeItem(KNOCKOUT_DRAWS_STORAGE_KEY);
  } catch (error) {
    console.error("Could not reset continental playoff draws.", error);
    throw new Error("Could not reset continental playoff draws.");
  }
}

export function buildContinentalPlayoffBracket(
  competition: EuropeanCompetitionId,
  seasonYear: number,
  rows: StandingRow[]
): ContinentalPlayoffBracket | undefined {
  const rowsByPosition = new Map(rows.map((row) => [row.pos, row]));
  const requiredPositions = Array.from({ length: 24 }, (_, index) => index + 1);
  if (requiredPositions.some((position) => !rowsByPosition.has(position))) {
    return undefined;
  }

  const directRoundOf16Teams: StandingRow[] = [];
  for (const position of requiredPositions.slice(0, 8)) {
    const row = rowsByPosition.get(position);
    if (!row) return undefined;
    directRoundOf16Teams.push(row);
  }

  const seedGroups: ContinentalPlayoffSeedGroup[] = [];
  for (let groupIndex = 0; groupIndex < 4; groupIndex += 1) {
    const seededTeams: StandingRow[] = [];
    const unseededTeams: StandingRow[] = [];
    for (const offset of [0, 1]) {
      const seeded = rowsByPosition.get(9 + groupIndex * 2 + offset);
      const unseeded = rowsByPosition.get(24 - groupIndex * 2 - offset);
      if (!seeded || !unseeded) return undefined;
      seededTeams.push(seeded);
      unseededTeams.push(unseeded);
    }
    seedGroups.push({
      id: `seed-group-${groupIndex + 1}`,
      seededTeams,
      unseededTeams,
    });
  }

  return {
    competition,
    directRoundOf16Teams,
    seedGroups,
    draw: getStoredContinentalPlayoffDraw(competition, seasonYear),
  };
}