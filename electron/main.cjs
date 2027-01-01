const { app, BrowserWindow, ipcMain } = require("electron");
const { spawn } = require("child_process");
const path = require("path");
const readline = require("readline");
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
  getSeasonMovements,
  applySeasonTransition,
} = require("./db.cjs");

const isDev = !app.isPackaged;
const DEV_URL = "http://localhost:5173";
const projectRoot = path.join(__dirname, "..");
let backendProcess;
let nextBackendRequestId = 1;
const pendingBackendRequests = new Map();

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
    pending.reject(error);
  }
  pendingBackendRequests.clear();
}

function invokeBackend(method, payload) {
  const process = startBackendProcess();
  const requestId = nextBackendRequestId++;
  return new Promise((resolve, reject) => {
    pendingBackendRequests.set(requestId, { resolve, reject });
    process.stdin.write(
      `${JSON.stringify({ requestId, method, payload })}\n`,
      (error) => {
        if (!error) return;
        pendingBackendRequests.delete(requestId);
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
  ipcMain.handle("db:applySeasonTransition", (_event, input) =>
    applySeasonTransition(input)
  );
}

registerDatabaseHandlers();

app.whenReady().then(async () => {
  try {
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
  if (backendProcess && !backendProcess.killed) backendProcess.kill();
});
