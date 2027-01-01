import type { PlayerRow } from "../../home/HomeTab";
import type { FixtureComp, FixtureItem } from "../fixtures/fixturesData";
import type { PlayerTally } from "../../../match_menu/logic/ratingMemory";
import { buildLineup } from "../../../match_menu/matchLineup.ts";
import { decodePlayerMatchRecords } from "./playerStatsCodec.ts";

export const PLAYER_STATS_UPDATED_EVENT = "matchday-player-stats-updated";

export interface PlayerMatchLine {
  playerId: string;
  name: string;
  position: string;
  ovr: number;
  minutes: number;
  started?: boolean;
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
      started: true,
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

function isMidfielder(position: string): boolean {
  return ["CM", "CDM", "CAM", "LM", "RM", "DM", "LCM", "RCM", "MF"].includes(
    position.toUpperCase()
  );
}

interface EstimatedStarter {
  player: Pick<PlayerRow, "id" | "name" | "position" | "ovr">;
  position: string;
}

function performanceWeight(ovr: number): number {
  return Math.max(40, Math.min(150, Math.round((ovr / 70) * 100)));
}

function positionGroup(position: string): "goalkeeper" | "defender" | "midfielder" | "forward" {
  const normalized = position.toUpperCase();
  if (normalized === "GK") return "goalkeeper";
  if (["ST", "CF", "LW", "RW", "FW"].includes(normalized)) return "forward";
  if (isMidfielder(normalized)) return "midfielder";
  return "defender";
}

function pickWeightedPlayer(
  players: EstimatedStarter[],
  weights: Readonly<Record<ReturnType<typeof positionGroup>, number>>,
  seed: string,
  excludedPlayerId?: string
): EstimatedStarter | undefined {
  const candidates = players.filter(
    ({ player }) => player.id !== excludedPlayerId
  );
  const weightOf = ({ player, position }: EstimatedStarter) =>
    weights[positionGroup(position)] * performanceWeight(player.ovr);
  const totalWeight = candidates.reduce(
    (total, candidate) => total + weightOf(candidate),
    0
  );
  if (totalWeight <= 0) return undefined;

  let target = hashValue(seed) % totalWeight;
  for (const candidate of candidates) {
    target -= weightOf(candidate);
    if (target < 0) return candidate;
  }
  return candidates[candidates.length - 1];
}

function buildEstimatedMatchLines(
  lineup: EstimatedStarter[],
  fixtureId: string,
  isHome: boolean,
  homeScore: number,
  awayScore: number
): PlayerMatchLine[] {
  if (lineup.length === 0) return [];
  const goalsFor = isHome ? homeScore : awayScore;
  const goalsAgainst = isHome ? awayScore : homeScore;
  const goals = new Map<string, number>();
  const assists = new Map<string, number>();
  for (let goal = 0; goal < goalsFor; goal += 1) {
    const scorer = pickWeightedPlayer(
      lineup,
      { goalkeeper: 1, defender: 2, midfielder: 7, forward: 15 },
      `${fixtureId}:scorer:${goal}`
    );
    if (!scorer) continue;
    goals.set(scorer.player.id, (goals.get(scorer.player.id) ?? 0) + 1);
    if (hashValue(`${fixtureId}:assist-chance:${goal}`) % 100 < 72) {
      const assistant = pickWeightedPlayer(
        lineup,
        { goalkeeper: 0, defender: 2, midfielder: 10, forward: 6 },
        `${fixtureId}:assistant:${goal}`,
        scorer.player.id
      );
      if (assistant) {
        assists.set(
          assistant.player.id,
          (assists.get(assistant.player.id) ?? 0) + 1
        );
      }
    }
  }

  return lineup.map(({ player, position }) => {
    const playerHash = hashValue(`${fixtureId}:player:${player.id}`);
    const role = positionGroup(position);
    const isKeeper = role === "goalkeeper";
    const defending = role === "defender";
    const scored = goals.get(player.id) ?? 0;
    const assisted = assists.get(player.id) ?? 0;
    const tackles =
      role === "goalkeeper"
        ? 0
        : role === "defender"
          ? 2 + (playerHash % 4)
          : role === "midfielder"
            ? 1 + (playerHash % 3)
            : playerHash % 2;
    const interceptions =
      role === "goalkeeper"
        ? 0
        : role === "defender"
          ? 1 + ((playerHash >>> 4) % 4)
          : role === "midfielder"
            ? 1 + ((playerHash >>> 4) % 3)
            : (playerHash >>> 4) % 2;
    const passesCompleted =
      (role === "goalkeeper"
        ? 20
        : role === "defender"
          ? 30
          : role === "midfielder"
            ? 35
            : 15) +
      ((playerHash >>> 8) %
        (role === "midfielder" ? 35 : role === "defender" ? 25 : 20));
    const passesLost = 2 + ((playerHash >>> 12) % 9);
    const saves = isKeeper
      ? goalsAgainst + 1 + ((playerHash >>> 23) % 5)
      : 0;
    const rating = Math.max(
      4,
      Math.min(
        10,
        Math.round(
          (6.3 +
            (player.ovr - 70) * 0.025 +
            scored * 0.75 +
            assisted * 0.35 +
            saves * 0.06 +
            (goalsAgainst === 0
              ? role === "goalkeeper" || defending
                ? 0.35
                : 0.08
              : 0) -
            goalsAgainst *
              (role === "goalkeeper" || defending
                ? 0.14
                : role === "midfielder"
                  ? 0.08
                  : 0.04) +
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
      started: true,
      goals: scored,
      ownGoals: 0,
      assists: assisted,
      shots:
        scored +
        (role === "goalkeeper"
          ? 0
          : role === "forward"
            ? (playerHash >>> 20) % 4
            : role === "midfielder"
              ? (playerHash >>> 20) % 3
              : (playerHash >>> 20) % 2),
      saves,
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
}

function buildEstimatedStartingLineup(
  players: PlayerRow[],
  formation: string,
  fixtureId: string
): EstimatedStarter[] {
  const originalPlayers = new Map(players.map((player) => [player.id, player]));
  const rotatedPlayers = players.map((player) => ({
    ...player,
    ovr: player.ovr + (hashValue(`${fixtureId}:rotation:${player.id}`) % 6),
  }));
  return buildLineup(rotatedPlayers, formation).starters.flatMap((entry) => {
    const player = originalPlayers.get(entry.player.id);
    return player ? [{ player, position: entry.slot.slot }] : [];
  });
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
  const lineup = buildEstimatedStartingLineup(players, formation, fixture.id);
  if (lineup.length === 0) return null;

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
    players: buildEstimatedMatchLines(
      lineup,
      fixture.id,
      fixture.isHome,
      homeScore,
      awayScore
    ),
    source: "score_estimate",
  };
}

export function rebalanceScoreEstimateRecord(
  record: PlayerMatchRecord
): PlayerMatchRecord {
  if (record.source !== "score_estimate" || record.players.length === 0) {
    return record;
  }
  return {
    ...record,
    players: buildEstimatedMatchLines(
      record.players.map((line) => ({
        player: {
          id: line.playerId,
          name: line.name,
          position: line.position,
          ovr: line.ovr,
        },
        position: line.position,
      })),
      record.fixtureId,
      record.isHome,
      record.homeScore,
      record.awayScore
    ),
  };
}

export function createScoreBasedRecordedLeagueMatch(
  teamId: string,
  players: PlayerRow[],
  fixtureId: string,
  date: string,
  seasonYear: number,
  competitionName: string,
  homeClub: string,
  awayClub: string,
  isHome: boolean,
  score: string,
  formation = "4-3-3"
): PlayerMatchRecord | null {
  const fixture: FixtureItem = {
    id: fixtureId,
    date,
    time: "15:00",
    comp: "league",
    compName: competitionName,
    round: "",
    homeTeam: homeClub,
    awayTeam: awayClub,
    isHome,
    opponent: isHome ? awayClub : homeClub,
    opponentPos: 0,
    venue: "",
    status: "played",
    score,
    restDays: 7,
    daysFromNow: 0,
    badges: [],
    weather: "clear",
  };
  return createScoreBasedPlayerMatchRecord(
    teamId,
    players,
    fixture,
    seasonYear,
    formation
  );
}

export function upsertPlayerMatchRecord(
  records: PlayerMatchRecord[],
  record: PlayerMatchRecord
): PlayerMatchRecord[] {
  const normalizedRecord = normalizePlayerMatchRecord(record);
  return [
    ...records.filter(
      (existing) =>
        existing.teamId !== normalizedRecord.teamId ||
        getPlayerMatchSeasonYear(existing) !== normalizedRecord.seasonYear ||
        existing.fixtureId !== normalizedRecord.fixtureId
    ),
    normalizedRecord,
  ].sort(
    (first, second) =>
      first.date.localeCompare(second.date) ||
      first.fixtureId.localeCompare(second.fixtureId)
  );
}

export function mergePlayerMatchRecords(
  latestRecords: PlayerMatchRecord[],
  candidates: PlayerMatchRecord[]
): PlayerMatchRecord[] {
  return candidates.reduce((merged, candidate) => {
    const normalizedCandidate = normalizePlayerMatchRecord(candidate);
    const latest = merged.find(
      (record) =>
        record.teamId === normalizedCandidate.teamId &&
        getPlayerMatchSeasonYear(record) === normalizedCandidate.seasonYear &&
        record.fixtureId === normalizedCandidate.fixtureId
    );
    if (latest?.source === "match_engine") return merged;
    return upsertPlayerMatchRecord(merged, normalizedCandidate);
  }, latestRecords);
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
      if (line.minutes <= 0) continue;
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
      if (line.started !== false) total.starts += 1;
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
        total.appearances > 0
          ? Math.round((total.ratingTotal / total.appearances) * 10) / 10
          : 0,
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
  teamId: string | undefined,
  seasonYear: number
): AggregatedPlayerStats {
  const [stats] = aggregatePlayerStats(
    records.filter(
      (record) =>
        (teamId === undefined || record.teamId === teamId) &&
        getRecordSeasonYear(record) === seasonYear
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

function getRecordSeasonYear(record: PlayerMatchRecord): number {
  const [year, month] = (record.date ?? "").split("-").map(Number);
  if (!Number.isInteger(year) || !Number.isInteger(month)) {
    return record.seasonYear;
  }
  return month >= 7 ? year : year - 1;
}

export function getPlayerMatchSeasonYear(record: PlayerMatchRecord): number {
  return getRecordSeasonYear(record);
}

export function normalizePlayerMatchRecord(
  record: PlayerMatchRecord
): PlayerMatchRecord {
  const seasonYear = getPlayerMatchSeasonYear(record);
  return record.seasonYear === seasonYear
    ? record
    : { ...record, seasonYear };
}

export function getPlayerCareerSeasonStats(
  records: PlayerMatchRecord[],
  player: PlayerRow,
  teamId: string | undefined,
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
      (line.started === undefined || typeof line.started === "boolean") &&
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
  const parsed: unknown = decodePlayerMatchRecords(JSON.parse(raw));
  if (!Array.isArray(parsed) || !parsed.every(isPlayerMatchRecord)) {
    throw new Error("Saved player match stats must be an array.");
  }
  return parsed.map(normalizePlayerMatchRecord);
}
