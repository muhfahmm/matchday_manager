const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const { spawn } = require("child_process");
const path = require("path");
const readline = require("readline");
const { pathToFileURL } = require("url");
const { CareerSaveStore } = require("./careerSaveStore.cjs");
const {
  getTeams,
  getContinentalTeams,
  getPlayersByClub,
  getAllPlayers,
  searchPlayers,
  updateTeamImage,
  ensurePromotionRelegationSchema,
  createCareerSave,
  getCareerTeams,
  getCareerSaveRevision,
  getSeasonMovements,
  applySeasonTransition,
} = require("./db.cjs");

const isDev = !app.isPackaged;
const DEV_URL = "http://localhost:5173";
const BACKEND_REQUEST_TIMEOUT_MS = 30_000;
const projectRoot = path.join(__dirname, "..");
let backendProcess;
let careerSaveStore;
let quittingAfterSaveFlush = false;
let nextBackendRequestId = 1;
const pendingBackendRequests = new Map();

function assertTrustedRenderer(event) {
  const senderUrl = event.senderFrame?.url;
  if (!senderUrl) throw new Error("Career storage request has no sender frame.");
  const sender = new URL(senderUrl);
  const trusted = isDev
    ? sender.origin === new URL(DEV_URL).origin
    : sender.href ===
      pathToFileURL(path.resolve(__dirname, "../ui/dist/index.html")).href;
  if (!trusted) throw new Error("Career storage request came from an untrusted frame.");
}

async function loadCareerSaveRevision(saveId) {
  if (saveId === "shared") return 0;
  return getCareerSaveRevision(saveId);
}

async function currentCareerSaveRevision(saveId) {
  return loadCareerSaveRevision(saveId);
}

function startBackendProcess() {
  if (backendProcess && !backendProcess.killed) return backendProcess;

  const executablePath = process.env.MATCHDAY_BACKEND_BIN;
  const command = executablePath || (app.isPackaged
    ? path.join(
        process.resourcesPath,
        "backend",
        process.platform === "win32" ? "matchday-backend.exe" : "matchday-backend"
      )
    : "cargo");
  const args = executablePath || app.isPackaged
    ? []
    : ["run", "--quiet", "--package", "matchday-backend", "--bin", "matchday-backend"];

  backendProcess = spawn(command, args, {
    cwd: app.isPackaged ? process.resourcesPath : projectRoot,
    stdio: ["pipe", "pipe", "pipe"],
    windowsHide: true,
  });

  const output = readline.createInterface({ input: backendProcess.stdout });
  output.on("line", (line) => {
    try {
      const response = JSON.parse(line);
      const pending = pendingBackendRequests.get(response.requestId);
      if (!pending) return;
      pendingBackendRequests.delete(response.requestId);
      clearTimeout(pending.timeout);
      if (response.error) pending.reject(new Error(response.error));
      else pending.resolve(response.result);
    } catch (error) {
      console.error("Invalid response from the Rust backend.", error);
    }
  });

  backendProcess.stderr.on("data", (chunk) => {
    console.error(`[Rust backend] ${chunk.toString().trimEnd()}`);
  });

  backendProcess.on("error", (error) => {
    rejectPendingBackendRequests(error);
    backendProcess = undefined;
  });
  backendProcess.on("exit", (code, signal) => {
    rejectPendingBackendRequests(
      new Error(`Rust backend exited (code=${code}, signal=${signal}).`)
    );
    backendProcess = undefined;
  });

  return backendProcess;
}

function rejectPendingBackendRequests(error) {
  for (const pending of pendingBackendRequests.values()) {
    clearTimeout(pending.timeout);
    pending.reject(error);
  }
  pendingBackendRequests.clear();
}

function invokeBackend(method, payload) {
  const process = startBackendProcess();
  const requestId = nextBackendRequestId++;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      const pending = pendingBackendRequests.get(requestId);
      if (!pending) return;
      pendingBackendRequests.delete(requestId);
      pending.reject(
        new Error(
          `Rust backend request "${method}" timed out after ${BACKEND_REQUEST_TIMEOUT_MS}ms.`
        )
      );
    }, BACKEND_REQUEST_TIMEOUT_MS);
    pendingBackendRequests.set(requestId, { resolve, reject, timeout });
    process.stdin.write(
      `${JSON.stringify({ requestId, method, payload })}\n`,
      (error) => {
        if (!error) return;
        pendingBackendRequests.delete(requestId);
        clearTimeout(timeout);
        reject(error);
      }
    );
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 960,
    minHeight: 600,
    title: "Matchday Manager",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  if (isDev) {
    win.loadURL(DEV_URL);
  } else {
    win.loadFile(path.join(__dirname, "../ui/dist/index.html"));
  }
}

function registerDatabaseHandlers() {
  ipcMain.handle("save:loadCareerEntries", (event, saveId) => {
    assertTrustedRenderer(event);
    if (!careerSaveStore) {
      throw new Error("Career file storage is not initialized.");
    }
    return loadCareerSaveRevision(saveId).then(async (saveRevision) => ({
      entries: await careerSaveStore.readEntries(saveId, saveRevision),
      saveRevision,
    }));
  });
  ipcMain.handle("save:writeCareerEntry", async (event, entry) => {
    assertTrustedRenderer(event);
    if (!careerSaveStore) {
      throw new Error("Career file storage is not initialized.");
    }
    const saveId = entry?.saveId;
    const currentRevision = await currentCareerSaveRevision(saveId);
    if (entry?.saveRevision !== currentRevision) {
      const cause = Object.assign(
        new Error(
          `Renderer revision ${entry?.saveRevision} differs from MySQL revision ${currentRevision}.`
        ),
        {
          careerId: saveId,
          rendererRevision: entry?.saveRevision,
          databaseRevision: currentRevision,
        }
      );
      throw Object.assign(
        new Error(`Career save ${saveId} changed in MySQL during this session.`),
        { cause }
      );
    }
    return careerSaveStore.writeEntry(
      saveId,
      entry?.key,
      entry?.value,
      currentRevision
    );
  });
  ipcMain.handle("save:flushCareerWrites", (event) => {
    assertTrustedRenderer(event);
    if (!careerSaveStore) {
      throw new Error("Career file storage is not initialized.");
    }
    return careerSaveStore.flush();
  });
  ipcMain.handle("backend:processCalendar", (_event, input) =>
    invokeBackend("calendar.process", input)
  );
  ipcMain.handle("backend:calculateStandings", (_event, input) =>
    invokeBackend("standings.calculate", input)
  );
  ipcMain.handle("db:getTeams", () => getTeams());
  ipcMain.handle("db:getContinentalTeams", () => getContinentalTeams());
  ipcMain.handle("db:getPlayersByClub", (_event, clubId, careerStartDate) =>
    getPlayersByClub(clubId, careerStartDate)
  );
  ipcMain.handle("db:getAllPlayers", () => getAllPlayers());
  ipcMain.handle("db:searchPlayers", (_event, filters) =>
    searchPlayers(filters)
  );
  ipcMain.handle("db:updateTeamImage", (_event, clubId, field, imageData) =>
    updateTeamImage(clubId, field, imageData)
  );
  ipcMain.handle("db:createCareerSave", (_event, input) =>
    createCareerSave(input)
  );
  ipcMain.handle("db:getCareerTeams", (_event, saveId) =>
    getCareerTeams(saveId)
  );
  ipcMain.handle("db:getSeasonMovements", (_event, input) =>
    getSeasonMovements(input)
  );
  ipcMain.handle("db:applySeasonTransition", async (_event, input) => {
    const result = await applySeasonTransition(input);
    const saveRevision = await loadCareerSaveRevision(input.saveId);
    await careerSaveStore.setSaveRevision(input.saveId, saveRevision);
    return { ...result, saveRevision };
  });
}

registerDatabaseHandlers();

app.whenReady().then(async () => {
  try {
    careerSaveStore = new CareerSaveStore(app.getPath("userData"));
    await ensurePromotionRelegationSchema();
    startBackendProcess();
    createWindow();
  } catch (error) {
    console.error("Could not initialize career database schema.", error);
    app.quit();
    return;
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  if (
    (!careerSaveStore || quittingAfterSaveFlush) &&
    backendProcess &&
    !backendProcess.killed
  ) {
    backendProcess.kill();
  }
});

app.on("before-quit", (event) => {
  if (!careerSaveStore || quittingAfterSaveFlush) return;
  event.preventDefault();
  void careerSaveStore.flush()
    .then(() => {
      quittingAfterSaveFlush = true;
      app.quit();
    })
    .catch(async (error) => {
      console.error("Could not flush career save writes before quitting.", error);
      const { response } = await dialog.showMessageBox({
        type: "error",
        title: "Career save could not be written",
        message: "Some career data could not be saved to disk.",
        detail:
          error instanceof Error ? error.message : "The save write failed.",
        buttons: ["Stay in game", "Quit anyway"],
        defaultId: 0,
        cancelId: 0,
      });
      if (response === 1) {
        quittingAfterSaveFlush = true;
        app.quit();
      }
    });
});
