import assert from "node:assert/strict";
import test from "node:test";
import { CENTER, PITCH_LENGTH } from "../src/menus/match_menu/logic/simMath.ts";
import { fallbackGoalScorer } from "../src/menus/match_menu/logic/rules_logic/goalScorer.ts";
import type {
  PlayerSimState,
} from "../src/menus/match_menu/logic/simTypes.ts";

function makePlayer(
  id: string,
  teamIndex: 0 | 1,
  role: PlayerSimState["role"],
  x: number,
  ovr: number
): PlayerSimState {
  return {
    id,
    teamIndex,
    role,
    basePos: { x, y: CENTER.y },
    pos: { x, y: CENTER.y },
    vel: { x: 0, y: 0 },
    ovr,
  };
}

test("fallback goal scorer prefers an attacker over the first player", () => {
  const players = [
    makePlayer("home-keeper", 0, "GK", 5, 80),
    makePlayer("home-forward", 0, "FW", 95, 85),
    makePlayer("away-keeper", 1, "GK", 100, 80),
  ];

  assert.equal(
    fallbackGoalScorer(players, 0, 0, PITCH_LENGTH, CENTER.y)?.id,
    "home-forward"
  );
});

test("fallback own-goal scorer comes from the last-touching team", () => {
  const players = [
    makePlayer("home-forward", 0, "FW", 95, 85),
    makePlayer("away-keeper", 1, "GK", 5, 80),
    makePlayer("away-defender", 1, "DF", 10, 75),
  ];

  assert.equal(
    fallbackGoalScorer(players, 0, 1, PITCH_LENGTH, CENTER.y)?.id,
    "away-keeper"
  );
});
