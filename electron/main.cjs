const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const {
  getTeams,
  getContinentalTeams,
  getPlayersByClub,
  updateTeamImage,
  ensurePromotionRelegationSchema,
  createCareerSave,
  getCareerTeams,
  getSeasonMovements,
  applySeasonTransition,
} = require("./db.cjs");

const isDev = !app.isPackaged;
const DEV_URL = "http://localhost:5173";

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
  ipcMain.handle("db:getTeams", () => getTeams());
  ipcMain.handle("db:getContinentalTeams", () => getContinentalTeams());
  ipcMain.handle("db:getPlayersByClub", (_event, clubId) =>
    getPlayersByClub(clubId)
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
