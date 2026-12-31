const assert = require("node:assert/strict");
const test = require("node:test");
const { seedPlayers } = require("./db.cjs");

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
