const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("matchdayApi", {
  getTeams: () => ipcRenderer.invoke("db:getTeams"),
  getContinentalTeams: () => ipcRenderer.invoke("db:getContinentalTeams"),
  getPlayersByClub: (clubId) => ipcRenderer.invoke("db:getPlayersByClub", clubId),
  updateTeamImage: (clubId, field, imageData) =>
    ipcRenderer.invoke("db:updateTeamImage", clubId, field, imageData),
  createCareerSave: (input) => ipcRenderer.invoke("db:createCareerSave", input),
  getCareerTeams: (saveId) => ipcRenderer.invoke("db:getCareerTeams", saveId),
  getSeasonMovements: (input) =>
    ipcRenderer.invoke("db:getSeasonMovements", input),
  applySeasonTransition: (input) =>
    ipcRenderer.invoke("db:applySeasonTransition", input),
});
