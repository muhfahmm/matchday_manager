import assert from "node:assert/strict";
import test from "node:test";
import {
  getTrainingLoad,
  loadTrainingIntensities,
  saveTrainingIntensities,
  type TrainingIntensityStorage,
} from "../../src/menus/4career-hub/squad/logic/training_logic/trainingIntensity.ts";

class MemoryStorage implements TrainingIntensityStorage {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

test("training intensities map to the configured injury-exposure loads", () => {
  assert.equal(getTrainingLoad("light"), 0.2);
  assert.equal(getTrainingLoad("normal"), 0.4);
  assert.equal(getTrainingLoad("intense"), 0.75);
  assert.equal(getTrainingLoad(undefined), 0.4);
});

test("training intensity preferences persist per career save", () => {
  const storage = new MemoryStorage();
  const intensities = {
    "player-1": "light",
    "player-2": "intense",
  } as const;

  saveTrainingIntensities(storage, "save-1", intensities);

  assert.deepEqual(loadTrainingIntensities(storage, "save-1"), intensities);
  assert.deepEqual(loadTrainingIntensities(storage, "save-2"), {});
});

test("invalid saved training intensity data reports an error", () => {
  const storage = new MemoryStorage();
  storage.setItem(
    "matchday_player_training_intensity_v1:save-1",
    JSON.stringify({
      saveId: "save-1",
      intensities: { "player-1": "extreme" },
    })
  );

  assert.throws(
    () => loadTrainingIntensities(storage, "save-1"),
    /invalid entry/
  );
});
