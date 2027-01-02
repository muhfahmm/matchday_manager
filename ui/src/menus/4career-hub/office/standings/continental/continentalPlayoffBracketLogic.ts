import {
  UCL_LEAGUE_PHASE_RULES,
  getEuropeanPlayoffDrawDate,
  type EuropeanCompetitionId,
} from "../../../../../competitionLogic/europe/europeanScheduleLogic";
import type { StandingRow } from "../shared/standingsData";
import {
  clearCareerSaveItem,
  getCareerSaveItem,
  setCareerSaveItem,
} from "../../../careerStorage.ts";
import { dispatchCareerEvent } from "../../../careerEventBatch.ts";

const PLAYOFF_DRAWS_STORAGE_KEY = "matchday_continental_playoff_draws";
export const CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT =
  "matchday-continental-playoff-draw-updated";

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
    const stored = getCareerSaveItem(PLAYOFF_DRAWS_STORAGE_KEY);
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

export function getStoredContinentalPlayoffDraw(
  competition: EuropeanCompetitionId,
  seasonYear: number
): ContinentalPlayoffDraw | undefined {
  return getStoredDraws()[drawStorageId(competition, seasonYear)];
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
  if (
    rows.length < UCL_LEAGUE_PHASE_RULES.teamCount ||
    rows.some((row) => row.played < UCL_LEAGUE_PHASE_RULES.matchdayCount) ||
    Array.from({ length: 24 }, (_, index) => index + 1).some(
      (position) => !rowsByPosition.has(position)
    )
  ) {
    throw new Error("All eight league-phase matchdays must finish before the draw.");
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
    setCareerSaveItem(PLAYOFF_DRAWS_STORAGE_KEY, JSON.stringify(draws));
  } catch (error) {
    console.error("Could not save continental playoff draw.", error);
    throw new Error("Could not save continental playoff draw.");
  }
  dispatchCareerEvent(new Event(CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT));
  return draw;
}

export function resetContinentalPlayoffDraws(): void {
  try {
    clearCareerSaveItem(PLAYOFF_DRAWS_STORAGE_KEY);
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
