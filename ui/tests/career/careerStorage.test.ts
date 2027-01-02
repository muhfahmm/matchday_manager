import assert from "node:assert/strict";
import test from "node:test";

class MemoryStorage {
  private readonly entries = new Map<string, string>();

  get length(): number {
    return this.entries.size;
  }

  getItem(key: string): string | null {
    return this.entries.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.entries.set(key, String(value));
  }

  removeItem(key: string): void {
    this.entries.delete(key);
  }

  key(index: number): string | null {
    return [...this.entries.keys()][index] ?? null;
  }
}

const SAVE_ID = "3d07c56c80221ec18226406137ab7dbe";
const OTHER_SAVE_ID = "4d07c56c80221ec18226406137ab7dbe";
const FAILED_SAVE_ID = "5d07c56c80221ec18226406137ab7dbe";
const BATCH_SAVE_ID = "6d07c56c80221ec18226406137ab7dbe";
const REVISION_SAVE_ID = "7d07c56c80221ec18226406137ab7dbe";

function installStorageMocks(
  writeFailureKey?: string,
  saveRevisions = new Map<string, number>()
) {
  const localStorage = new MemoryStorage();
  const sessionStorage = new MemoryStorage();
  const files = new Map<string, Map<string, string>>();
  const writes: Array<{ key: string; saveId: string; value: string }> = [];
  const api = {
    async loadCareerEntries(saveId: string) {
      return {
        entries: [...(files.get(saveId) ?? new Map())].map(
          ([key, value]) => ({ key, saveId, value })
        ),
        saveRevision: saveRevisions.get(saveId) ?? 0,
      };
    },
    async writeCareerEntry(entry: {
      key: string;
      saveId: string;
      value: string;
      saveRevision: number;
    }) {
      if (entry.key === writeFailureKey) {
        throw new Error("Simulated file write failure.");
      }
      if (entry.saveRevision !== (saveRevisions.get(entry.saveId) ?? 0)) {
        throw new Error(
          `Career save ${entry.saveId} changed in MySQL during this session.`
        );
      }
      writes.push(entry);
      const saveEntries = files.get(entry.saveId) ?? new Map<string, string>();
      saveEntries.set(entry.key, entry.value);
      files.set(entry.saveId, saveEntries);
    },
    async flushCareerWrites() {},
  };
  const eventTarget = new EventTarget();
  Object.assign(eventTarget, { matchdayApi: api });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: eventTarget,
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: localStorage,
  });
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: sessionStorage,
  });
  return { files, localStorage, sessionStorage, writes };
}

test("career storage prefers file data and only removes legacy data after migration", async () => {
  const { files, localStorage, sessionStorage, writes } =
    installStorageMocks();
  const fileKey = `matchday_career_date:${SAVE_ID}`;
  const otherSaveKey = `matchday_career_date:${OTHER_SAVE_ID}`;
  const sessionKey = "matchday_cup_draw_v6";
  files.set(
    SAVE_ID,
    new Map([[fileKey, "2026-07-03"]])
  );
  localStorage.setItem(fileKey, "2026-07-02");
  localStorage.setItem(otherSaveKey, "2026-07-01");
  sessionStorage.setItem(sessionKey, "legacy draw");

  const { careerStorage, initializeCareerStorage } = await import(
    "../../src/menus/4career-hub/careerStorage.ts"
  );
  await initializeCareerStorage(SAVE_ID);

  assert.equal(careerStorage.getItem(fileKey), "2026-07-03");
  assert.equal(localStorage.getItem(fileKey), null);
  assert.equal(localStorage.getItem(otherSaveKey), null);
  assert.equal(sessionStorage.getItem(sessionKey), null);
  assert.deepEqual(
    writes.map(({ key, saveId, value }) => ({ key, saveId, value })),
    [
      { key: otherSaveKey, saveId: OTHER_SAVE_ID, value: "2026-07-01" },
      {
        key: `${sessionKey}:${SAVE_ID}`,
        saveId: SAVE_ID,
        value: "legacy draw",
      },
    ]
  );
});

test("failed file migration preserves the legacy browser copy", async () => {
  const key = `matchday_career_date:${FAILED_SAVE_ID}`;
  const { localStorage } = installStorageMocks(key);
  localStorage.setItem(key, "2026-07-01");
  const { initializeCareerStorage } = await import(
    "../../src/menus/4career-hub/careerStorage.ts"
  );
  const originalConsoleError = console.error;
  console.error = () => undefined;
  try {
    await assert.rejects(
      initializeCareerStorage(FAILED_SAVE_ID),
      /Simulated file write failure/
    );
    assert.equal(localStorage.getItem(key), "2026-07-01");
  } finally {
    console.error = originalConsoleError;
  }
});

test("career storage batches repeated writes to each save key", async () => {
  const { files, writes } = installStorageMocks();
  const {
    beginCareerStorageBatch,
    careerStorage,
    initializeCareerStorage,
  } = await import("../../src/menus/4career-hub/careerStorage.ts");
  await initializeCareerStorage(BATCH_SAVE_ID);

  const release = beginCareerStorageBatch();
  careerStorage.setItem(`matchday_career_date:${BATCH_SAVE_ID}`, "2026-07-02");
  careerStorage.setItem(`matchday_career_date:${BATCH_SAVE_ID}`, "2026-07-03");
  careerStorage.setItem(
    `matchday_player_injuries_v1:${BATCH_SAVE_ID}`,
    "injury-state"
  );
  assert.equal(writes.length, 0);

  assert.equal(await release(), 2);
  assert.equal(writes.length, 2);
  assert.equal(
    files.get(BATCH_SAVE_ID)?.get(`matchday_career_date:${BATCH_SAVE_ID}`),
    "2026-07-03"
  );
});

test("career storage retries a stale write after its local revision is updated", async () => {
  const revisions = new Map([[REVISION_SAVE_ID, 0]]);
  const { files, writes } = installStorageMocks(undefined, revisions);
  const {
    careerStorage,
    flushCareerStorage,
    initializeCareerStorage,
    updateCareerStorageRevision,
  } = await import("../../src/menus/4career-hub/careerStorage.ts");
  await initializeCareerStorage(REVISION_SAVE_ID);

  const previousConsoleError = console.error;
  console.error = () => {};
  try {
    revisions.set(REVISION_SAVE_ID, 1);
    careerStorage.setItem(
      `matchday_career_date:${REVISION_SAVE_ID}`,
      "2027-07-01"
    );
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    updateCareerStorageRevision(REVISION_SAVE_ID, 1);
    await flushCareerStorage();
  } finally {
    console.error = previousConsoleError;
  }

  assert.equal(writes.length, 1);
  assert.equal(writes[0].saveId, REVISION_SAVE_ID);
  assert.equal(
    files.get(REVISION_SAVE_ID)?.get(`matchday_career_date:${REVISION_SAVE_ID}`),
    "2027-07-01"
  );
});
