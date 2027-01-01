import assert from "node:assert/strict";
import test from "node:test";
import {
  aggregatePlayerStats,
  buildPlayerMatchLines,
  createScoreBasedRecordedLeagueMatch,
  createScoreBasedPlayerMatchRecord,
  getPlayerCareerSeasonStats,
  getPlayerSeasonStats,
  mergePlayerMatchRecords,
  parsePlayerMatchRecords,
  rebalanceScoreEstimateRecord,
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
  assert.equal(lines[0].started, true);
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

test("merges backfilled records without replacing actual match-engine stats", () => {
  const actual = {
    ...sampleRecord("same-fixture", 1),
    source: "match_engine" as const,
  };
  const staleEstimate = {
    ...sampleRecord("same-fixture", 0),
    source: "score_estimate" as const,
  };
  const missingEstimate = {
    ...sampleRecord("missing-fixture", 2),
    source: "score_estimate" as const,
  };

  const merged = mergePlayerMatchRecords([actual], [
    staleEstimate,
    missingEstimate,
  ]);

  assert.equal(merged.length, 2);
  assert.equal(
    merged.find((record) => record.fixtureId === "same-fixture")?.players[0]
      .goals,
    1
  );
  assert.equal(
    merged.find((record) => record.fixtureId === "missing-fixture")?.players[0]
      .goals,
    2
  );
});

test("counts appearances from playing minutes and keeps substitute starts separate", () => {
  const record = sampleRecord("minutes-test", 0);
  record.players = [
    { ...record.players[0], playerId: "starter", started: true, minutes: 90 },
    { ...record.players[0], playerId: "sub", started: false, minutes: 25 },
    { ...record.players[0], playerId: "unused", started: false, minutes: 0 },
  ];
  const totals = aggregatePlayerStats([record]);
  const statsByPlayer = new Map(
    totals.map((stat) => [stat.player.id, stat])
  );

  assert.equal(statsByPlayer.get("starter")?.appearances, 1);
  assert.equal(statsByPlayer.get("starter")?.starts, 1);
  assert.equal(statsByPlayer.get("sub")?.appearances, 1);
  assert.equal(statsByPlayer.get("sub")?.starts, 0);
  assert.equal(statsByPlayer.has("unused"), false);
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
        date: "2025-08-01",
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
        date: "2028-08-01",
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

test("transfer profile reuses saved player records regardless of current club", () => {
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
  const stats = getPlayerCareerSeasonStats(
    [
      {
        ...sampleRecord("former-club-fixture", 2),
        teamId: "former-club",
      },
    ],
    player,
    undefined,
    2026,
    2026
  );

  assert.equal(stats[0].stats.appearances, 1);
  assert.equal(stats[0].stats.goals, 2);
});

test("player profile combines seasons across former and current clubs", () => {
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
  const stats = getPlayerCareerSeasonStats(
    [
      {
        ...sampleRecord("former-club-season-one", 2),
        teamId: "former-club",
        seasonYear: 2026,
      },
      {
        ...sampleRecord("current-club-season-two", 3),
        date: "2027-08-01",
        teamId: "current-club",
        seasonYear: 2027,
        players: [
          {
            ...sampleRecord("current-club-season-two", 3).players[0],
            goals: 3,
          },
        ],
      },
    ],
    player,
    undefined,
    2026,
    2027
  );

  assert.deepEqual(
    stats.map((season) => season.stats.goals),
    [2, 3]
  );
  assert.deepEqual(
    stats.map((season) => season.stats.appearances),
    [1, 1]
  );
});

test("normalizes legacy season fields from fixture dates", () => {
  const record = {
    ...sampleRecord("legacy-season", 2),
    date: "2027-08-15",
    seasonYear: 2026,
  };
  const parsed = parsePlayerMatchRecords(JSON.stringify([record]));

  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].seasonYear, 2027);
});

test("keeps the same fixture id separate across consecutive seasons", () => {
  const seasonOne = {
    ...sampleRecord("repeat-fixture", 1),
    date: "2026-08-15",
    seasonYear: 2026,
  };
  const seasonTwo = {
    ...sampleRecord("repeat-fixture", 3),
    date: "2027-08-15",
    seasonYear: 2027,
  };

  const records = upsertPlayerMatchRecord(
    upsertPlayerMatchRecord([], seasonOne),
    seasonTwo
  );

  assert.equal(records.length, 2);
  assert.equal(
    records.find((record) => record.seasonYear === 2026)?.players[0].goals,
    1
  );
  assert.equal(
    records.find((record) => record.seasonYear === 2027)?.players[0].goals,
    3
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

test("creates league player estimates for clubs outside the user's career team", () => {
  const roster = [
    "GK", "LB", "CB", "CB", "RB", "CM", "CDM", "CM", "LW", "ST", "RW",
  ].map((position, index) => ({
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

  const record = createScoreBasedRecordedLeagueMatch(
    "eng-epl-ars",
    roster,
    "other-ars-2026",
    "2026-08-15",
    2026,
    "Premier League",
    "Arsenal",
    "Chelsea",
    true,
    "3-1"
  );

  assert.ok(record);
  assert.equal(record.teamId, "eng-epl-ars");
  assert.equal(record.players.length, 11);
  assert.equal(
    record.players.reduce((sum, line) => sum + line.minutes, 0),
    990
  );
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
  assert.equal(first?.players.every((line) => line.started), true);
  assert.equal(first?.players.every((line) => line.passesCompleted > 0), true);
});

test("estimates match contributions according to the player's starting position", () => {
  const positions = [
    "GK", "LB", "CB", "CB", "RB", "CM", "CDM", "CM", "LW", "ST", "RW",
  ];
  const roster = positions.map((position, index) => ({
    id: `club-${String(index + 1).padStart(2, "0")}`,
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
  const goalsByRole = { goalkeeper: 0, defender: 0, midfielder: 0, forward: 0 };
  const assistsByRole = { goalkeeper: 0, defender: 0, midfielder: 0, forward: 0 };
  const tacklesByRole = { goalkeeper: 0, defender: 0, midfielder: 0, forward: 0 };
  const passesByRole = { goalkeeper: 0, defender: 0, midfielder: 0, forward: 0 };
  let goalkeeperSaves = 0;
  const classify = (position: string) => {
    if (position === "GK") return "goalkeeper";
    if (["ST", "CF", "LW", "RW", "FW"].includes(position)) return "forward";
    if (["CM", "CDM", "CAM", "LM", "RM", "DM", "LCM", "RCM", "MF"].includes(position)) {
      return "midfielder";
    }
    return "defender";
  };

  for (let index = 0; index < 40; index += 1) {
    const fixture: FixtureItem = {
      id: `position-fixture-${index}`,
      date: "2026-08-01",
      time: "15:00",
      comp: "league",
      compName: "League",
      round: "Week",
      homeTeam: "Club",
      awayTeam: "Opponent",
      isHome: true,
      opponent: "Opponent",
      opponentPos: 1,
      venue: "Stadium",
      status: "played",
      score: "4-1",
      restDays: 7,
      daysFromNow: 0,
      badges: [],
      weather: "clear",
    };
    const record = createScoreBasedPlayerMatchRecord(
      "club",
      roster,
      fixture,
      2026
    );
    assert.ok(record);
    for (const line of record.players) {
      const role = classify(line.position);
      goalsByRole[role] += line.goals;
      assistsByRole[role] += line.assists;
      tacklesByRole[role] += line.tackles;
      passesByRole[role] += line.passesCompleted;
      if (role === "goalkeeper") goalkeeperSaves += line.saves;
    }
  }

  assert.ok(goalsByRole.forward > goalsByRole.defender);
  assert.ok(goalsByRole.midfielder > goalsByRole.goalkeeper);
  assert.ok(assistsByRole.midfielder > assistsByRole.goalkeeper);
  assert.ok(tacklesByRole.defender > tacklesByRole.forward);
  assert.ok(passesByRole.midfielder > passesByRole.forward);
  assert.ok(goalkeeperSaves > 0);
});

test("higher OVR increases estimated goals and assists among players in the same role", () => {
  const positions = [
    "GK", "LB", "CB", "CB", "RB", "LM", "CM", "CM", "RM", "ST", "ST",
  ];
  const roster = positions.map((position, index) => {
    const id =
      position === "ST" && index === 9
        ? "high-ovr-striker"
        : position === "ST"
          ? "low-ovr-striker"
          : `player-${index}`;
    return {
      id,
      name: id,
      position,
      primary_position: position,
      nationality: "England",
      nationality_iso: "ENG",
      age: 25,
      ovr: id === "high-ovr-striker" ? 95 : id === "low-ovr-striker" ? 55 : 75,
      pot: 80,
      wage: 1_000,
    };
  });
  const records: PlayerMatchRecord[] = [];

  for (let index = 0; index < 200; index += 1) {
    const record = createScoreBasedPlayerMatchRecord(
      "club",
      roster,
      {
        id: `ovr-fixture-${index}`,
        date: "2026-08-01",
        time: "15:00",
        comp: "league",
        compName: "League",
        round: "Week",
        homeTeam: "Club",
        awayTeam: "Opponent",
        isHome: true,
        opponent: "Opponent",
        opponentPos: 1,
        venue: "Stadium",
        status: "played",
        score: "4-0",
        restDays: 7,
        daysFromNow: 0,
        badges: [],
        weather: "clear",
      },
      2026,
      "4-4-2"
    );
    assert.ok(record);
    records.push(record);
  }

  const statsByPlayer = new Map(
    aggregatePlayerStats(records).map((stats) => [stats.player.id, stats])
  );
  const highOvrStats = statsByPlayer.get("high-ovr-striker");
  const lowOvrStats = statsByPlayer.get("low-ovr-striker");
  assert.ok(highOvrStats);
  assert.ok(lowOvrStats);
  assert.ok(highOvrStats.goals > lowOvrStats.goals);
  assert.ok(highOvrStats.assists > lowOvrStats.assists);
});

test("rotates comparable squad players into estimated starting lineups", () => {
  const positions = [
    "GK", "GK", "LB", "LB", "CB", "CB", "CB", "RB", "RB",
    "CM", "CM", "CM", "CDM", "CDM", "LW", "LW", "ST", "ST",
    "RW", "RW", "CAM", "CAM",
  ];
  const roster = positions.map((position, index) => ({
    id: `rotation-${String(index + 1).padStart(2, "0")}`,
    name: `Player ${index + 1}`,
    position,
    primary_position: position,
    nationality: "England",
    nationality_iso: "ENG",
    age: 25,
    ovr: 78 + (index % 4),
    pot: 82,
    wage: 1_000,
  }));
  const startersAcrossMatches = new Set<string>();

  for (let index = 0; index < 20; index += 1) {
    const record = createScoreBasedPlayerMatchRecord(
      "club",
      roster,
      {
        id: `rotation-fixture-${index}`,
        date: "2026-08-01",
        time: "15:00",
        comp: "league",
        compName: "League",
        round: "Week",
        homeTeam: "Club",
        awayTeam: "Opponent",
        isHome: true,
        opponent: "Opponent",
        opponentPos: 1,
        venue: "Stadium",
        status: "played",
        score: "1-0",
        restDays: 7,
        daysFromNow: 0,
        badges: [],
        weather: "clear",
      },
      2026
    );
    assert.ok(record);
    for (const line of record.players) {
      startersAcrossMatches.add(line.playerId);
    }
  }

  assert.ok(startersAcrossMatches.size > 11);
});

test("rebalances saved estimates while preserving their match starters", () => {
  const record = {
    ...sampleRecord("estimate-rebalance", 1),
    source: "score_estimate" as const,
  };
  const rebalanced = rebalanceScoreEstimateRecord(record);

  assert.equal(rebalanced.players.length, record.players.length);
  assert.equal(rebalanced.players[0].started, true);
  assert.equal(rebalanced.players[0].minutes, record.players[0].minutes);
  assert.equal(rebalanced.players.reduce((sum, line) => sum + line.goals, 0), 2);
  assert.equal(rebalanced.players[0].goals, 2);
  assert.deepEqual(rebalanceScoreEstimateRecord(rebalanced), rebalanced);
});

test("rejects malformed saved player statistics", () => {
  assert.throws(() => parsePlayerMatchRecords("not-json"));
  assert.throws(() => parsePlayerMatchRecords(JSON.stringify([{ fixtureId: 2 }])));
});
