import assert from "node:assert/strict";
import test from "node:test";
import { simulateMatchScore } from "../../src/menus/4career-hub/office/fixtures/matchScore.ts";

test("match score core preserves seeded home/away and knockout results", () => {
  assert.deepEqual(
    simulateMatchScore(
      "3d07c56c80221ec18226406137ab7dbe-4-2026-812-league-fixture-1-2026-08-01",
      1.77,
      0.95,
      true,
      false
    ),
    { homeScore: 2, awayScore: 3, penalties: undefined }
  );
  assert.deepEqual(
    simulateMatchScore(
      "3d07c56c80221ec18226406137ab7dbe-4-2026-812-already-played-2026-08-02",
      1.13,
      1.47,
      false,
      true
    ),
    { homeScore: 2, awayScore: 1, penalties: undefined }
  );
  assert.deepEqual(
    simulateMatchScore(
      "3d07c56c80221ec18226406137ab7dbe-4-2026-812-fixture-0-2026-08-01",
      1.25,
      1.25,
      true,
      true
    ),
    { homeScore: 2, awayScore: 2, penalties: { home: 4, away: 3 } }
  );
  assert.deepEqual(
    simulateMatchScore(
      "3d07c56c80221ec18226406137ab7dbe-4-2026-812-fixture-0-2026-08-01",
      1.25,
      1.25,
      false,
      true
    ),
    { homeScore: 2, awayScore: 2, penalties: { home: 3, away: 4 } }
  );
});

test("the same fixture varies by save seed but stays stable within a save", () => {
  const scoreForSave = (saveSeed: string) =>
    simulateMatchScore(`${saveSeed}-season-1-fixture-1`, 1.4, 1.1, true, false);
  const firstSaveScore = scoreForSave("career-a");
  const replayScores = Array.from({ length: 32 }, (_, index) =>
    scoreForSave(`career-${index}`)
  );

  assert.deepEqual(scoreForSave("career-a"), firstSaveScore);
  assert.ok(
    new Set(replayScores.map((score) => `${score.homeScore}-${score.awayScore}`))
      .size > 1
  );
});
