const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("matchdayApi", {
  getTeams: () => ipcRenderer.invoke("db:getTeams"),
  getPlayersByClub: (clubId) => ipcRenderer.invoke("db:getPlayersByClub", clubId),
  updateTeamImage: (clubId, field, imageData) =>
    ipcRenderer.invoke("db:updateTeamImage", clubId, field, imageData),
  createCareerSave: (input) => ipcRenderer.invoke("db:createCareerSave", input),
  getCareerTeams: (saveId) => ipcRenderer.invoke("db:getCareerTeams", saveId),
  applySeasonTransition: (input) =>
    ipcRenderer.invoke("db:applySeasonTransition", input),
});
