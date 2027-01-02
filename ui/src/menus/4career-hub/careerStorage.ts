import { dispatchCareerEvent } from "./careerEventBatch.ts";

const DATABASE_NAME = "matchday-career-storage";
const DATABASE_VERSION = 3;
const STORE_NAME = "entries";
const SHARED_SAVE_ID = "shared";
const SHARED_KEYS = new Set(["matchday_continental_knockout_draws"]);
const SESSION_SAVE_KEY_PREFIXES = [
  "matchday_cup_draw_v6",
  "matchday_cup_draw_v5",
  "matchday_cup_draw_v3",
  "matchday_cup_draw_v2",
  "matchday_cup_draw",
  "matchday_cup_draw_domestic_odd_bye_v3",
  "matchday_cup_draw_domestic_aggregate_v1",
  "matchday_continental_playoff_draws",
  "matchday_continental_knockout_draws_v1",
  "matchday_european_league_phase_draw_v1",
];
const SAVE_SCOPED_KEY_PREFIXES = [
  "matchday_career_date:",
  "matchday_played_results_v1:",
  "matchday_head_to_head_v1:",
  ...SESSION_SAVE_KEY_PREFIXES.map((prefix) => `${prefix}:`),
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

export const CAREER_STORAGE_READY_EVENT = "matchday-career-storage-ready";
export const CAREER_STORAGE_UPDATED_EVENT = "matchday-career-storage-updated";
export const CAREER_STORAGE_ERROR_EVENT = "matchday-career-storage-error";

interface CareerStorageEntry {
  key: string;
  saveId: string;
  value: string;
}

export interface CareerStorageWriteMetrics {
  fileWriteIpcCalls: number;
  indexedDbWrites: number;
  fileFlushIpcCalls: number;
}

function loadAllEntries(db: IDBDatabase): Promise<CareerStorageEntry[]> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).getAll();
    request.onsuccess = () =>
      resolve(request.result as CareerStorageEntry[]);
    request.onerror = () =>
      reject(request.error ?? new Error("Could not inspect career data."));
  });
}

interface CareerStorageLike {
  readonly length: number;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  key(index: number): string | null;
}

const values = new Map<string, string>();
const initializationBySave = new Map<string, Promise<void>>();
const readySaveIds = new Set<string>();
const writesBeforeReady = new Map<string, CareerStorageEntry>();
const writesInFlight = new Map<string, Promise<void>>();
const writeFailures = new Map<string, unknown>();
const failedEntries = new Map<string, CareerStorageEntry>();
const saveRevisions = new Map<string, number>();
const batchedWrites = new Map<string, CareerStorageEntry>();
let database: IDBDatabase | null = null;
let databasePromise: Promise<IDBDatabase> | null = null;
let activeSaveId: string | null = null;
let writeBatchDepth = 0;
let storageUpdateBatchDepth = 0;
let pendingStorageUpdatedEvent = false;
const writeMetrics: CareerStorageWriteMetrics = {
  fileWriteIpcCalls: 0,
  indexedDbWrites: 0,
  fileFlushIpcCalls: 0,
};

function openDatabase(): Promise<IDBDatabase> {
  if (database) return Promise.resolve(database);
  if (databasePromise) return databasePromise;
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB is unavailable."));
  }

  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      const transaction = request.transaction;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "key" });
        store.createIndex("saveId", "saveId", { unique: false });
        return;
      }
      if (!transaction) {
        throw new Error("Career storage upgrade transaction is unavailable.");
      }
      const store = transaction.objectStore(STORE_NAME);
      if (!store.indexNames.contains("saveId")) {
        store.createIndex("saveId", "saveId", { unique: false });
      }
    };
    request.onsuccess = () => {
      database = request.result;
      database.onversionchange = () => {
        database?.close();
        database = null;
        databasePromise = null;
      };
      resolve(request.result);
    };
    request.onerror = () => {
      databasePromise = null;
      reject(request.error ?? new Error("Could not open career storage."));
    };
    request.onblocked = () => {
      databasePromise = null;
      reject(new Error("Career storage upgrade is blocked by another tab."));
    };
  });
  return databasePromise;
}

function reportStorageError(error: unknown, key?: string): void {
  console.error("Could not persist career data.", error);
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(CAREER_STORAGE_ERROR_EVENT, {
      detail: { error, key },
    })
  );
}

function saveIdForKey(key: string): string | null {
  if (SHARED_KEYS.has(key)) return SHARED_SAVE_ID;
  if (!SAVE_SCOPED_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) {
    return null;
  }
  const parts = key.split(":");
  const saveId =
    key.startsWith("matchday_european_qualification:") ||
    key.startsWith("matchday_budget_plan:")
      ? parts[1]
      : parts[parts.length - 1];
  return /^[a-f0-9]{32}$/i.test(saveId || "") ? saveId.toLowerCase() : null;
}

export function getCareerSaveStorageKey(key: string): string | null {
  if (
    !activeSaveId ||
    !SESSION_SAVE_KEY_PREFIXES.some((prefix) => key === prefix)
  ) {
    return null;
  }
  return `${key}:${activeSaveId}`;
}

export function getCareerSaveItem(key: string): string | null {
  const scopedKey = getCareerSaveStorageKey(key);
  if (scopedKey) {
    return (
      careerStorage.getItem(scopedKey) ??
      (typeof sessionStorage === "undefined"
        ? null
        : sessionStorage.getItem(key))
    );
  }
  return typeof sessionStorage === "undefined"
    ? null
    : sessionStorage.getItem(key);
}

export function setCareerSaveItem(key: string, value: string): void {
  const scopedKey = getCareerSaveStorageKey(key);
  if (scopedKey) {
    careerStorage.setItem(scopedKey, value);
    return;
  }
  sessionStorage.setItem(key, value);
}

export function clearCareerSaveItem(key: string): void {
  const scopedKey = getCareerSaveStorageKey(key);
  if (scopedKey) {
    careerStorage.setItem(scopedKey, "");
    return;
  }
  sessionStorage.removeItem(key);
}

function fileStorageApi() {
  if (typeof window === "undefined") return null;
  const api = window.matchdayApi;
  return api?.loadCareerEntries && api.writeCareerEntry
    ? {
        load: api.loadCareerEntries,
        write: api.writeCareerEntry,
        flush: api.flushCareerWrites,
      }
    : null;
}

function putEntry(
  db: IDBDatabase,
  entry: CareerStorageEntry
): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(entry);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("Could not save career data."));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("Career data save was aborted."));
  });
}

function loadEntries(
  db: IDBDatabase,
  saveId: string
): Promise<CareerStorageEntry[]> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readonly");
    const request = transaction
      .objectStore(STORE_NAME)
      .index("saveId")
      .getAll(saveId);
    request.onsuccess = () =>
      resolve(request.result as CareerStorageEntry[]);
    request.onerror = () =>
      reject(request.error ?? new Error("Could not load career data."));
  });
}

function deleteEntry(db: IDBDatabase, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).delete(key);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("Could not clean up migrated data."));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("Career data cleanup was aborted."));
  });
}

function removeLegacyEntry(storage: Storage, key: string): void {
  try {
    storage.removeItem(key);
  } catch (error) {
    reportStorageError(error, key);
  }
}

export function updateCareerStorageRevision(
  saveId: string,
  saveRevision: number
): void {
  if (!Number.isSafeInteger(saveRevision) || saveRevision < 0) {
    throw new Error(`Career save ${saveId} returned an invalid revision.`);
  }
  const previousRevision = saveRevisions.get(saveId);
  saveRevisions.set(saveId, saveRevision);
  if (previousRevision === undefined || previousRevision === saveRevision) {
    return;
  }
  for (const [key, error] of writeFailures) {
    const entry = failedEntries.get(key);
    if (
      entry?.saveId === saveId &&
      error instanceof Error &&
      error.message.includes("changed in MySQL during this session")
    ) {
      queueWrite(entry);
    }
  }
}

export function getCareerStorageRevision(saveId: string): number | undefined {
  return saveRevisions.get(saveId);
}

function readLegacyEntries(): {
  storage: Storage | null;
  entries: CareerStorageEntry[];
} {
  if (typeof localStorage === "undefined") return { storage: null, entries: [] };
  const storage = localStorage;
  const entries: CareerStorageEntry[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (!key) continue;
    const entrySaveId = saveIdForKey(key);
    if (!entrySaveId) continue;
    const value = storage.getItem(key);
    if (value !== null) entries.push({ key, saveId: entrySaveId, value });
  }
  return { storage, entries };
}

function readLegacySessionEntries(): {
  storage: Storage | null;
  entries: CareerStorageEntry[];
} {
  if (typeof sessionStorage === "undefined" || !activeSaveId) {
    return { storage: null, entries: [] };
  }
  const storage = sessionStorage;
  const saveId = activeSaveId;
  const entries = SESSION_SAVE_KEY_PREFIXES.flatMap((key) => {
    const value = storage.getItem(key);
    if (value === null) return [];
    return [
      {
        key: `${key}:${saveId}`,
        saveId,
        value,
      },
    ];
  });
  return { storage, entries };
}

async function persistEntry(entry: CareerStorageEntry): Promise<void> {
  const api = fileStorageApi();
  if (api) {
    const saveRevision = saveRevisions.get(entry.saveId);
    if (saveRevision === undefined) {
      throw new Error(`Career revision is not loaded for ${entry.saveId}.`);
    }
    writeMetrics.fileWriteIpcCalls += 1;
    try {
      await api.write({ ...entry, saveRevision });
    } catch (error) {
      const currentRevision = saveRevisions.get(entry.saveId);
      if (currentRevision === undefined || currentRevision === saveRevision) {
        throw error;
      }
      writeMetrics.fileWriteIpcCalls += 1;
      await api.write({ ...entry, saveRevision: currentRevision });
    }
    return;
  }
  writeMetrics.indexedDbWrites += 1;
  await putEntry(await openDatabase(), entry);
}

function queueWrite(entry: CareerStorageEntry): void {
  const previous = writesInFlight.get(entry.key) ?? Promise.resolve();
  const write = previous
    .catch(() => undefined)
    .then(() => persistEntry(entry));
  writesInFlight.set(entry.key, write);
  void write.then(
    () => {
      writeFailures.delete(entry.key);
      failedEntries.delete(entry.key);
      if (writesInFlight.get(entry.key) === write) {
        writesInFlight.delete(entry.key);
      }
      if (typeof window !== "undefined") {
        if (storageUpdateBatchDepth > 0) {
          pendingStorageUpdatedEvent = true;
        } else {
          dispatchCareerEvent(new Event(CAREER_STORAGE_UPDATED_EVENT));
        }
      }
    },
    (error: unknown) => {
      writeFailures.set(entry.key, error);
      failedEntries.set(entry.key, entry);
      reportStorageError(error, entry.key);
      if (writesInFlight.get(entry.key) === write) {
        writesInFlight.delete(entry.key);
      }
    }
  );
}

export const careerStorage: CareerStorageLike = {
  get length() {
    const keys = new Set(values.keys());
    if (typeof localStorage !== "undefined") {
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (key) keys.add(key);
      }
    }
    return keys.size;
  },
  getItem(key) {
    if (values.has(key)) return values.get(key)!;
    return typeof localStorage === "undefined" ? null : localStorage.getItem(key);
  },
  setItem(key, value) {
    const saveId = saveIdForKey(key);
    if (!saveId) {
      throw new Error(`Career storage key does not contain a save ID: ${key}`);
    }
    const entry = { key, saveId, value: String(value) };
    values.set(key, entry.value);
    if (!readySaveIds.has(saveId)) {
      writesBeforeReady.set(key, entry);
      return;
    }
    if (writeBatchDepth > 0) {
      batchedWrites.set(key, entry);
      return;
    }
    queueWrite(entry);
  },
  key(index) {
    const keys = new Set(values.keys());
    if (typeof localStorage !== "undefined") {
      for (let item = 0; item < localStorage.length; item += 1) {
        const key = localStorage.key(item);
        if (key) keys.add(key);
      }
    }
    return [...keys][index] ?? null;
  },
};

async function migrateLegacyEntries(
  activeSaveId: string,
  storedEntries: CareerStorageEntry[],
  db: IDBDatabase | null,
  storage: Storage | null,
  legacyEntries: CareerStorageEntry[],
  legacySessionEntries: CareerStorageEntry[],
  legacySession: Storage | null,
  api: ReturnType<typeof fileStorageApi>
): Promise<void> {
  const fileEntriesByKey = new Map(
    storedEntries.map((entry) => [entry.key, entry])
  );
  const indexedDbEntries = db ? await loadAllEntries(db) : [];
  const indexedDbKeys = new Set(indexedDbEntries.map((entry) => entry.key));

  if (api) {
    const existingSaveIds = new Set(storedEntries.map((entry) => entry.saveId));
    const saveIdsToInspect = new Set(
      [...indexedDbEntries, ...legacyEntries]
        .map((entry) => entry.saveId)
        .filter((entrySaveId) => !existingSaveIds.has(entrySaveId))
    );
    const additionalEntries = (
      await Promise.all(
        [...saveIdsToInspect].map(async (entrySaveId) => {
          const loaded = await api.load(entrySaveId);
          saveRevisions.set(entrySaveId, loaded.saveRevision);
          return loaded.entries;
        })
      )
    ).flat();
    for (const entry of additionalEntries) {
      fileEntriesByKey.set(entry.key, entry);
    }
  }

  for (const entry of indexedDbEntries) {
    if (api && !fileEntriesByKey.has(entry.key)) {
      await persistEntry(entry);
      fileEntriesByKey.set(entry.key, entry);
      indexedDbKeys.add(entry.key);
      if (
        entry.saveId === activeSaveId ||
        entry.saveId === SHARED_SAVE_ID
      ) {
        storedEntries.push(entry);
      }
    }
    if (api && db) await deleteEntry(db, entry.key);
  }

  for (const entry of legacyEntries) {
    if (
      (api && !fileEntriesByKey.has(entry.key)) ||
      (!api && !indexedDbKeys.has(entry.key))
    ) {
      await persistEntry(entry);
      fileEntriesByKey.set(entry.key, entry);
      if (
        entry.saveId === activeSaveId ||
        entry.saveId === SHARED_SAVE_ID
      ) {
        storedEntries.push(entry);
      }
    }
    if (storage) removeLegacyEntry(storage, entry.key);
  }

  for (const entry of legacySessionEntries) {
    const alreadyMigrated =
      fileEntriesByKey.has(entry.key) ||
      (!api && indexedDbKeys.has(entry.key));
    if (!alreadyMigrated) {
      await persistEntry(entry);
      fileEntriesByKey.set(entry.key, entry);
      indexedDbKeys.add(entry.key);
      if (
        entry.saveId === activeSaveId ||
        entry.saveId === SHARED_SAVE_ID
      ) {
        storedEntries.push(entry);
      }
    }
    if (legacySession) {
      const oldKey = entry.key.slice(0, entry.key.lastIndexOf(":"));
      removeLegacyEntry(legacySession, oldKey);
    }
  }
}

export async function initializeCareerStorage(saveId: string): Promise<void> {
  if (
    saveId !== SHARED_SAVE_ID &&
    !/^[a-f0-9]{32}$/i.test(saveId)
  ) {
    throw new Error(`Career save ID is invalid: ${saveId}`);
  }
  activeSaveId = saveId;
  const existing = initializationBySave.get(saveId);
  if (existing) return existing;

  const initialization = (async () => {
    const api = fileStorageApi();
    const databaseForMigration =
      typeof indexedDB === "undefined" ? null : await openDatabase();
    if (!api && !databaseForMigration) {
      throw new Error("IndexedDB is unavailable and Electron file storage is missing.");
    }
    let storedEntries: CareerStorageEntry[];
    if (api) {
      const loaded = await api.load(saveId);
      saveRevisions.set(saveId, loaded.saveRevision);
      storedEntries = loaded.entries;
      if (saveId !== SHARED_SAVE_ID) {
        const sharedEntries = await api.load(SHARED_SAVE_ID);
        saveRevisions.set(SHARED_SAVE_ID, sharedEntries.saveRevision);
        storedEntries.push(...sharedEntries.entries);
      }
    } else {
      const db = databaseForMigration ?? (await openDatabase());
      storedEntries = (
        await Promise.all([
          loadEntries(db, saveId),
          ...(saveId === SHARED_SAVE_ID
            ? []
            : [loadEntries(db, SHARED_SAVE_ID)]),
        ])
      ).flat();
    }
    for (const entry of storedEntries) values.set(entry.key, entry.value);

    const { storage, entries: legacyEntries } = readLegacyEntries();
    const {
      storage: legacySession,
      entries: legacySessionEntries,
    } = readLegacySessionEntries();
    await migrateLegacyEntries(
      saveId,
      storedEntries,
      databaseForMigration,
      storage,
      legacyEntries,
      legacySessionEntries,
      legacySession,
      api
    );
    for (const entry of storedEntries) {
      if (entry.saveId === saveId || entry.saveId === SHARED_SAVE_ID) {
        values.set(entry.key, entry.value);
      }
    }

    while (writesBeforeReady.size > 0) {
      const pendingEntries = [...writesBeforeReady.values()];
      for (const entry of pendingEntries) {
        await persistEntry(entry);
        values.set(entry.key, entry.value);
        if (writesBeforeReady.get(entry.key) === entry) {
          writesBeforeReady.delete(entry.key);
        }
      }
    }

    readySaveIds.add(saveId);
    if (saveId !== SHARED_SAVE_ID) readySaveIds.add(SHARED_SAVE_ID);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(CAREER_STORAGE_READY_EVENT, { detail: { saveId } })
      );
    }
  })().catch((error: unknown) => {
    initializationBySave.delete(saveId);
    reportStorageError(error);
    throw error;
  });

  initializationBySave.set(saveId, initialization);
  return initialization;
}

export async function flushCareerStorage(): Promise<void> {
  while (writesInFlight.size > 0) {
    await Promise.allSettled([...writesInFlight.values()]);
  }
  const api = fileStorageApi();
  if (api?.flush) {
    writeMetrics.fileFlushIpcCalls += 1;
    await api.flush();
  }
  if (writeFailures.size > 0) {
    const [key, cause] = writeFailures.entries().next().value as [
      string,
      unknown,
    ];
    throw Object.assign(
      new Error(`Could not persist career data for key ${key}.`),
      { cause }
    );
  }
}

export function getCareerStorageWriteMetrics(): CareerStorageWriteMetrics {
  return { ...writeMetrics };
}

export function beginCareerStorageBatch(): () => Promise<number> {
  writeBatchDepth += 1;
  storageUpdateBatchDepth += 1;
  let ended = false;

  return async () => {
    if (ended) return 0;
    ended = true;
    writeBatchDepth -= 1;
    const entriesToWrite =
      writeBatchDepth === 0 ? [...batchedWrites.values()] : [];
    if (writeBatchDepth === 0) batchedWrites.clear();
    for (const entry of entriesToWrite) queueWrite(entry);

    let flushError: unknown;
    try {
      if (writeBatchDepth === 0) await flushCareerStorage();
    } catch (error) {
      flushError = error;
    } finally {
      storageUpdateBatchDepth -= 1;
      if (storageUpdateBatchDepth === 0 && pendingStorageUpdatedEvent) {
        pendingStorageUpdatedEvent = false;
        if (typeof window !== "undefined") {
          dispatchCareerEvent(new Event(CAREER_STORAGE_UPDATED_EVENT));
        }
      }
    }
    if (flushError !== undefined) throw flushError;
    return entriesToWrite.length;
  };
}
