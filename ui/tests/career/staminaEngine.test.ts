import assert from "node:assert/strict";
import test from "node:test";
import { placeholderSquad } from "../../src/menus/match_menu/matchLineup.ts";
import {
  applyPostMatchStaminaForAllTeams,
  createEmptyStaminaWorldState,
  loadStaminaWorldState,
  recoverStaminaByDays,
  saveStaminaWorldState,
  type StaminaStorage,
} from "../../src/menus/4career-hub/squad/logic/stamina_logic/index.ts";
import { createEmptyInjuryWorldState } from "../../src/menus/4career-hub/squad/logic/injuries_logic/index.ts";
import { simulateSkippedMatch } from "../../src/menus/4career-hub/office/fixtures/skipMatchSim.ts";
import type { FixtureItem } from "../../src/menus/4career-hub/office/fixtures/fixturesData.ts";

class MemoryStorage implements StaminaStorage {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

const fixture: FixtureItem = {
  id: "fixture-stamina-check",
  date: "2026-07-02",
  time: "15:00",
  comp: "league",
  compName: "League",
  round: "1",
  homeTeam: "Home",
  awayTeam: "Away",
  isHome: true,
  opponent: "Away",
  opponentPos: 1,
  venue: "Stadium",
  status: "upcoming",
  restDays: 7,
  daysFromNow: 0,
  badges: [],
  weather: "clear",
};

test("post-match stamina updates all teams, skips empty squads, and is idempotent", () => {
  const initial = createEmptyStaminaWorldState("save-1", "2026-07-01");
  const teams = [
    { teamId: "team-1", players: [{ playerId: "starter", minutesPlayed: 90 }] },
    { teamId: "team-2", players: [{ playerId: "reserve", minutesPlayed: 0 }] },
    { teamId: "empty-team", players: [] },
    null,
  ];

  const first = applyPostMatchStaminaForAllTeams(
    teams,
    initial,
    "match-1",
    "2026-07-02"
  );
  const repeated = applyPostMatchStaminaForAllTeams(
    teams,
    first.worldState,
    "match-1",
    "2026-07-02"
  );

  assert.ok(first.worldState.players.starter.currentStamina < 95);
  assert.ok(first.worldState.players.reserve.currentStamina > 95);
  assert.deepEqual(first.skippedTeamIds, ["empty-team"]);
  assert.deepEqual(repeated.updatedPlayerIds, []);
  assert.deepEqual(repeated.worldState, first.worldState);
});

test("daily stamina recovery advances its date and deduplicates the same tick", () => {
  const afterMatch = applyPostMatchStaminaForAllTeams(
    [{ teamId: "team-1", players: [{ playerId: "player-1", minutesPlayed: 90 }] }],
    createEmptyStaminaWorldState("save-1", "2026-07-01"),
    "match-1",
    "2026-07-01"
  ).worldState;
  const recovered = recoverStaminaByDays(2, afterMatch);
  const repeated = recoverStaminaByDays(2, afterMatch);

  assert.equal(recovered.worldState.asOfDate, "2026-07-03");
  assert.ok(
    recovered.worldState.players["player-1"].currentStamina >
      afterMatch.players["player-1"].currentStamina
  );
  assert.deepEqual(repeated.worldState, recovered.worldState);
});

test("skipped-match simulation applies stamina after match appearances", () => {
  const homePlayers = placeholderSquad("home");
  const awayPlayers = placeholderSquad("away");
  const result = simulateSkippedMatch(fixture, {
    saveSeed: "stamina-sanity",
    myTeamId: "home",
    oppTeamId: "away",
    myPlayers: homePlayers,
    oppPlayers: awayPlayers,
    injuryWorldState: createEmptyInjuryWorldState("save-1", fixture.date),
    staminaWorldState: createEmptyStaminaWorldState("save-1", "2026-07-01"),
  });
  assert.ok(result.staminaWorldState);
  const appearedPlayer = result.staminaWorldState.players[homePlayers[0].id];
  assert.ok(appearedPlayer);
  assert.ok(appearedPlayer.currentStamina < 95);
});

test("global skipped-match health state includes both database-backed clubs", () => {
  const homePlayers = placeholderSquad("home");
  const awayPlayers = placeholderSquad("away");
  const context = {
    playersByTeam: new Map([
      ["home", homePlayers],
      ["away", awayPlayers],
    ]),
    injuryWorldState: createEmptyInjuryWorldState("save-1", "2026-07-01"),
    staminaWorldState: createEmptyStaminaWorldState("save-1", "2026-07-01"),
  };
  const result = simulateSkippedMatch(fixture, {
    saveSeed: "global-health",
    myTeamId: "home",
    oppTeamId: "away",
    healthContext: context,
  });
  const repeated = simulateSkippedMatch(fixture, {
    saveSeed: "global-health",
    myTeamId: "home",
    oppTeamId: "away",
    healthContext: context,
  });

  assert.ok(result.staminaWorldState?.players[homePlayers[0].id]);
  assert.ok(result.staminaWorldState?.players[awayPlayers[0].id]);
  assert.deepEqual(repeated.staminaWorldState, result.staminaWorldState);
  assert.deepEqual(repeated.injuryWorldState, result.injuryWorldState);
});

test("stamina save/load preserves player state and clamps loaded values", () => {
  const storage = new MemoryStorage();
  const initial = createEmptyStaminaWorldState("save-1", "2026-07-01");
  initial.players["player-1"] = {
    currentStamina: 150,
    matchFitness: -10,
    fatigueDebt: 101,
    lastMatchDate: null,
    updatedAt: "2026-07-01",
  };
  saveStaminaWorldState(storage, "save-1", initial);
  const restored = loadStaminaWorldState(storage, "save-1", "2026-07-01");

  assert.equal(restored.players["player-1"].currentStamina, 100);
  assert.equal(restored.players["player-1"].matchFitness, 0);
  assert.equal(restored.players["player-1"].fatigueDebt, 100);
  assert.deepEqual(restored.processedTickKeys, []);
});
