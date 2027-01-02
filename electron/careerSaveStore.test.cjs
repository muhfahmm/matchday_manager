const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { CareerSaveStore } = require("./careerSaveStore.cjs");

const SAVE_ID = "3d07c56c80221ec18226406137ab7dbe";

test("career records are atomically persisted and loaded by save", async () => {
  const userDataPath = await fs.mkdtemp(
    path.join(os.tmpdir(), "matchday-career-save-")
  );
  try {
    const store = new CareerSaveStore(userDataPath);
    const entry = {
      saveId: SAVE_ID,
      key: `matchday_player_injuries_v1:${SAVE_ID}`,
      value: JSON.stringify({ players: { player1: { days: 3 } } }),
    };

    await store.writeEntry(entry.saveId, entry.key, entry.value);
    await store.flush();

    assert.deepEqual(await store.readEntries(SAVE_ID), [entry]);
    const files = await fs.readdir(path.join(userDataPath, "career-saves", SAVE_ID));
    assert.equal(files.filter((file) => file.endsWith(".json")).length, 2);
    assert.equal(files.includes("manifest.json"), true);
  } finally {
    await fs.rm(userDataPath, { recursive: true, force: true });
  }
});

test("career file storage rejects keys belonging to another save", async () => {
  const userDataPath = await fs.mkdtemp(
    path.join(os.tmpdir(), "matchday-career-save-")
  );
  try {
    const store = new CareerSaveStore(userDataPath);
    assert.throws(
      () => store.writeEntry(
        SAVE_ID,
        "matchday_player_injuries_v1:another-save",
        "{}"
      ),
      /Career storage key is invalid for this save/
    );
    assert.deepEqual(await store.readEntries(SAVE_ID), []);
  } finally {
    await fs.rm(userDataPath, { recursive: true, force: true });
  }
});

test("career file storage serializes concurrent writes to the same key", async () => {
  const userDataPath = await fs.mkdtemp(
    path.join(os.tmpdir(), "matchday-career-save-")
  );
  try {
    const store = new CareerSaveStore(userDataPath);
    const key = `matchday_career_date:${SAVE_ID}`;
    await Promise.all([
      store.writeEntry(SAVE_ID, key, "2026-07-02"),
      store.writeEntry(SAVE_ID, key, "2026-07-03"),
    ]);

    assert.deepEqual(await store.readEntries(SAVE_ID), [
      { key, saveId: SAVE_ID, value: "2026-07-03" },
    ]);
  } finally {
    await fs.rm(userDataPath, { recursive: true, force: true });
  }
});

test("career file storage accepts persisted match results and shared knockout draws", async () => {
  const userDataPath = await fs.mkdtemp(
    path.join(os.tmpdir(), "matchday-career-save-")
  );
  try {
    const store = new CareerSaveStore(userDataPath);
    await store.writeEntry(
      SAVE_ID,
      `matchday_played_results_v1:${SAVE_ID}`,
      "[]"
    );
    await store.writeEntry(
      "shared",
      "matchday_continental_knockout_draws",
      "{}"
    );

    assert.deepEqual(await store.readEntries(SAVE_ID), [
      {
        saveId: SAVE_ID,
        key: `matchday_played_results_v1:${SAVE_ID}`,
        value: "[]",
      },
    ]);
    assert.deepEqual(await store.readEntries("shared"), [
      {
        saveId: "shared",
        key: "matchday_continental_knockout_draws",
        value: "{}",
      },
    ]);
  } finally {
    await fs.rm(userDataPath, { recursive: true, force: true });
  }
});

test("career file storage accepts head-to-head archives for the active save", async () => {
  const userDataPath = await fs.mkdtemp(
    path.join(os.tmpdir(), "matchday-career-save-")
  );
  try {
    const store = new CareerSaveStore(userDataPath);
    const entry = {
      saveId: SAVE_ID,
      key: `matchday_head_to_head_v1:${SAVE_ID}`,
      value: "[]",
    };

    await store.writeEntry(entry.saveId, entry.key, entry.value);
    assert.deepEqual(await store.readEntries(SAVE_ID), [entry]);
  } finally {
    await fs.rm(userDataPath, { recursive: true, force: true });
  }
});

test("career file storage accepts season champion archives for the active save", async () => {
  const userDataPath = await fs.mkdtemp(
    path.join(os.tmpdir(), "matchday-career-save-")
  );
  try {
    const store = new CareerSaveStore(userDataPath);
    const entry = {
      saveId: SAVE_ID,
      key: `matchday_season_champions_v1:${SAVE_ID}`,
      value: JSON.stringify([
        {
          seasonYear: 2026,
          competitionId: "league:england:premier-league",
          competitionName: "Premier League",
          competitionType: "league",
          country: "England",
          championClub: "Manchester City",
        },
      ]),
    };

    await store.writeEntry(entry.saveId, entry.key, entry.value);

    assert.deepEqual(await store.readEntries(SAVE_ID), [entry]);
  } finally {
    await fs.rm(userDataPath, { recursive: true, force: true });
  }
});

test("career file storage fails loudly on a corrupt record", async () => {
  const userDataPath = await fs.mkdtemp(
    path.join(os.tmpdir(), "matchday-career-save-")
  );
  try {
    const store = new CareerSaveStore(userDataPath);
    const key = `matchday_career_date:${SAVE_ID}`;
    await store.writeEntry(SAVE_ID, key, "2026-07-01");
    const filename = `${crypto.createHash("sha256").update(key).digest("hex")}.json`;
    await fs.writeFile(
      path.join(userDataPath, "career-saves", SAVE_ID, filename),
      "{corrupt",
      "utf8"
    );

    await assert.rejects(store.readEntries(SAVE_ID), /is unreadable/);
  } finally {
    await fs.rm(userDataPath, { recursive: true, force: true });
  }
});

test("legacy file records migrate to the active career revision", async () => {
  const userDataPath = await fs.mkdtemp(
    path.join(os.tmpdir(), "matchday-career-save-")
  );
  try {
    const store = new CareerSaveStore(userDataPath);
    const key = `matchday_career_date:${SAVE_ID}`;
    const filename = `${crypto.createHash("sha256").update(key).digest("hex")}.json`;
    const directory = path.join(userDataPath, "career-saves", SAVE_ID);
    await fs.mkdir(directory, { recursive: true });
    await fs.writeFile(
      path.join(directory, filename),
      JSON.stringify({
        formatVersion: 1,
        saveId: SAVE_ID,
        key,
        value: "2026-07-01",
      }),
      "utf8"
    );

    assert.deepEqual(await store.readEntries(SAVE_ID, 4), [
      { key, saveId: SAVE_ID, value: "2026-07-01" },
    ]);
    const migratedRecord = JSON.parse(
      await fs.readFile(path.join(directory, filename), "utf8")
    );
    assert.equal(migratedRecord.careerId, SAVE_ID);
    assert.equal(migratedRecord.saveRevision, 4);
    const manifest = JSON.parse(
      await fs.readFile(path.join(directory, "manifest.json"), "utf8")
    );
    assert.deepEqual(
      { careerId: manifest.careerId, saveRevision: manifest.saveRevision },
      { careerId: SAVE_ID, saveRevision: 4 }
    );
  } finally {
    await fs.rm(userDataPath, { recursive: true, force: true });
  }
});

test("career file revision conflicts are surfaced instead of loading stale state", async () => {
  const userDataPath = await fs.mkdtemp(
    path.join(os.tmpdir(), "matchday-career-save-")
  );
  try {
    const store = new CareerSaveStore(userDataPath);
    await store.readEntries(SAVE_ID, 2);
    await store.setSaveRevision(SAVE_ID, 3);

    await assert.rejects(
      store.readEntries(SAVE_ID, 2),
      /is out of sync with MySQL/
    );
    assert.deepEqual(await store.readEntries(SAVE_ID, 3), []);
  } finally {
    await fs.rm(userDataPath, { recursive: true, force: true });
  }
});

test("an interrupted temp write leaves the previous complete save readable", async () => {
  const userDataPath = await fs.mkdtemp(
    path.join(os.tmpdir(), "matchday-career-save-")
  );
  try {
    const store = new CareerSaveStore(userDataPath);
    const key = `matchday_career_date:${SAVE_ID}`;
    await store.writeEntry(SAVE_ID, key, "2026-07-01");
    const directory = path.join(userDataPath, "career-saves", SAVE_ID);
    const keyHash = crypto.createHash("sha256").update(key).digest("hex");
    const interruptedTemp = path.join(
      directory,
      `.${keyHash}.json.9876.0123456789abcdef.tmp`
    );
    await fs.writeFile(
      interruptedTemp,
      '{"partial":',
      "utf8"
    );

    assert.deepEqual(await store.readEntries(SAVE_ID), [
      { key, saveId: SAVE_ID, value: "2026-07-01" },
    ]);
    await assert.rejects(fs.access(interruptedTemp), { code: "ENOENT" });
  } finally {
    await fs.rm(userDataPath, { recursive: true, force: true });
  }
});
