const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");

const FORMAT_VERSION = 2;
const MANIFEST_FORMAT_VERSION = 1;
const SAVE_ID_PATTERN = /^[a-f0-9]{32}$/i;
const SAVE_SCOPED_PREFIXES = [
  "matchday_career_date:",
  "matchday_played_results_v1:",
  "matchday_head_to_head_v1:",
  "matchday_cup_draw_v6:",
  "matchday_cup_draw_v5:",
  "matchday_cup_draw_v3:",
  "matchday_cup_draw_v2:",
  "matchday_cup_draw:",
  "matchday_cup_draw_domestic_odd_bye_v3:",
  "matchday_cup_draw_domestic_aggregate_v1:",
  "matchday_continental_playoff_draws:",
  "matchday_continental_knockout_draws_v1:",
  "matchday_european_league_phase_draw_v1:",
  "matchday_player_stats_v1:",
  "matchday_european_qualification:",
  "matchday_player_injuries_v1:",
  "matchday_player_stamina_v1:",
  "matchday_player_training_intensity_v1:",
  "matchday_transfer_store_v1:",
  "matchday_standings_watchlist_v1:",
  "matchday_budget_plan:",
  "matchday_career_records_v1:",
  "matchday_season_champions_v1:",
  "matchday_career_history_v1:",
  "matchday_manager_market_v1:",
  "matchday_association_coefficients_v1:",
];
const SHARED_KEYS = new Set(["matchday_continental_knockout_draws"]);

function saveIdForKey(key) {
  if (typeof key !== "string") return null;
  if (SHARED_KEYS.has(key)) return "shared";
  if (!SAVE_SCOPED_PREFIXES.some((prefix) => key.startsWith(prefix))) {
    return null;
  }
  const parts = key.split(":");
  const saveId =
    key.startsWith("matchday_european_qualification:") ||
    key.startsWith("matchday_budget_plan:")
      ? parts[1]
      : parts[parts.length - 1];
  return SAVE_ID_PATTERN.test(saveId || "") ? saveId.toLowerCase() : null;
}

function validateSaveId(saveId) {
  if (saveId === "shared") return;
  if (typeof saveId !== "string" || !SAVE_ID_PATTERN.test(saveId)) {
    throw new Error("Career save ID is invalid.");
  }
}

function validateRevision(saveRevision) {
  if (!Number.isSafeInteger(saveRevision) || saveRevision < 0) {
    throw new Error("Career save revision is invalid.");
  }
}

function validateEntry(saveId, key, value) {
  validateSaveId(saveId);
  if (
    typeof key !== "string" ||
    key.length > 256 ||
    saveIdForKey(key) !== saveId
  ) {
    throw new Error("Career storage key is invalid for this save.");
  }
  if (typeof value !== "string") {
    throw new Error("Career storage value must be a string.");
  }
}

function keyHash(key) {
  return crypto.createHash("sha256").update(key).digest("hex");
}

function errorWithCause(message, cause) {
  return Object.assign(new Error(message), { cause });
}

class CareerSaveStore {
  constructor(userDataPath) {
    this.rootPath = path.join(userDataPath, "career-saves");
    this.writeQueues = new Map();
    this.writeFailures = new Map();
  }

  savePath(saveId) {
    validateSaveId(saveId);
    return path.join(this.rootPath, saveId);
  }

  manifestPath(saveId) {
    return path.join(this.savePath(saveId), "manifest.json");
  }

  async readManifest(saveId, databaseRevision) {
    validateRevision(databaseRevision);
    const manifestPath = this.manifestPath(saveId);
    let raw;
    try {
      raw = await fs.readFile(manifestPath, "utf8");
    } catch (error) {
      if (!error || error.code !== "ENOENT") {
        throw errorWithCause(
          `Could not read the save manifest for ${saveId}.`,
          error
        );
      }
      const manifest = {
        formatVersion: MANIFEST_FORMAT_VERSION,
        careerId: saveId,
        saveRevision: databaseRevision,
        updatedAt: new Date().toISOString(),
      };
      await this.writeJsonAtomic(manifestPath, manifest, saveId);
      return manifest;
    }

    let manifest;
    try {
      manifest = JSON.parse(raw);
    } catch (error) {
      throw errorWithCause(`Save manifest for ${saveId} is corrupt.`, error);
    }
    if (
      manifest?.formatVersion !== MANIFEST_FORMAT_VERSION ||
      manifest.careerId !== saveId ||
      !Number.isSafeInteger(manifest.saveRevision) ||
      manifest.saveRevision < 0
    ) {
      throw new Error(`Save manifest for ${saveId} failed validation.`);
    }
    if (manifest.saveRevision !== databaseRevision) {
      const cause = Object.assign(
        new Error(
          `File revision ${manifest.saveRevision} differs from MySQL revision ${databaseRevision}.`
        ),
        {
          careerId: saveId,
          fileRevision: manifest.saveRevision,
          databaseRevision,
        }
      );
      throw errorWithCause(
        `Career save ${saveId} is out of sync with MySQL.`,
        cause
      );
    }
    return manifest;
  }

  async readEntries(saveId, databaseRevision = 0) {
    validateSaveId(saveId);
    await this.readManifest(saveId, databaseRevision);
    const directory = this.savePath(saveId);
    let files;
    try {
      files = await fs.readdir(directory, { withFileTypes: true });
    } catch (error) {
      if (error && error.code === "ENOENT") return [];
      throw errorWithCause(
        `Could not list career save files for ${saveId}.`,
        error
      );
    }

    const entries = [];
    for (const file of files) {
      if (!file.isFile()) continue;
      if (/^\.[a-f0-9]{64}\.json\.\d+\.[a-f0-9]{16}\.tmp$/.test(file.name)) {
        try {
          await fs.unlink(path.join(directory, file.name));
        } catch (error) {
          if (!error || error.code !== "ENOENT") {
            throw errorWithCause(
              `Could not remove incomplete save write ${file.name}.`,
              error
            );
          }
        }
        continue;
      }
      if (!/^[a-f0-9]{64}\.json$/.test(file.name)) continue;
      const filePath = path.join(directory, file.name);
      let record;
      try {
        record = JSON.parse(await fs.readFile(filePath, "utf8"));
      } catch (error) {
        throw errorWithCause(
          `Career save record ${file.name} is unreadable.`,
          error
        );
      }
      const recordCareerId = record?.careerId ?? record?.saveId;
      if (
        ![1, FORMAT_VERSION].includes(record?.formatVersion) ||
        recordCareerId !== saveId ||
        typeof record.key !== "string" ||
        typeof record.value !== "string" ||
        file.name !== `${keyHash(record.key)}.json`
      ) {
        throw new Error(`Career save record ${file.name} failed validation.`);
      }
      validateEntry(saveId, record.key, record.value);
      if (
        record.formatVersion === FORMAT_VERSION &&
        (!Number.isSafeInteger(record.saveRevision) ||
          record.saveRevision < 0 ||
          record.saveRevision > databaseRevision)
      ) {
        throw new Error(`Career save record ${file.name} has an invalid revision.`);
      }
      if (record.formatVersion !== FORMAT_VERSION) {
        await this.writeRecordAtomic(
          saveId,
          record.key,
          record.value,
          databaseRevision
        );
      }
      entries.push({ key: record.key, saveId, value: record.value });
    }
    return entries;
  }

  writeEntry(saveId, key, value, saveRevision = 0) {
    validateEntry(saveId, key, value);
    validateRevision(saveRevision);
    return this.runInSaveQueue(saveId, async () => {
      await this.readManifest(saveId, saveRevision);
      await this.writeRecordAtomic(saveId, key, value, saveRevision);
    });
  }

  setSaveRevision(saveId, saveRevision) {
    validateSaveId(saveId);
    validateRevision(saveRevision);
    return this.runInSaveQueue(saveId, async () => {
      const manifest = {
        formatVersion: MANIFEST_FORMAT_VERSION,
        careerId: saveId,
        saveRevision,
        updatedAt: new Date().toISOString(),
      };
      await this.writeJsonAtomic(this.manifestPath(saveId), manifest, saveId);
    });
  }

  runInSaveQueue(saveId, operation) {
    const previous = this.writeQueues.get(saveId) || Promise.resolve();
    const next = previous
      .catch(() => undefined)
      .then(operation)
      .then(
        () => {
          this.writeFailures.delete(saveId);
        },
        (error) => {
          this.writeFailures.set(saveId, error);
          throw error;
        }
      );
    this.writeQueues.set(saveId, next);
    next.finally(() => {
      if (this.writeQueues.get(saveId) === next) {
        this.writeQueues.delete(saveId);
      }
    }).catch(() => undefined);
    return next;
  }

  async writeRecordAtomic(saveId, key, value, saveRevision) {
    const directory = this.savePath(saveId);
    const destination = path.join(directory, `${keyHash(key)}.json`);
    const record = {
      formatVersion: FORMAT_VERSION,
      careerId: saveId,
      key,
      value,
      saveRevision,
      updatedAt: new Date().toISOString(),
    };
    await this.writeJsonAtomic(destination, record, saveId);
  }

  async writeJsonAtomic(destination, value, saveId) {
    const directory = path.dirname(destination);
    const temporary = path.join(
      directory,
      `.${path.basename(destination)}.${process.pid}.${crypto.randomBytes(8).toString("hex")}.tmp`
    );
    await fs.mkdir(directory, { recursive: true });
    let handle;
    try {
      handle = await fs.open(temporary, "wx", 0o600);
      await handle.writeFile(JSON.stringify(value), "utf8");
      await handle.sync();
      await handle.close();
      handle = undefined;
      await fs.rename(temporary, destination);
    } catch (error) {
      if (handle) await handle.close();
      try {
        await fs.unlink(temporary);
      } catch (cleanupError) {
        if (!cleanupError || cleanupError.code !== "ENOENT") {
          console.error(
            "Could not clean up an incomplete career save write.",
            cleanupError
          );
        }
      }
      throw errorWithCause(`Could not write career data for ${saveId}.`, error);
    }
  }

  async flush() {
    while (this.writeQueues.size > 0) {
      const results = await Promise.allSettled([...this.writeQueues.values()]);
      const failure = results.find((result) => result.status === "rejected");
      if (failure) {
        throw errorWithCause(
          "One or more career save writes failed.",
          failure.reason
        );
      }
    }
    const persistedFailure = this.writeFailures.values().next().value;
    if (persistedFailure) {
      throw errorWithCause(
        "One or more career save writes failed.",
        persistedFailure
      );
    }
  }
}

module.exports = {
  CareerSaveStore,
  saveIdForKey,
};
