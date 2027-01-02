const assert = require("node:assert/strict");
const test = require("node:test");
const {
  ensureSaveRevisionColumn,
  getCareerSaveRevision,
} = require("./promotionRelegationDb.cjs");

test("adds the MySQL save revision column for existing save databases", async () => {
  const statements = [];
  const pool = {
    async query(statement) {
      statements.push(statement);
      return [[]];
    },
  };

  await ensureSaveRevisionColumn(pool);

  assert.match(statements[0], /TABLE_NAME = 'tb_saves'/);
  assert.match(
    statements[1],
    /ALTER TABLE tb_saves ADD COLUMN save_revision BIGINT UNSIGNED NOT NULL DEFAULT 0/
  );
});

test("reads and validates the current MySQL revision for a career save", async () => {
  const queries = [];
  const pool = {
    async query(statement, parameters) {
      queries.push({ statement, parameters });
      return [[{ save_revision: "12" }]];
    },
  };

  assert.equal(await getCareerSaveRevision(pool, "career-id"), 12);
  assert.deepEqual(queries[0].parameters, ["career-id"]);
  assert.match(queries[0].statement, /SELECT save_revision FROM tb_saves/);
});

test("fails if the career save has no valid MySQL revision", async () => {
  const pool = {
    async query() {
      return [[{ save_revision: "not-a-number" }]];
    },
  };

  await assert.rejects(getCareerSaveRevision(pool, "career-id"), /invalid revision/);
});
