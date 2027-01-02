const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("matchdayApi", {
  loadCareerEntries: (saveId) =>
    ipcRenderer.invoke("save:loadCareerEntries", saveId),
  writeCareerEntry: (entry) =>
    ipcRenderer.invoke("save:writeCareerEntry", entry),
  flushCareerWrites: () =>
    ipcRenderer.invoke("save:flushCareerWrites"),
  processCalendar: (input) =>
    ipcRenderer.invoke("backend:processCalendar", input),
  calculateStandings: (input) =>
    ipcRenderer.invoke("backend:calculateStandings", input),
  getTeams: () => ipcRenderer.invoke("db:getTeams"),
  getContinentalTeams: () => ipcRenderer.invoke("db:getContinentalTeams"),
  getPlayersByClub: (clubId, careerStartDate) =>
    ipcRenderer.invoke("db:getPlayersByClub", clubId, careerStartDate),
  getAllPlayers: () => ipcRenderer.invoke("db:getAllPlayers"),
  searchPlayers: (filters) => ipcRenderer.invoke("db:searchPlayers", filters),
  updateTeamImage: (clubId, field, imageData) =>
    ipcRenderer.invoke("db:updateTeamImage", clubId, field, imageData),
  createCareerSave: (input) => ipcRenderer.invoke("db:createCareerSave", input),
  getCareerTeams: (saveId) => ipcRenderer.invoke("db:getCareerTeams", saveId),
  getSeasonMovements: (input) =>
    ipcRenderer.invoke("db:getSeasonMovements", input),
  applySeasonTransition: (input) =>
    ipcRenderer.invoke("db:applySeasonTransition", input),
});
