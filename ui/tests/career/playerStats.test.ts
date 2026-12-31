import assert from "node:assert/strict";
import test from "node:test";
import {
  aggregatePlayerStats,
  buildPlayerMatchLines,
  createScoreBasedPlayerMatchRecord,
  getPlayerCareerSeasonStats,
  getPlayerSeasonStats,
  parsePlayerMatchRecords,
  upsertPlayerMatchRecord,
  type PlayerMatchRecord,
} from "../../src/menus/4career-hub/office/player_stats/playerStatsLogic.ts";
import type { FixtureItem } from "../../src/menus/4career-hub/office/fixtures/fixturesData.ts";

const sampleRecord = (fixtureId: string, goals: number): PlayerMatchRecord => ({
  fixtureId,
  date: "2026-08-01",
  seasonYear: 2026,
  teamId: "eng-epl-ars",
  competition: "league",
  competitionName: "Premier League",
  opponent: "Chelsea",
  isHome: true,
  homeScore: 2,
  awayScore: 0,
  players: [{
    playerId: "ars-01",
    name: "Player One",
    position: "ST",
    ovr: 80,
    minutes: 90,
    goals,
    ownGoals: 0,
    assists: 1,
    shots: 3,
    saves: 0,
    goalsConceded: 0,
    tackles: 1,
    interceptions: 0,
    passesCompleted: 12,
    passesLost: 2,
    fouls: 1,
    yellowCards: 0,
    redCards: 0,
    cleanSheet: true,
    rating: 8,
  }],
});

test("builds player match lines from the live match engine IDs and tallies", () => {
  const player = {
    id: "ars-01",
    name: "Player One",
    position: "ST",
    primary_position: "ST",
    nationality: "England",
    nationality_iso: "ENG",
    age: 25,
    ovr: 80,
    pot: 85,
    wage: 1_000,
  };
  const tally = {
    goals: 1,
    ownGoals: 0,
    assists: 0,
    teamGoals: 1,
    teamConceded: 0,
    saves: 0,
    tackles: 2,
    interceptions: 1,
    shots: 3,
    passesCompleted: 10,
    passesLost: 1,
    fouls: 0,
    yellowCards: 1,
    redCards: 0,
    blunders: 0,
    distance: 0,
    seconds: 90,
    isKeeper: false,
    isDefender: false,
    role: "FW" as const,
    microScore: 0,
  };

  const lines = buildPlayerMatchLines(
    [player],
    1,
    new Map([["1-ars-01", tally]]),
    new Map([["1-ars-01", 8.2]])
  );

  assert.equal(lines.length, 1);
  assert.equal(lines[0].minutes, 90);
  assert.equal(lines[0].goals, 1);
  assert.equal(lines[0].yellowCards, 1);
  assert.equal(lines[0].rating, 8.2);
});

test("aggregates season totals and replaces duplicate fixture records", () => {
  const records = upsertPlayerMatchRecord(
    [sampleRecord("fixture-1", 1)],
    sampleRecord("fixture-1", 2)
  );
  const totals = aggregatePlayerStats([
    ...records,
    sampleRecord("fixture-2", 0),
  ]);

  assert.equal(records.length, 1);
  assert.equal(totals[0].appearances, 2);
  assert.equal(totals[0].goals, 2);
  assert.equal(totals[0].minutes, 180);
  assert.equal(totals[0].averageRating, 8);
  assert.equal(totals[0].cleanSheets, 2);
});

test("player profile season stats match only the selected club and season", () => {
  const player = {
    id: "ars-01",
    name: "Player One",
    position: "ST",
    primary_position: "ST",
    nationality: "England",
    nationality_iso: "ENG",
    age: 25,
    ovr: 80,
    pot: 85,
    wage: 1_000,
  };
  const stats = getPlayerSeasonStats(
    [
      sampleRecord("current-season", 2),
      {
        ...sampleRecord("other-club", 10),
        teamId: "other-club",
      },
      {
        ...sampleRecord("previous-season", 10),
        seasonYear: 2025,
      },
    ],
    player,
    "eng-epl-ars",
    2026
  );

  assert.equal(stats.appearances, 1);
  assert.equal(stats.goals, 2);
  assert.equal(stats.minutes, 90);
});

test("player profile table includes every career season even when one has no stats", () => {
  const player = {
    id: "ars-01",
    name: "Player One",
    position: "ST",
    primary_position: "ST",
    nationality: "England",
    nationality_iso: "ENG",
    age: 25,
    ovr: 80,
    pot: 85,
    wage: 1_000,
  };
  const seasons = getPlayerCareerSeasonStats(
    [
      sampleRecord("season-one", 2),
      {
        ...sampleRecord("season-three", 3),
        seasonYear: 2028,
      },
    ],
    player,
    "eng-epl-ars",
    2026,
    2028
  );

  assert.deepEqual(
    seasons.map((season) => season.seasonNumber),
    [1, 2, 3]
  );
  assert.deepEqual(
    seasons.map((season) => season.stats.appearances),
    [1, 0, 1]
  );
});

test("includes the database roster when no player match stats have been recorded", () => {
  const roster = [{
    id: "ars-01",
    name: "Database Player",
    position: "GK",
    primary_position: "GK",
    nationality: "England",
    nationality_iso: "ENG",
    age: 27,
    ovr: 82,
    pot: 84,
    wage: 40_000,
  }];
  const totals = aggregatePlayerStats([], roster);

  assert.equal(totals.length, 1);
  assert.equal(totals[0].player.name, "Database Player");
  assert.equal(totals[0].player.position, "GK");
  assert.equal(totals[0].player.ovr, 82);
  assert.equal(totals[0].appearances, 0);
  assert.equal(totals[0].goals, 0);
});

test("does not display saved match players that are absent from the database roster", () => {
  const totals = aggregatePlayerStats([sampleRecord("fixture-1", 1)], []);

  assert.deepEqual(totals, []);
});

test("creates deterministic player estimates for completed skipped fixtures", () => {
  const positions = [
    "GK", "LB", "CB", "CB", "RB", "CM", "CDM", "CM", "LW", "ST", "RW",
  ];
  const roster = positions.map((position, index) => ({
    id: `ars-${String(index + 1).padStart(2, "0")}`,
    name: `Player ${index + 1}`,
    position,
    primary_position: position,
    nationality: "England",
    nationality_iso: "ENG",
    age: 25,
    ovr: 75 + index,
    pot: 80 + index,
    wage: 1_000,
  }));
  const fixture: FixtureItem = {
    id: "league-fixture-1",
    date: "2026-08-01",
    time: "15:00",
    comp: "league",
    compName: "Premier League",
    round: "Week 1",
    homeTeam: "Chelsea",
    awayTeam: "Arsenal",
    isHome: false,
    opponent: "Chelsea",
    opponentPos: 1,
    venue: "Stadium",
    status: "played",
    score: "2-1",
    restDays: 7,
    daysFromNow: 0,
    badges: [],
    weather: "clear",
  };

  const first = createScoreBasedPlayerMatchRecord(
    "eng-epl-ars",
    roster,
    fixture,
    2026
  );
  const second = createScoreBasedPlayerMatchRecord(
    "eng-epl-ars",
    roster,
    fixture,
    2026
  );

  assert.deepEqual(first, second);
  assert.equal(first?.source, "score_estimate");
  assert.equal(first?.players.length, 11);
  assert.equal(first?.players.reduce((sum, line) => sum + line.goals, 0), 1);
  assert.equal(first?.players.reduce((sum, line) => sum + line.goalsConceded, 0), 22);
  assert.equal(first?.players.every((line) => line.minutes === 90), true);
  assert.equal(first?.players.every((line) => line.passesCompleted > 0), true);
});

test("rejects malformed saved player statistics", () => {
  assert.throws(() => parsePlayerMatchRecords("not-json"));
  assert.throws(() => parsePlayerMatchRecords(JSON.stringify([{ fixtureId: 2 }])));
});
