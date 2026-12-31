const assert = require("node:assert/strict");
const test = require("node:test");
const { searchPlayers, seedPlayers } = require("./db.cjs");

test("seeds bundled players idempotently without overwriting existing rows", async () => {
  const statements = [];
  const databasePool = {
    async query(statement) {
      statements.push(statement);
      return [{ affectedRows: 1 }];
    },
  };

  await seedPlayers(databasePool);

  assert.ok(
    statements.some((statement) =>
      /^CREATE TABLE IF NOT EXISTS tb_players\b/i.test(statement)
    )
  );
  const inserts = statements.filter((statement) =>
    /^INSERT INTO tb_players\b/i.test(statement)
  );
  assert.equal(
    inserts.filter((statement) => statement.includes("'eng-epl-")).length,
    1
  );
  assert.equal(
    inserts.filter((statement) => statement.includes("'eng-chp-")).length,
    1
  );
  assert.ok(
    inserts.every((statement) =>
      /ON DUPLICATE KEY UPDATE id = id$/i.test(statement)
    )
  );
});

test("searches the database globally when no club is selected", async () => {
  const calls = [];
  const databasePool = {
    async query(statement, parameters) {
      calls.push({ statement, parameters });
      return [[{ id: "player-1", club_id: "club-a" }]];
    },
  };

  const rows = await searchPlayers(
    {
      query: "Ada",
      excludeClubId: "career-club",
      position: "ST",
      minimumOvr: 75,
      maximumAge: 24,
    },
    databasePool
  );

  assert.equal(rows[0].id, "player-1");
  assert.match(calls[0].statement, /FROM tb_players p\s+LEFT JOIN tb_league l/);
  assert.doesNotMatch(calls[0].statement, /p\.club_id = \?/);
  assert.match(calls[0].statement, /p\.club_id <> \?/);
  assert.deepEqual(calls[0].parameters, [
    "Ada",
    "Ada",
    "career-club",
    "ST",
    "ST",
    "ST",
    24,
    75,
    0,
  ]);
});

test("search filters can be constrained to a selected club and reject empty searches", async () => {
  const calls = [];
  const databasePool = {
    async query(statement, parameters) {
      calls.push({ statement, parameters });
      return [[]];
    },
  };

  await searchPlayers(
    { query: "Ada", clubId: "club-a", excludeClubId: "career-club" },
    databasePool
  );
  assert.match(calls[0].statement, /p\.club_id = \?/);
  assert.match(calls[0].statement, /p\.club_id <> \?/);
  assert.deepEqual(calls[0].parameters, [
    "Ada",
    "Ada",
    "club-a",
    "career-club",
    0,
  ]);
  await assert.rejects(
    searchPlayers({}, databasePool),
    /at least one player search filter/
  );
});

test("searches by player role, nationality, region, age, and OVR ranges", async () => {
  const calls = [];
  const databasePool = {
    async query(statement, parameters) {
      calls.push({ statement, parameters });
      return [[]];
    },
  };

  await searchPlayers(
    {
      query: "Ada",
      excludeClubId: "career-club",
      role: "midfielder",
      nationality: "Spain",
      country: "Spain",
      league: "La Liga",
      minimumAge: 20,
      maximumAge: 27,
      minimumOvr: 60,
      maximumOvr: 90,
    },
    databasePool
  );

  assert.match(calls[0].statement, /l\.country = \?/);
  assert.match(calls[0].statement, /l\.league = \?/);
  assert.match(calls[0].statement, /INSTR\(LOWER\(p\.nationality\)/);
  assert.match(calls[0].statement, /p\.age >= \?/);
  assert.match(calls[0].statement, /p\.age <= \?/);
  assert.match(calls[0].statement, /p\.ovr >= \?/);
  assert.match(calls[0].statement, /p\.ovr <= \?/);
  assert.deepEqual(calls[0].parameters, [
    "Ada",
    "Ada",
    "career-club",
    "Spain",
    "La Liga",
    "DM",
    "CDM",
    "CM",
    "LCM",
    "RCM",
    "CAM",
    "LM",
    "RM",
    "DM",
    "CDM",
    "CM",
    "LCM",
    "RCM",
    "CAM",
    "LM",
    "RM",
    "DM",
    "CDM",
    "CM",
    "LCM",
    "RCM",
    "CAM",
    "LM",
    "RM",
    "Spain",
    20,
    27,
    60,
    90,
    0,
  ]);
  await assert.rejects(
    searchPlayers({ query: "Ada", minimumAge: 30, maximumAge: 20 }, databasePool),
    /invalid values/
  );
});

test("player search pages results with a parameterized offset", async () => {
  const calls = [];
  const databasePool = {
    async query(statement, parameters) {
      calls.push({ statement, parameters });
      return [[]];
    },
  };

  await searchPlayers({ query: "a", offset: 200 }, databasePool);

  assert.match(calls[0].statement, /ORDER BY p\.ovr DESC, p\.name ASC, p\.id ASC/);
  assert.match(calls[0].statement, /LIMIT 500 OFFSET \?/);
  assert.deepEqual(calls[0].parameters, ["a", "a", 200]);
  await assert.rejects(
    searchPlayers({ query: "a", offset: -1 }, databasePool),
    /invalid values/
  );
  await assert.rejects(
    searchPlayers({ query: "a", offset: 1.5 }, databasePool),
    /invalid values/
  );
});
