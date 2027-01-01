import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceInjuriesByDays,
  advanceInjuriesToDate,
  createEmptyInjuryWorldState,
  getPlayerInjuryState,
  getPlayerAvailableStamina,
  isPlayerEligibleForMatch,
  loadInjuryWorldState,
  rollMatchInjuriesForAllTeams,
  saveInjuryWorldState,
  type InjuryStorage,
  type InjuryWorldState,
} from "../../src/menus/4career-hub/squad/injuries_logic/index.ts";

class MemoryStorage implements InjuryStorage {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

function rollUntilInjured(
  initial: InjuryWorldState,
  firstMatchNumber = 0
): InjuryWorldState {
  let state = initial;
  for (let matchNumber = firstMatchNumber; matchNumber < firstMatchNumber + 300; matchNumber += 1) {
    const result = rollMatchInjuriesForAllTeams(
      [{
        teamId: "team-1",
        players: [{
          playerId: "player-1",
          minutesPlayed: 90,
          recentMinutes: 270,
          stamina: 0,
        }],
      }],
      state,
      `match-${matchNumber}`,
      "2026-09-01"
    );
    state = result.worldState;
    if (state.injuries.some((injury) => injury.isActive)) return state;
  }
  throw new Error("Deterministic injury fixture was not found.");
}

test("injury rolls skip null and empty team squads without throwing", () => {
  const initial = createEmptyInjuryWorldState("save-1", "2026-07-01");
  const result = rollMatchInjuriesForAllTeams(
    [null, { teamId: "empty-team", players: [] }, { players: null }],
    initial,
    "match-empty",
    "2026-07-02"
  );

  assert.deepEqual(result.newInjuries, []);
  assert.deepEqual(result.skippedTeamIds, ["empty-team"]);
  assert.equal(result.worldState.injuries.length, 0);
});

test("injury rolls are deterministic and never stack two active injuries", () => {
  const initial = createEmptyInjuryWorldState("save-1", "2026-07-01");
  const first = rollUntilInjured(initial);
  const second = rollUntilInjured(initial);
  assert.deepEqual(first, second);

  const next = rollUntilInjured(first, 500);
  assert.equal(
    next.injuries.filter(
      (injury) => injury.playerId === "player-1" && injury.isActive
    ).length,
    1
  );
  assert.equal(next.injuries.length, 1);
});

test("injury recovery advances days once and restores match eligibility", () => {
  const injured = rollUntilInjured(
    createEmptyInjuryWorldState("save-1", "2026-07-01")
  );
  const result = advanceInjuriesByDays(200, injured);
  const repeated = advanceInjuriesToDate(
    result.worldState.asOfDate,
    result.worldState
  );

  assert.equal(result.recoveredInjuries.length, 1);
  assert.equal(result.worldState.injuries[0].daysRemaining, 0);
  assert.equal(result.worldState.injuries[0].isActive, false);
  assert.equal(
    isPlayerEligibleForMatch(
      "player-1",
      result.worldState.asOfDate,
      result.worldState
    ),
    true
  );
  assert.deepEqual(repeated.worldState, result.worldState);
});

test("recovered injury remains available in player history", () => {
  const injured = rollUntilInjured(
    createEmptyInjuryWorldState("save-1", "2026-07-01")
  );
  const recovered = advanceInjuriesByDays(200, injured).worldState;
  const playerState = getPlayerInjuryState("player-1", recovered);

  assert.ok(playerState);
  assert.equal(playerState.activeInjury, null);
  assert.equal(playerState.history.length, 1);
  assert.equal(playerState.history[0].isActive, false);
});

test("injured player stamina is reduced and recovered player stamina is restored", () => {
  const injured = rollUntilInjured(
    createEmptyInjuryWorldState("save-1", "2026-07-01")
  );
  const availableStamina = getPlayerAvailableStamina("player-1", injured);
  assert.ok(availableStamina >= 5 && availableStamina <= 30);

  const recovered = advanceInjuriesByDays(200, injured).worldState;
  assert.equal(getPlayerAvailableStamina("player-1", recovered), 95);
});

test("a new injury after recovery creates a separate history episode", () => {
  const initial = rollUntilInjured(
    createEmptyInjuryWorldState("save-1", "2026-07-01")
  );
  const recovered = advanceInjuriesByDays(200, initial).worldState;
  let state = recovered;
  for (let matchNumber = 500; matchNumber < 800; matchNumber += 1) {
    const result = rollMatchInjuriesForAllTeams(
      [{
        teamId: "team-1",
        players: [{
          playerId: "player-1",
          playerName: "Test Player",
          minutesPlayed: 90,
          recentMinutes: 270,
          stamina: 0,
        }],
      }],
      state,
      `match-${matchNumber}`,
      "2027-01-20"
    );
    state = result.worldState;
    const activeCount = state.injuries.filter(
      (injury) => injury.playerId === "player-1" && injury.isActive
    ).length;
    if (activeCount === 1) break;
  }

  const playerState = getPlayerInjuryState("player-1", state);
  assert.ok(playerState);
  assert.equal(playerState.history.length, 2);
  assert.equal(playerState.history.filter((injury) => !injury.isActive).length, 1);
  assert.equal(playerState.history.filter((injury) => injury.isActive).length, 1);
});

test("injury save/load preserves recovery days", () => {
  const storage = new MemoryStorage();
  const injured = rollUntilInjured(
    createEmptyInjuryWorldState("save-1", "2026-07-01")
  );
  saveInjuryWorldState(storage, "save-1", injured);
  const restored = loadInjuryWorldState(storage, "save-1", "2026-07-01");

  assert.equal(
    restored.injuries[0].daysRemaining,
    injured.injuries[0].daysRemaining
  );
  assert.deepEqual(restored, injured);
});

