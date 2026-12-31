const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const {
  ensurePlayerContractColumns,
  getPlayersByClub,
  searchPlayers,
  seedMissingLeagueTeams,
  seedPlayers,
} = require("./db.cjs");

test("seeds bundled players idempotently without overwriting existing rows", async () => {
  const statements = [];
  const databasePool = {
    async query(statement) {
      statements.push(statement);
      if (/INFORMATION_SCHEMA\.COLUMNS/.test(statement)) {
        return [[
          "id",
          "club_id",
          "name",
          "nationality",
          "nationality_iso",
          "primary_position",
          "secondary_position",
          "tertiary_position",
          "age",
          "ovr",
          "pot",
          "wage",
          "contract_expires_at",
          "contract_source",
          "contract_years",
          "weekly_wage_eur",
          "release_clause_eur",
          "sell_on_pct",
          "appearance_bonus_eur",
          "source_url",
          "verified_at",
        ].map((COLUMN_NAME) => ({
          COLUMN_NAME,
          COLUMN_TYPE:
            COLUMN_NAME === "contract_source"
              ? "enum('transfermarkt_2026_27','renewed')"
              : "",
          IS_NULLABLE:
            COLUMN_NAME === "contract_source" ? "NO" : "YES",
        }))];
      }
      if (/INFORMATION_SCHEMA\.TABLES/.test(statement)) {
        return [[]];
      }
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
  assert.ok(
    inserts.every((statement) =>
      /wage, contract_expires_at, contract_source, contract_years, weekly_wage_eur, release_clause_eur, sell_on_pct, appearance_bonus_eur, source_url, verified_at/i.test(
        statement
      )
    )
  );
  const nullableContractSourceIndex = statements.findIndex((statement) =>
    /ALTER TABLE tb_players MODIFY COLUMN contract_source ENUM\('transfermarkt_2026_27', 'renewed'\) NULL DEFAULT NULL/i.test(
      statement
    )
  );
  const firstInsertIndex = statements.findIndex((statement) =>
    /^INSERT INTO tb_players\b/i.test(statement)
  );
  assert.ok(nullableContractSourceIndex >= 0);
  assert.ok(nullableContractSourceIndex < firstInsertIndex);
});

test("writes three-year contract values into each SQL player seed row", () => {
  const files = [
    path.join(__dirname, "../databases/root.sql"),
    path.join(__dirname, "../databases/player/eropa/inggris/1epl/epl.sql"),
    path.join(
      __dirname,
      "../databases/player/eropa/inggris/2championship/championship.sql"
    ),
  ];
  for (const file of files) {
    const source = fs.readFileSync(file, "utf8");
    const inserts = Array.from(
      source.matchAll(
        /INSERT INTO tb_players \(([^)]*)\) VALUES([\s\S]*?);/gi
      )
    );
    assert.ok(inserts.length > 0, `${path.basename(file)} has player inserts`);
    for (const [, columns, values] of inserts) {
      assert.match(columns, /contract_expires_at.*contract_source.*contract_years.*weekly_wage_eur/);
      const rowCount = (values.match(/^\s*\(/gm) ?? []).length;
      const rowsWithContractValues = (
        values.match(
          /,\s*NULL,\s*NULL,\s*3,\s*\d+,\s*NULL,\s*NULL,\s*NULL,\s*NULL,\s*NULL\s*\)/g
        ) ?? []
      ).length;
      assert.ok(rowCount > 0, `${path.basename(file)} has seed rows`);
      assert.equal(rowsWithContractValues, rowCount, `${path.basename(file)} rows are explicit`);
    }
    assert.doesNotMatch(
      source,
      /UPDATE tb_players\s+SET\s+contract_years\s*=\s*3/i
    );
  }
});

test("root league seeding does not combine player inserts into league SQL", async () => {
  const statements = [];
  const connection = {
    async beginTransaction() {},
    async query(statement) {
      statements.push(statement);
      return [[]];
    },
    async commit() {},
    async rollback() {},
    release() {},
  };

  await seedMissingLeagueTeams({
    async getConnection() {
      return connection;
    },
  });

  assert.ok(statements.length > 0);
  assert.ok(
    statements.every((statement) =>
      /^INSERT IGNORE INTO tb_league\b/i.test(statement)
    )
  );
  assert.ok(
    statements.every(
      (statement) => !/INSERT INTO tb_players\b/i.test(statement)
    )
  );
});

test("moves legacy contract values onto tb_players and drops the extra table", async () => {
  const statements = [];
  const databasePool = {
    async query(statement) {
      statements.push(statement);
      if (/INFORMATION_SCHEMA\.COLUMNS/.test(statement)) {
        return [[{ COLUMN_NAME: "id" }, { COLUMN_NAME: "wage" }]];
      }
      if (/INFORMATION_SCHEMA\.TABLES/.test(statement)) {
        return [[{ TABLE_NAME: "player_contracts" }]];
      }
      return [[]];
    },
  };

  await ensurePlayerContractColumns(databasePool);

  assert.ok(
    statements.some((statement) =>
      /ALTER TABLE tb_players ADD COLUMN contract_years TINYINT UNSIGNED NOT NULL DEFAULT 3/i.test(statement)
    )
  );
  assert.ok(
    statements.some((statement) =>
      /UPDATE tb_players AS player\s+LEFT JOIN player_contracts AS contract/i.test(statement)
    )
  );
  assert.ok(
    statements.some((statement) =>
      /^DROP TABLE player_contracts$/i.test(statement)
    )
  );
  assert.equal(
    statements.some((statement) =>
      /UPDATE tb_players\s+SET\s+contract_years = 3/i.test(statement)
    ),
    false
  );
  assert.ok(statements.some((statement) => /DROP TABLE IF EXISTS seed_meta/i.test(statement)));
});

test("clears the legacy assumed source and makes contract source nullable", async () => {
  const statements = [];
  const columns = [
    "id",
    "contract_expires_at",
    "contract_source",
    "contract_years",
    "weekly_wage_eur",
    "release_clause_eur",
    "sell_on_pct",
    "appearance_bonus_eur",
    "source_url",
    "verified_at",
  ].map((COLUMN_NAME) => ({
    COLUMN_NAME,
    COLUMN_TYPE:
      COLUMN_NAME === "contract_source"
        ? "enum('transfermarkt_2026_27','assumed','renewed')"
        : "varchar(32)",
    IS_NULLABLE: COLUMN_NAME === "contract_source" ? "NO" : "YES",
  }));
  const databasePool = {
    async query(statement) {
      statements.push(statement);
      if (/INFORMATION_SCHEMA\.COLUMNS/.test(statement)) return [columns];
      if (/INFORMATION_SCHEMA\.TABLES/.test(statement)) return [[]];
      return [[]];
    },
  };

  await ensurePlayerContractColumns(databasePool);

  assert.ok(
    statements.some((statement) =>
      /UPDATE tb_players SET contract_source = NULL WHERE contract_source = 'assumed'/i.test(
        statement
      )
    )
  );
  assert.ok(
    statements.some((statement) =>
      /MODIFY COLUMN contract_source ENUM\('transfermarkt_2026_27', 'renewed'\) NULL DEFAULT NULL/i.test(
        statement
      )
    )
  );
});

test("loads club contract data using the career-start fallback", async () => {
  const calls = [];
  const databasePool = {
    async query(statement, parameters) {
      calls.push({ statement, parameters });
      return [[{ id: "player-1", contract_source: null }]];
    },
  };

  const rows = await getPlayersByClub(
    "club-a",
    "2026-07-01",
    databasePool
  );

  assert.equal(rows[0].contract_source, null);
  assert.match(calls[0].statement, /DATE_ADD\(\?, INTERVAL p\.contract_years YEAR\)/);
  assert.match(calls[0].statement, /p\.contract_source/);
  assert.doesNotMatch(calls[0].statement, /assumed/);
  assert.doesNotMatch(calls[0].statement, /player_contracts/);
  assert.deepEqual(calls[0].parameters, ["2026-07-01", "club-a"]);
  await assert.rejects(
    getPlayersByClub("club-a", "2026-02-30", databasePool),
    /Career start date is invalid/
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
  assert.doesNotMatch(calls[0].statement, /player_contracts/);
  assert.doesNotMatch(calls[0].statement, /p\.club_id = \?/);
  assert.match(calls[0].statement, /p\.club_id <> \?/);
  assert.deepEqual(calls[0].parameters, [
    null,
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
    null,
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
    null,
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
  assert.deepEqual(calls[0].parameters, [null, "a", "a", 200]);
  await searchPlayers(
    {
      query: "a",
      careerStartDate: "2026-07-01",
    },
    databasePool
  );
  assert.deepEqual(calls[1].parameters, ["2026-07-01", "a", "a", 0]);
  await assert.rejects(
    searchPlayers(
      { query: "a", careerStartDate: "2026-02-30" },
      databasePool
    ),
    /invalid values/
  );
  await assert.rejects(
    searchPlayers({ query: "a", offset: -1 }, databasePool),
    /invalid values/
  );
  await assert.rejects(
    searchPlayers({ query: "a", offset: 1.5 }, databasePool),
    /invalid values/
  );
});
