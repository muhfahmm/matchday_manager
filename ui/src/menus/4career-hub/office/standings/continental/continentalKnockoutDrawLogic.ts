import {
  getEuropeanKnockoutDrawDate,
  type EuropeanCompetitionId,
  type EuropeanKnockoutDrawRound,
} from "../../../../../competitionLogic/europe/europeanScheduleLogic";
import type { StandingRow } from "../shared/standingsData";
import {
  careerStorage,
  getCareerSaveStorageKey,
} from "../../../careerStorage.ts";
import { dispatchCareerEvent } from "../../../careerEventBatch.ts";

const KNOCKOUT_DRAWS_STORAGE_KEY = "matchday_continental_knockout_draws";
const SCOPED_KNOCKOUT_DRAWS_STORAGE_KEY =
  "matchday_continental_knockout_draws_v1";
export const CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT =
  "matchday-continental-knockout-draw-updated";

export interface ContinentalKnockoutDrawTeam {
  club: string;
  pos: number;
}

export interface ContinentalKnockoutDrawTie {
  id: string;
  seededTeam: ContinentalKnockoutDrawTeam;
  unseededTeam: ContinentalKnockoutDrawTeam;
}

export interface ContinentalKnockoutDraw {
  competition: EuropeanCompetitionId;
  seasonYear: number;
  round: EuropeanKnockoutDrawRound;
  drawDate: string;
  ties: ContinentalKnockoutDrawTie[];
}

export function getEuropeanKnockoutFixtureId(
  competition: EuropeanCompetitionId,
  seasonYear: number,
  round: EuropeanKnockoutDrawRound,
  tieId: string,
  leg: 1 | 2
): string {
  return `fix-euro-knockout-${competition}-${seasonYear}-${round}-${tieId}-leg${leg}`;
}

export function getEuropeanFinalFixtureId(
  competition: EuropeanCompetitionId,
  seasonYear: number
): string {
  return `fix-euro-final-${competition}-${seasonYear}`;
}

function getStoredDraws(): Record<string, ContinentalKnockoutDraw> {
  try {
    const scopedKey = getCareerSaveStorageKey(
      SCOPED_KNOCKOUT_DRAWS_STORAGE_KEY
    );
    const scopedDraws = scopedKey
      ? careerStorage.getItem(scopedKey)
      : null;
    const legacyPersistentDraws = careerStorage.getItem(
      KNOCKOUT_DRAWS_STORAGE_KEY
    );
    const stored =
      scopedDraws ??
      legacyPersistentDraws ??
      sessionStorage.getItem(KNOCKOUT_DRAWS_STORAGE_KEY);
    if (!scopedDraws && stored && scopedKey) {
      careerStorage.setItem(scopedKey, stored);
      if (legacyPersistentDraws) {
        careerStorage.setItem(KNOCKOUT_DRAWS_STORAGE_KEY, "{}");
      }
      sessionStorage.removeItem(KNOCKOUT_DRAWS_STORAGE_KEY);
    }
    return stored
      ? (JSON.parse(stored) as Record<string, ContinentalKnockoutDraw>)
      : {};
  } catch (error) {
    console.error("Could not read saved continental knockout draws.", error);
    throw new Error("Could not read saved continental knockout draws.");
  }
}

function drawStorageId(
  competition: EuropeanCompetitionId,
  seasonYear: number,
  round: EuropeanKnockoutDrawRound
): string {
  return `${competition}-${seasonYear}-${round}`;
}

export function getStoredContinentalKnockoutDraw(
  competition: EuropeanCompetitionId,
  seasonYear: number,
  round: EuropeanKnockoutDrawRound
): ContinentalKnockoutDraw | undefined {
  return getStoredDraws()[drawStorageId(competition, seasonYear, round)];
}

function seededShuffle<T>(items: T[], seedText: string): T[] {
  const shuffled = [...items];
  let seed = Array.from(seedText).reduce(
    (value, char) =>
      Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0,
    2166136261
  );
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const swapIndex = seed % (index + 1);
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }
  return shuffled;
}

export function getContinentalRoundOf16DrawTeams(
  directRows: StandingRow[],
  playoffWinnerRows: StandingRow[]
): {
  seededTeams: ContinentalKnockoutDrawTeam[];
  unseededTeams: ContinentalKnockoutDrawTeam[];
} {
  return {
    seededTeams: directRows
      .filter((row) => row.pos >= 1 && row.pos <= 8)
      .sort((first, second) => first.pos - second.pos)
      .map(({ club, pos }) => ({ club, pos })),
    unseededTeams: playoffWinnerRows
      .map(({ club, pos }) => ({ club, pos }))
      .sort((first, second) => first.pos - second.pos),
  };
}

export function performContinentalRoundOf16Draw(
  competition: EuropeanCompetitionId,
  seasonYear: number,
  currentDate: string,
  seededTeams: ContinentalKnockoutDrawTeam[],
  unseededTeams: ContinentalKnockoutDrawTeam[]
): ContinentalKnockoutDraw {
  const existingDraw = getStoredContinentalKnockoutDraw(
    competition,
    seasonYear,
    "round_of_16"
  );
  if (existingDraw) return existingDraw;

  const drawDate = getEuropeanKnockoutDrawDate(
    competition,
    seasonYear,
    "round_of_16"
  );
  if (!drawDate || currentDate < drawDate) {
    throw new Error("The scheduled Round of 16 draw date has not been reached.");
  }
  if (seededTeams.length !== 8 || unseededTeams.length !== 8) {
    throw new Error("All 16 Round of 16 teams must be confirmed before the draw.");
  }

  const shuffledUnseededTeams = seededShuffle(
    unseededTeams,
    `${competition}-${seasonYear}-${drawDate}`
  );
  const draw: ContinentalKnockoutDraw = {
    competition,
    seasonYear,
    round: "round_of_16",
    drawDate,
    ties: seededTeams
      .slice()
      .sort((first, second) => first.pos - second.pos)
      .map((seededTeam, index) => ({
        id: `${competition}-${seasonYear}-round-of-16-${index + 1}`,
        seededTeam,
        unseededTeam: shuffledUnseededTeams[index],
      })),
  };

  const draws = getStoredDraws();
  draws[drawStorageId(competition, seasonYear, "round_of_16")] = draw;
  try {
    careerStorage.setItem(
      getCareerSaveStorageKey(SCOPED_KNOCKOUT_DRAWS_STORAGE_KEY) ??
        KNOCKOUT_DRAWS_STORAGE_KEY,
      JSON.stringify(draws)
    );
  } catch (error) {
    console.error("Could not save continental Round of 16 draw.", error);
    throw new Error("Could not save continental Round of 16 draw.");
  }
  dispatchCareerEvent(new Event(CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT));
  return draw;
}

export function performContinentalKnockoutDraw(
  competition: EuropeanCompetitionId,
  seasonYear: number,
  round: Exclude<EuropeanKnockoutDrawRound, "round_of_16">,
  currentDate: string,
  teams: ContinentalKnockoutDrawTeam[]
): ContinentalKnockoutDraw {
  const existingDraw = getStoredContinentalKnockoutDraw(
    competition,
    seasonYear,
    round
  );
  if (existingDraw) return existingDraw;

  const drawDate = getEuropeanKnockoutDrawDate(
    competition,
    seasonYear,
    round
  );
  if (!drawDate || currentDate < drawDate) {
    throw new Error(`The scheduled ${round} draw date has not been reached.`);
  }
  const expectedTeamCount = round === "quarter_final" ? 8 : 4;
  if (teams.length !== expectedTeamCount) {
    throw new Error(
      `All ${expectedTeamCount} teams must be confirmed before the ${round} draw.`
    );
  }

  const shuffledTeams = seededShuffle(
    teams,
    `${competition}-${seasonYear}-${round}-${drawDate}`
  );
  const ties: ContinentalKnockoutDrawTie[] = [];
  for (let index = 0; index < shuffledTeams.length; index += 2) {
    ties.push({
      id: `${competition}-${seasonYear}-${round}-${index / 2 + 1}`,
      seededTeam: shuffledTeams[index],
      unseededTeam: shuffledTeams[index + 1],
    });
  }
  const draw: ContinentalKnockoutDraw = {
    competition,
    seasonYear,
    round,
    drawDate,
    ties,
  };
  const draws = getStoredDraws();
  draws[drawStorageId(competition, seasonYear, round)] = draw;
  try {
    careerStorage.setItem(
      getCareerSaveStorageKey(SCOPED_KNOCKOUT_DRAWS_STORAGE_KEY) ??
        KNOCKOUT_DRAWS_STORAGE_KEY,
      JSON.stringify(draws)
    );
  } catch (error) {
    console.error(`Could not save continental ${round} draw.`, error);
    throw new Error(`Could not save continental ${round} draw.`);
  }
  dispatchCareerEvent(new Event(CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT));
  return draw;
}

export function clearContinentalKnockoutDrawsFromRound(
  competition: EuropeanCompetitionId,
  seasonYear: number,
  fromRound: EuropeanKnockoutDrawRound
): boolean {
  const rounds: EuropeanKnockoutDrawRound[] = [
    "round_of_16",
    "quarter_final",
    "semi_final",
  ];
  const firstRoundIndex = rounds.indexOf(fromRound);
  if (firstRoundIndex < 0) return false;

  const draws = getStoredDraws();
  let changed = false;
  for (const round of rounds.slice(firstRoundIndex)) {
    const key = drawStorageId(competition, seasonYear, round);
    if (draws[key]) {
      delete draws[key];
      changed = true;
    }
  }
  if (!changed) return false;

  try {
    careerStorage.setItem(
      getCareerSaveStorageKey(SCOPED_KNOCKOUT_DRAWS_STORAGE_KEY) ??
        KNOCKOUT_DRAWS_STORAGE_KEY,
      JSON.stringify(draws)
    );
  } catch (error) {
    console.error(
      `Could not clear continental knockout draws from ${fromRound}.`,
      error
    );
    throw new Error(
      `Could not clear continental knockout draws from ${fromRound}.`
    );
  }
  dispatchCareerEvent(new Event(CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT));
  return true;
}

export function resetContinentalKnockoutDraws(): void {
  try {
    const scopedKey = getCareerSaveStorageKey(
      SCOPED_KNOCKOUT_DRAWS_STORAGE_KEY
    );
    careerStorage.setItem(scopedKey ?? KNOCKOUT_DRAWS_STORAGE_KEY, "{}");
    if (scopedKey) careerStorage.setItem(KNOCKOUT_DRAWS_STORAGE_KEY, "{}");
    sessionStorage.removeItem(KNOCKOUT_DRAWS_STORAGE_KEY);
  } catch (error) {
    console.error("Could not reset continental knockout draws.", error);
    throw new Error("Could not reset continental knockout draws.");
  }
}
