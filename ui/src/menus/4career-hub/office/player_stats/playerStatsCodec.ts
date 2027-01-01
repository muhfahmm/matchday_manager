import type { PlayerMatchLine, PlayerMatchRecord } from "./playerStatsLogic";

// localStorage is limited to a few million characters per origin, so player
// identity is stored once and each match line is stored as a numeric tuple.
const COMPACT_FORMAT_VERSION = 2;
const STARTED_UNKNOWN = -1;

const NUMERIC_LINE_FIELDS = [
  "minutes",
  "goals",
  "ownGoals",
  "assists",
  "shots",
  "saves",
  "goalsConceded",
  "tackles",
  "interceptions",
  "passesCompleted",
  "passesLost",
  "fouls",
  "yellowCards",
  "redCards",
  "rating",
] as const;

type PlayerIdentity = [string, string, string, number];

interface CompactPayload {
  version: number;
  players: PlayerIdentity[];
  records: unknown[][];
}

export function serializePlayerMatchRecords(
  records: PlayerMatchRecord[]
): string {
  const players: PlayerIdentity[] = [];
  const playerIndexes = new Map<string, number>();

  const indexOfPlayer = (line: PlayerMatchLine): number => {
    const identity: PlayerIdentity = [
      line.playerId,
      line.name,
      line.position,
      line.ovr,
    ];
    const key = JSON.stringify(identity);
    let index = playerIndexes.get(key);
    if (index === undefined) {
      index = players.push(identity) - 1;
      playerIndexes.set(key, index);
    }
    return index;
  };

  const compactRecords = records.map((record) => [
    record.fixtureId,
    record.date,
    record.seasonYear,
    record.teamId,
    record.competition,
    record.competitionName,
    record.opponent,
    record.isHome,
    record.homeScore,
    record.awayScore,
    record.source ?? null,
    record.players.map((line) => [
      indexOfPlayer(line),
      line.started === undefined ? STARTED_UNKNOWN : Number(line.started),
      Number(line.cleanSheet),
      ...NUMERIC_LINE_FIELDS.map((field) => line[field]),
    ]),
  ]);

  const payload: CompactPayload = {
    version: COMPACT_FORMAT_VERSION,
    players,
    records: compactRecords,
  };
  return JSON.stringify(payload);
}

function isCompactPayload(value: unknown): value is CompactPayload {
  if (typeof value !== "object" || value === null) return false;
  const payload = value as Partial<CompactPayload>;
  return (
    payload.version === COMPACT_FORMAT_VERSION &&
    Array.isArray(payload.players) &&
    Array.isArray(payload.records)
  );
}

function decodeLine(
  tuple: unknown,
  players: PlayerIdentity[]
): Record<string, unknown> {
  if (!Array.isArray(tuple)) {
    throw new Error("Saved player match line is invalid.");
  }
  const [playerIndex, started, cleanSheet, ...numbers] = tuple;
  const identity = players[playerIndex as number];
  if (!identity || numbers.length !== NUMERIC_LINE_FIELDS.length) {
    throw new Error("Saved player match line is invalid.");
  }
  const [playerId, name, position, ovr] = identity;
  const line: Record<string, unknown> = {
    playerId,
    name,
    position,
    ovr,
    cleanSheet: cleanSheet === 1,
  };
  if (started !== STARTED_UNKNOWN) line.started = started === 1;
  NUMERIC_LINE_FIELDS.forEach((field, index) => {
    line[field] = numbers[index];
  });
  return line;
}

/**
 * Expands the compact format. Legacy array data is returned unchanged so that
 * existing saves stay readable. The caller validates the resulting records.
 */
export function decodePlayerMatchRecords(value: unknown): unknown {
  if (!isCompactPayload(value)) return value;
  return value.records.map((tuple) => {
    const [
      fixtureId,
      date,
      seasonYear,
      teamId,
      competition,
      competitionName,
      opponent,
      isHome,
      homeScore,
      awayScore,
      source,
      lines,
    ] = tuple;
    if (!Array.isArray(lines)) {
      throw new Error("Saved player match record is invalid.");
    }
    return {
      fixtureId,
      date,
      seasonYear,
      teamId,
      competition,
      competitionName,
      opponent,
      isHome,
      homeScore,
      awayScore,
      ...(source === null ? {} : { source }),
      players: lines.map((line) => decodeLine(line, value.players)),
    };
  });
}

export function findFixtureIdsWithoutStats(
  fixtures: ReadonlyArray<{ id: string; status: string }>,
  records: PlayerMatchRecord[],
  teamId: string,
  seasonYear: number
): string[] {
  const recordedIds = new Set(
    records
      .filter(
        (record) =>
          record.teamId === teamId &&
          record.seasonYear === seasonYear &&
          record.players.length > 0
      )
      .map((record) => record.fixtureId)
  );
  return fixtures
    .filter(
      (fixture) => fixture.status === "played" && !recordedIds.has(fixture.id)
    )
    .map((fixture) => fixture.id);
}
