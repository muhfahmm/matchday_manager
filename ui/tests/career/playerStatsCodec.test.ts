import assert from "node:assert/strict";
import test from "node:test";
import {
  decodePlayerMatchRecords,
  findFixtureIdsWithoutStats,
  serializePlayerMatchRecords,
} from "../../src/menus/4career-hub/office/player_stats/playerStatsCodec.ts";
import type { PlayerMatchRecord } from "../../src/menus/4career-hub/office/player_stats/playerStatsLogic.ts";

const buildRecord = (
  index: number,
  seasonYear: number
): PlayerMatchRecord => ({
  fixtureId: `fix-lg-${index}`,
  date: `${seasonYear + 1}-05-20`,
  seasonYear,
  teamId: "eng-epl-che",
  competition: "league",
  competitionName: "Premier League",
  opponent: "Arsenal",
  isHome: true,
  homeScore: 2,
  awayScore: 1,
  source: "score_estimate",
  players: Array.from({ length: 11 }, (_, slot) => ({
    playerId: `eng-epl-che-${slot}`,
    name: `Example Player ${slot}`,
    position: "CM",
    ovr: 80,
    minutes: 90,
    started: true,
    goals: 0,
    ownGoals: 0,
    assists: 1,
    shots: 2,
    saves: 0,
    goalsConceded: 1,
    tackles: 2,
    interceptions: 1,
    passesCompleted: 45,
    passesLost: 6,
    fouls: 0,
    yellowCards: 0,
    redCards: 0,
    cleanSheet: false,
    rating: 6.8,
  })),
});

const roundTrip = (records: PlayerMatchRecord[]) =>
  decodePlayerMatchRecords(JSON.parse(serializePlayerMatchRecords(records)));

test("round-trips records without losing data", () => {
  const records = [buildRecord(1, 2026), buildRecord(1, 2027)];
  assert.deepEqual(roundTrip(records), records);
});

test("keeps legacy arrays readable", () => {
  const legacy = [buildRecord(1, 2026)];
  assert.equal(decodePlayerMatchRecords(legacy), legacy);
});

test("two full seasons fit well below the storage quota", () => {
  const records = Array.from({ length: 2200 }, (_, index) =>
    buildRecord(index, index < 1100 ? 2026 : 2027)
  );
  const legacyLength = JSON.stringify(records).length;
  const compactLength = serializePlayerMatchRecords(records).length;
  console.log({ legacyLength, compactLength });
  assert.ok(legacyLength > 5_000_000);
  assert.ok(compactLength < 2_000_000);
});

test("reports Season 2027 fixtures that have no player record", () => {
  const fixtures = [
    { id: "fix-lg-1", status: "played" },
    { id: "fix-lg-2", status: "played" },
    { id: "fix-lg-3", status: "upcoming" },
  ];
  const records = [buildRecord(1, 2027), buildRecord(2, 2026)];
  assert.deepEqual(
    findFixtureIdsWithoutStats(fixtures, records, "eng-epl-che", 2027),
    ["fix-lg-2"]
  );
});

test("rejects a corrupted compact line", () => {
  const payload = JSON.parse(
    serializePlayerMatchRecords([buildRecord(1, 2027)])
  );
  payload.records[0][11][0] = [999];
  assert.throws(() => decodePlayerMatchRecords(payload));
});
