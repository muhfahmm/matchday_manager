const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("matchdayApi", {
  getTeams: () => ipcRenderer.invoke("db:getTeams"),
  getPlayersByClub: (clubId) => ipcRenderer.invoke("db:getPlayersByClub", clubId),
  updateTeamImage: (clubId, field, imageData) =>
    ipcRenderer.invoke("db:updateTeamImage", clubId, field, imageData),
});
