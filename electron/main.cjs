const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const { getTeams, getPlayersByClub, updateTeamImage } = require("./db.cjs");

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

app.whenReady().then(() => {
  ipcMain.handle("db:getTeams", () => getTeams());
  ipcMain.handle("db:getPlayersByClub", (_event, clubId) => getPlayersByClub(clubId));
  ipcMain.handle("db:updateTeamImage", (_event, clubId, field, imageData) =>
    updateTeamImage(clubId, field, imageData)
  );
  createWindow();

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
