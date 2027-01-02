import assert from "node:assert/strict";
import test from "node:test";
import {
  beginCareerEventBatch,
  dispatchCareerEvent,
} from "../../src/menus/4career-hub/careerEventBatch.ts";

test("coalesces repeated career refresh events until the batch ends", () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const dispatched: Event[] = [];
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      dispatchEvent: (event: Event) => {
        dispatched.push(event);
        return true;
      },
    },
  });

  try {
    const release = beginCareerEventBatch();
    dispatchCareerEvent(new Event("matchday-standings-updated"));
    dispatchCareerEvent(new Event("matchday-cup-draw-updated"));
    dispatchCareerEvent(new Event("matchday-standings-updated"));
    assert.equal(dispatched.length, 0);

    release();
    assert.deepEqual(
      dispatched.map((event) => event.type).sort(),
      ["matchday-cup-draw-updated", "matchday-standings-updated"]
    );
  } finally {
    if (originalWindow) {
      Object.defineProperty(globalThis, "window", originalWindow);
    } else {
      delete (globalThis as typeof globalThis & { window?: unknown }).window;
    }
  }
});
