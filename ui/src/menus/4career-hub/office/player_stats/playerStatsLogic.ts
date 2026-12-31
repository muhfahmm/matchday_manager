import type { PlayerRow } from "../../home/HomeTab";
import type { FixtureComp, FixtureItem } from "../fixtures/fixturesData";
import type { PlayerTally } from "../../../match_menu/logic/ratingMemory";
import { buildLineup } from "../../../match_menu/matchLineup.ts";

export const PLAYER_STATS_UPDATED_EVENT = "matchday-player-stats-updated";

export interface PlayerMatchLine {
  playerId: string;
  name: string;
  position: string;
  ovr: number;
  minutes: number;
  goals: number;
  ownGoals: number;
  assists: number;
  shots: number;
  saves: number;
  goalsConceded: number;
  tackles: number;
  interceptions: number;
  passesCompleted: number;
  passesLost: number;
  fouls: number;
  yellowCards: number;
  redCards: number;
  cleanSheet: boolean;
  rating: number;
}

export interface PlayerMatchRecord {
  fixtureId: string;
  date: string;
  seasonYear: number;
  teamId: string;
  competition: FixtureComp;
  competitionName: string;
  opponent: string;
  isHome: boolean;
  homeScore: number;
  awayScore: number;
  players: PlayerMatchLine[];
  source?: "match_engine" | "score_estimate";
}

export interface CompletedMatchResult {
  homeScore: number;
  awayScore: number;
  playerStats: PlayerMatchLine[];
}

export interface AggregatedPlayerStats {
  player: Pick<PlayerRow, "id" | "name" | "position" | "ovr">;
  appearances: number;
  starts: number;
  minutes: number;
  goals: number;
  ownGoals: number;
  assists: number;
  shots: number;
  saves: number;
  goalsConceded: number;
  tackles: number;
  interceptions: number;
  passesCompleted: number;
  passesLost: number;
  fouls: number;
  yellowCards: number;
  redCards: number;
  cleanSheets: number;
  ratingTotal: number;
  averageRating: number;
}

export function buildPlayerMatchLines(
  players: PlayerRow[],
  teamIndex: 0 | 1,
  tallies: ReadonlyMap<string, PlayerTally>,
  ratings: ReadonlyMap<string, number>
): PlayerMatchLine[] {
  return players.flatMap((player) => {
    const simId = `${teamIndex}-${player.id}`;
    const tally = tallies.get(simId);
    if (!tally || tally.seconds <= 0) return [];

    return [{
      playerId: player.id,
      name: player.name,
      position: player.primary_position ?? player.position,
      ovr: player.ovr,
      minutes: Math.round(tally.seconds),
      goals: tally.goals,
      ownGoals: tally.ownGoals,
      assists: tally.assists,
      shots: tally.shots,
      saves: tally.saves,
      goalsConceded: tally.teamConceded,
      tackles: tally.tackles,
      interceptions: tally.interceptions,
      passesCompleted: tally.passesCompleted,
      passesLost: tally.passesLost,
      fouls: tally.fouls,
      yellowCards: tally.yellowCards,
      redCards: tally.redCards,
      cleanSheet: tally.teamConceded === 0,
      rating: ratings.get(simId) ?? 6.5,
    }];
  });
}

function hashValue(value: string): number {
  let hash = 2166136261;
  for (const character of value) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0;
  }
  return hash;
}

function isForward(position: string): boolean {
  return ["ST", "CF", "LW", "RW", "LM", "RM"].includes(position.toUpperCase());
}

function isMidfielder(position: string): boolean {
  return ["CM", "CDM", "CAM", "LM", "RM"].includes(position.toUpperCase());
}

export function createScoreBasedPlayerMatchRecord(
  teamId: string,
  players: PlayerRow[],
  fixture: FixtureItem,
  seasonYear: number,
  formation = "4-3-3"
): PlayerMatchRecord | null {
  const score = /^(\d+)-(\d+)/.exec(fixture.score ?? "");
  if (!score || players.length === 0) return null;

  const homeScore = Number(score[1]);
  const awayScore = Number(score[2]);
  const goalsFor = fixture.isHome ? homeScore : awayScore;
  const goalsAgainst = fixture.isHome ? awayScore : homeScore;
  const lineup = buildLineup(players, formation).starters.map((entry) => entry.player);
  if (lineup.length === 0) return null;

  const goals = new Map<string, number>();
  const assists = new Map<string, number>();
  const attackers = lineup
    .filter((player) => isForward(player.primary_position ?? player.position))
    .sort(
      (first, second) =>
        second.ovr - first.ovr ||
        hashValue(`${fixture.id}:${first.id}`) -
          hashValue(`${fixture.id}:${second.id}`)
    );
  const playmakers = lineup
    .filter((player) => isMidfielder(player.primary_position ?? player.position))
    .sort(
      (first, second) =>
        second.ovr - first.ovr ||
        hashValue(`${fixture.id}:assist:${first.id}`) -
          hashValue(`${fixture.id}:assist:${second.id}`)
    );
  const scorers = attackers.length > 0 ? attackers : lineup;
  const helpers = [...playmakers, ...attackers].filter(
    (player, index, list) =>
      list.findIndex((candidate) => candidate.id === player.id) === index
  );
  for (let goal = 0; goal < goalsFor; goal += 1) {
    const scorer = scorers[goal % scorers.length];
    goals.set(scorer.id, (goals.get(scorer.id) ?? 0) + 1);
    if (helpers.length > 1 && hashValue(`${fixture.id}:assist:${goal}`) % 4 !== 0) {
      const candidates = helpers.filter((player) => player.id !== scorer.id);
      if (candidates.length > 0) {
        const assistant =
          candidates[hashValue(`${fixture.id}:helper:${goal}`) % candidates.length];
        assists.set(assistant.id, (assists.get(assistant.id) ?? 0) + 1);
      }
    }
  }

  const lines = lineup.map((player) => {
    const position = player.primary_position ?? player.position;
    const playerHash = hashValue(`${fixture.id}:player:${player.id}`);
    const isKeeper = position.toUpperCase() === "GK";
    const defending = !isForward(position);
    const scored = goals.get(player.id) ?? 0;
    const assisted = assists.get(player.id) ?? 0;
    const tackles = isKeeper ? 0 : (defending ? 1 : 0) + (playerHash % 5);
    const interceptions = isKeeper
      ? 0
      : (isMidfielder(position) || position.toUpperCase().includes("B")
          ? 1
          : 0) +
        ((playerHash >>> 4) % 4);
    const passesCompleted =
      (isKeeper ? 18 : isForward(position) ? 18 : isMidfielder(position) ? 42 : 30) +
      ((playerHash >>> 8) % 35);
    const passesLost = 2 + ((playerHash >>> 12) % 9);
    const rating = Math.max(
      4,
      Math.min(
        10,
        Math.round(
          (6.2 +
            (player.ovr - 70) * 0.025 +
            scored * 0.75 +
            assisted * 0.35 +
            (goalsAgainst === 0 ? (isKeeper || defending ? 0.3 : 0.05) : 0) -
            goalsAgainst * (isKeeper || defending ? 0.16 : 0.05) +
            ((playerHash >>> 16) % 9 - 4) * 0.1) *
            10
        ) / 10
      )
    );

    return {
      playerId: player.id,
      name: player.name,
      position,
      ovr: player.ovr,
      minutes: 90,
      goals: scored,
      ownGoals: 0,
      assists: assisted,
      shots: scored + ((playerHash >>> 20) % (isForward(position) ? 4 : 2)),
      saves: isKeeper ? goalsAgainst + 1 + ((playerHash >>> 23) % 5) : 0,
      goalsConceded: goalsAgainst,
      tackles,
      interceptions,
      passesCompleted,
      passesLost,
      fouls: playerHash % 13 === 0 ? 1 : 0,
      yellowCards: playerHash % 19 === 0 ? 1 : 0,
      redCards: playerHash % 173 === 0 ? 1 : 0,
      cleanSheet: goalsAgainst === 0,
      rating,
    };
  });

  return {
    fixtureId: fixture.id,
    date: fixture.date,
    seasonYear,
    teamId,
    competition: fixture.comp,
    competitionName: fixture.compName,
    opponent: fixture.opponent,
    isHome: fixture.isHome,
    homeScore,
    awayScore,
    players: lines,
    source: "score_estimate",
  };
}

export function upsertPlayerMatchRecord(
  records: PlayerMatchRecord[],
  record: PlayerMatchRecord
): PlayerMatchRecord[] {
  return [
    ...records.filter(
      (existing) =>
        existing.teamId !== record.teamId ||
        existing.seasonYear !== record.seasonYear ||
        existing.fixtureId !== record.fixtureId
    ),
    record,
  ].sort(
    (first, second) =>
      first.date.localeCompare(second.date) ||
      first.fixtureId.localeCompare(second.fixtureId)
  );
}

export function aggregatePlayerStats(
  records: PlayerMatchRecord[],
  roster?: PlayerRow[]
): AggregatedPlayerStats[] {
  const totals = new Map<string, AggregatedPlayerStats>();

  const createEmptyStats = (
    player: AggregatedPlayerStats["player"]
  ): AggregatedPlayerStats => ({
    player,
    appearances: 0,
    starts: 0,
    minutes: 0,
    goals: 0,
    ownGoals: 0,
    assists: 0,
    shots: 0,
    saves: 0,
    goalsConceded: 0,
    tackles: 0,
    interceptions: 0,
    passesCompleted: 0,
    passesLost: 0,
    fouls: 0,
    yellowCards: 0,
    redCards: 0,
    cleanSheets: 0,
    ratingTotal: 0,
    averageRating: 0,
  });

  for (const player of roster ?? []) {
    totals.set(
      player.id,
      createEmptyStats({
        id: player.id,
        name: player.name,
        position: player.primary_position ?? player.position,
        ovr: player.ovr,
      })
    );
  }

  for (const record of records) {
    for (const line of record.players) {
      if (roster && !totals.has(line.playerId)) continue;
      let total = totals.get(line.playerId);
      if (!total) {
        total = createEmptyStats({
          id: line.playerId,
          name: line.name,
          position: line.position,
          ovr: line.ovr,
        });
        totals.set(line.playerId, total);
      }

      total.appearances += 1;
      total.starts += 1;
      total.minutes += line.minutes;
      total.goals += line.goals;
      total.ownGoals += line.ownGoals;
      total.assists += line.assists;
      total.shots += line.shots;
      total.saves += line.saves;
      total.goalsConceded += line.goalsConceded;
      total.tackles += line.tackles;
      total.interceptions += line.interceptions;
      total.passesCompleted += line.passesCompleted;
      total.passesLost += line.passesLost;
      total.fouls += line.fouls;
      total.yellowCards += line.yellowCards;
      total.redCards += line.redCards;
      total.cleanSheets += Number(line.cleanSheet);
      total.ratingTotal += line.rating;
    }
  }

  return [...totals.values()]
    .map((total) => ({
      ...total,
      averageRating:
        Math.round((total.ratingTotal / total.appearances) * 10) / 10,
    }))
    .sort(
      (first, second) =>
        second.goals - first.goals ||
        second.assists - first.assists ||
        second.averageRating - first.averageRating ||
        first.player.name.localeCompare(second.player.name)
    );
}

export function getPlayerSeasonStats(
  records: PlayerMatchRecord[],
  player: PlayerRow,
  teamId: string,
  seasonYear: number
): AggregatedPlayerStats {
  const [stats] = aggregatePlayerStats(
    records.filter(
      (record) => record.teamId === teamId && record.seasonYear === seasonYear
    ),
    [player]
  );
  if (!stats) {
    throw new Error(`Could not aggregate season stats for player ${player.id}.`);
  }
  return stats;
}

export interface PlayerCareerSeasonStats {
  seasonNumber: number;
  seasonYear: number;
  stats: AggregatedPlayerStats;
}

export function getPlayerCareerSeasonStats(
  records: PlayerMatchRecord[],
  player: PlayerRow,
  teamId: string,
  firstSeasonYear: number,
  currentSeasonYear: number
): PlayerCareerSeasonStats[] {
  const seasonCount = Math.max(0, currentSeasonYear - firstSeasonYear + 1);
  return Array.from({ length: seasonCount }, (_, index) => {
    const seasonYear = firstSeasonYear + index;
    return {
      seasonNumber: index + 1,
      seasonYear,
      stats: getPlayerSeasonStats(records, player, teamId, seasonYear),
    };
  });
}

function isPlayerMatchRecord(value: unknown): value is PlayerMatchRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  if (
    typeof record.fixtureId !== "string" ||
    typeof record.date !== "string" ||
    !Number.isInteger(record.seasonYear) ||
    typeof record.teamId !== "string" ||
    !["league", "cup", "continental", "playoff"].includes(
      String(record.competition)
    ) ||
    typeof record.competitionName !== "string" ||
    typeof record.opponent !== "string" ||
    typeof record.isHome !== "boolean" ||
    !Number.isFinite(record.homeScore) ||
    !Number.isFinite(record.awayScore) ||
    (record.source !== undefined &&
      record.source !== "match_engine" &&
      record.source !== "score_estimate") ||
    !Array.isArray(record.players)
  ) {
    return false;
  }
  return record.players.every((value: unknown) => {
    if (typeof value !== "object" || value === null) return false;
    const line = value as Record<string, unknown>;
    return (
      typeof line.playerId === "string" &&
      typeof line.name === "string" &&
      typeof line.position === "string" &&
      Number.isFinite(line.ovr) &&
      Number.isFinite(line.minutes) &&
      Number.isFinite(line.goals) &&
      Number.isFinite(line.ownGoals) &&
      Number.isFinite(line.assists) &&
      Number.isFinite(line.shots) &&
      Number.isFinite(line.saves) &&
      Number.isFinite(line.goalsConceded) &&
      Number.isFinite(line.tackles) &&
      Number.isFinite(line.interceptions) &&
      Number.isFinite(line.passesCompleted) &&
      Number.isFinite(line.passesLost) &&
      Number.isFinite(line.fouls) &&
      Number.isFinite(line.yellowCards) &&
      Number.isFinite(line.redCards) &&
      typeof line.cleanSheet === "boolean" &&
      Number.isFinite(line.rating)
    );
  });
}

export function parsePlayerMatchRecords(raw: string | null): PlayerMatchRecord[] {
  if (raw === null) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed) || !parsed.every(isPlayerMatchRecord)) {
    throw new Error("Saved player match stats must be an array.");
  }
  return parsed;
}
