import assert from "node:assert/strict";
import test from "node:test";
import { calculateBudgetOverview } from "../../src/menus/4career-hub/office/budget_overview/budgetOverviewLogic.ts";

test("projects wages from the current save date and current squad", () => {
  const result = calculateBudgetOverview(
    1_000_000,
    [
      { id: "p1", name: "Player 1", position: "GK", age: 30, ovr: 80, wage: 7_000 },
      { id: "p2", name: "Player 2", position: "DF", age: 20, ovr: 75, wage: 3_500 },
    ],
    "2026-07-08",
    2026,
    20
  );

  assert.equal(result.weeklyWageBill, 10_500);
  assert.equal(result.elapsedSeasonDays, 7);
  assert.equal(result.accruedWages, 10_500);
  assert.equal(result.plannedTransferAllocation, 800_000);
  assert.equal(result.plannedAnnualWageReserve, 200_000);
  assert.deepEqual(result.wageGroups, {
    firstTeam: 10_500,
    reserves: 0,
    under21: 0,
  });
});

test("handles dates outside the season and missing club budgets", () => {
  const result = calculateBudgetOverview(
    null,
    [{ id: "p1", name: "Player 1", position: "GK", age: 25, ovr: 70, wage: 700 }],
    "2028-07-01",
    2026,
    20
  );

  assert.equal(result.elapsedSeasonDays, result.seasonDays);
  assert.equal(result.accruedWages, result.projectedSeasonWages);
  assert.equal(result.transferBudget, null);
  assert.equal(result.plannedTransferAllocation, null);
  assert.equal(result.plannedAnnualWageReserve, null);
});

test("groups U21 and reserve wages outside the top-18 squad", () => {
  const players = Array.from({ length: 20 }, (_, index) => ({
    id: `p${index}`,
    name: `Player ${index}`,
    position: "MF",
    age: index === 18 ? 20 : 25,
    ovr: 90 - index,
    wage: index < 18 ? 1_000 : 500,
  }));
  const result = calculateBudgetOverview(
    100_000,
    players,
    "2026-07-01",
    2026,
    20
  );

  assert.deepEqual(result.wageGroups, {
    firstTeam: 18_000,
    reserves: 500,
    under21: 500,
  });
});
