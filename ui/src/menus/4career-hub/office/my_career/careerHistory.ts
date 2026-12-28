import {
  getRecordedFixtureResult,
  type FixtureItem,
} from "../fixtures/fixturesData";

export type CareerMatchResult = "W" | "D" | "L";
export type CareerMatchCategory =
  | "domestic_league"
  | "cup"
  | "european"
  | "playoff";

export interface CareerMatchRecord {
  date: string;
  competition: string;
  category: CareerMatchCategory;
  opponent: string;
  result: CareerMatchResult;
  goalsFor: number;
  goalsAgainst: number;
  stage: string;
  stageRank: number;
}

export interface CareerCompetitionRecord {
  name: string;
  category: CareerMatchCategory;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  bestStage: string;
}

export interface CareerSeasonRecord {
  seasonYear: number;
  club: string;
  league: string;
  tier: number;
  leaguePosition: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  movement: "promotion" | "relegation" | "stayed";
  movementReason?: string;
  trophies: string[];
  competitions: CareerCompetitionRecord[];
  matches: CareerMatchRecord[];
}

const STORAGE_KEY_PREFIX = "matchday_career_history_v1:";

function getStorageKey(saveId: string): string {
  return `${STORAGE_KEY_PREFIX}${encodeURIComponent(saveId)}`;
}

function stageRank(fixture: FixtureItem): number {
  if (fixture.europeanKnockoutRound) {
    const ranks: Record<string, number> = {
      knockout_playoff: 20,
      round_of_16: 30,
      quarter_final: 40,
      semi_final: 50,
      final: 60,
    };
    return ranks[fixture.europeanKnockoutRound] ?? 0;
  }
  if (fixture.comp === "continental") {
    const matchday = /MD\s*(\d+)/i.exec(fixture.round);
    if (matchday) return 10 + Number(matchday[1]);
  }
  if (typeof fixture.cupRoundNumber === "number") {
    return fixture.cupRoundNumber + 100;
  }
  const normalized = fixture.round.toLowerCase();
  if (normalized.includes("final")) return 60;
  if (normalized.includes("semi")) return 50;
  if (normalized.includes("quarter")) return 40;
  if (normalized.includes("round of 16")) return 30;
  return 0;
}

function getMatchScore(
  fixture: FixtureItem,
  recordedScore?: string
): { home: number; away: number } | undefined {
  const score = recordedScore ?? fixture.score;
  const match = score ? /^(\d+)-(\d+)/.exec(score) : null;
  return match
    ? { home: Number(match[1]), away: Number(match[2]) }
    : undefined;
}

export function createCareerSeasonRecord(input: {
  seasonYear: number;
  club: string;
  league: string;
  tier: number;
  leaguePosition: number;
  leaguePlayed: number;
  leagueWon: number;
  leagueDrawn: number;
  leagueLost: number;
  leagueGoalsFor: number;
  leagueGoalsAgainst: number;
  movement: "promotion" | "relegation" | "stayed";
  movementReason?: string;
  trophies: string[];
  fixtures: FixtureItem[];
}): CareerSeasonRecord {
  const matches = input.fixtures.flatMap((fixture) => {
    if (fixture.status !== "played") return [];
    const recorded = getRecordedFixtureResult(fixture.id);
    const scores = getMatchScore(fixture, recorded?.score);
    if (!scores) return [];
    const goalsFor = fixture.isHome ? scores.home : scores.away;
    const goalsAgainst = fixture.isHome ? scores.away : scores.home;
    const result =
      fixture.result ??
      recorded?.result ??
      (goalsFor > goalsAgainst ? "W" : goalsFor < goalsAgainst ? "L" : "D");
    const category: CareerMatchCategory =
      fixture.comp === "league"
        ? "domestic_league"
        : fixture.comp === "continental"
          ? "european"
          : fixture.comp === "playoff"
            ? "playoff"
            : "cup";
    return [{
      date: fixture.date,
      competition: fixture.compName,
      category,
      opponent: fixture.opponent,
      result,
      goalsFor,
      goalsAgainst,
      stage: fixture.round,
      stageRank: stageRank(fixture),
    }];
  });

  const competitionMap = new Map<string, CareerCompetitionRecord>();
  for (const match of matches) {
    const key = `${match.category}:${match.competition}`;
    const record = competitionMap.get(key) ?? {
      name: match.competition,
      category: match.category,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      bestStage: match.stage,
    };
    record.played += 1;
    if (match.result === "W") record.won += 1;
    else if (match.result === "D") record.drawn += 1;
    else record.lost += 1;
    record.goalsFor += match.goalsFor;
    record.goalsAgainst += match.goalsAgainst;
    const existingBest = matches.find(
      (candidate) =>
        candidate.category === match.category &&
        candidate.competition === match.competition &&
        candidate.stage === record.bestStage
    );
    if (!existingBest || match.stageRank > existingBest.stageRank) {
      record.bestStage = match.stage;
    }
    competitionMap.set(key, record);
  }

  const leagueRecord = {
    name: input.league,
    category: "domestic_league" as const,
    played: input.leaguePlayed,
    won: input.leagueWon,
    drawn: input.leagueDrawn,
    lost: input.leagueLost,
    goalsFor: input.leagueGoalsFor,
    goalsAgainst: input.leagueGoalsAgainst,
    bestStage: `Position ${input.leaguePosition}`,
  };
  competitionMap.set(`domestic_league:${input.league}`, leagueRecord);

  return {
    seasonYear: input.seasonYear,
    club: input.club,
    league: input.league,
    tier: input.tier,
    leaguePosition: input.leaguePosition,
    played: input.leaguePlayed,
    won: input.leagueWon,
    drawn: input.leagueDrawn,
    lost: input.leagueLost,
    goalsFor: input.leagueGoalsFor,
    goalsAgainst: input.leagueGoalsAgainst,
    movement: input.movement,
    movementReason: input.movementReason,
    trophies: Array.from(new Set(input.trophies)),
    competitions: Array.from(competitionMap.values()).sort(
      (first, second) =>
        first.category.localeCompare(second.category) ||
        first.name.localeCompare(second.name)
    ),
    matches: matches.sort((first, second) =>
      first.date.localeCompare(second.date)
    ),
  };
}

export function getCareerHistory(saveId: string): CareerSeasonRecord[] {
  try {
    const raw = localStorage.getItem(getStorageKey(saveId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (
      !Array.isArray(parsed) ||
      parsed.some(
        (record) =>
          typeof record !== "object" ||
          record === null ||
          typeof (record as CareerSeasonRecord).seasonYear !== "number" ||
          !Array.isArray((record as CareerSeasonRecord).matches) ||
          !Array.isArray((record as CareerSeasonRecord).trophies)
      )
    ) {
      throw new Error("Career history data has an invalid format.");
    }
    return (parsed as CareerSeasonRecord[]).sort(
      (first, second) => first.seasonYear - second.seasonYear
    );
  } catch (error) {
    console.error("Could not load saved career history.", error);
    throw new Error("Could not load saved career history.");
  }
}

export function saveCareerSeasonRecord(
  saveId: string,
  record: CareerSeasonRecord
): void {
  const history = getCareerHistory(saveId).filter(
    (season) => season.seasonYear !== record.seasonYear
  );
  history.push(record);
  history.sort((first, second) => first.seasonYear - second.seasonYear);
  try {
    localStorage.setItem(getStorageKey(saveId), JSON.stringify(history));
  } catch (error) {
    console.error("Could not persist the career season archive.", error);
    throw new Error("Could not save this season to the career archive.");
  }
}

export function removeCareerSeasonRecord(
  saveId: string,
  seasonYear: number
): void {
  const history = getCareerHistory(saveId).filter(
    (season) => season.seasonYear !== seasonYear
  );
  localStorage.setItem(getStorageKey(saveId), JSON.stringify(history));
}
