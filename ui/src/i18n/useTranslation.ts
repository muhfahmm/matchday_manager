import { useEffect, useState } from "react";
import introEn from "../../../databases/bahasa/intro/en.json";
import introId from "../../../databases/bahasa/intro/id.json";
import mainMenuEn from "../../../databases/bahasa/main-menu/en.json";
import mainMenuId from "../../../databases/bahasa/main-menu/id.json";
import preferenceEn from "../../../databases/bahasa/preference/en.json";
import preferenceId from "../../../databases/bahasa/preference/id.json";
import teamPickerEn from "../../../databases/bahasa/team-picker/en.json";
import teamPickerId from "../../../databases/bahasa/team-picker/id.json";
import customManagerEn from "../../../databases/bahasa/custom-manager/en.json";
import customManagerId from "../../../databases/bahasa/custom-manager/id.json";

import chHomeEn from "../../../databases/bahasa/career-hub/home/en.json";
import chHomeId from "../../../databases/bahasa/career-hub/home/id.json";
import chSquadEn from "../../../databases/bahasa/career-hub/squad/en.json";
import chSquadId from "../../../databases/bahasa/career-hub/squad/id.json";
import chTacticsEn from "../../../databases/bahasa/career-hub/tactics/en.json";
import chTacticsId from "../../../databases/bahasa/career-hub/tactics/id.json";
import chFixturesEn from "../../../databases/bahasa/career-hub/fixtures/en.json";
import chFixturesId from "../../../databases/bahasa/career-hub/fixtures/id.json";
import chStandingsEn from "../../../databases/bahasa/career-hub/standings/en.json";
import chStandingsId from "../../../databases/bahasa/career-hub/standings/id.json";
import chTransfersEn from "../../../databases/bahasa/career-hub/transfers/en.json";
import chTransfersId from "../../../databases/bahasa/career-hub/transfers/id.json";
import chProfileEn from "../../../databases/bahasa/career-hub/profile/en.json";
import chProfileId from "../../../databases/bahasa/career-hub/profile/id.json";
import chNotificationEn from "../../../databases/bahasa/career-hub/notification/en.json";
import chNotificationId from "../../../databases/bahasa/career-hub/notification/id.json";
import chScoutingEn from "../../../databases/bahasa/career-hub/scouting/en.json";
import chScoutingId from "../../../databases/bahasa/career-hub/scouting/id.json";
import chAcademyEn from "../../../databases/bahasa/career-hub/academy/en.json";
import chAcademyId from "../../../databases/bahasa/career-hub/academy/id.json";
import chOfficeEn from "../../../databases/bahasa/career-hub/office/en.json";
import chOfficeId from "../../../databases/bahasa/career-hub/office/id.json";
import chFacilitiesEn from "../../../databases/bahasa/career-hub/facilities/en.json";
import chFacilitiesId from "../../../databases/bahasa/career-hub/facilities/id.json";
import chLeagueCoefficientsEn from "../../../databases/bahasa/career-hub/league_coefficients/en.json";
import chLeagueCoefficientsId from "../../../databases/bahasa/career-hub/league_coefficients/id.json";

import mmPrematchEn from "../../../databases/bahasa/match_menu/prematch_starting/en.json";
import mmPrematchId from "../../../databases/bahasa/match_menu/prematch_starting/id.json";
import mmStartingEn from "../../../databases/bahasa/match_menu/starting_match/en.json";
import mmStartingId from "../../../databases/bahasa/match_menu/starting_match/id.json";

const matchMenuEn = { ...mmPrematchEn, ...mmStartingEn };
const matchMenuId = { ...mmPrematchId, ...mmStartingId };

const careerHubEn = {
  home: "Home",
  continue: "Continue",
  mainMenu: "Main Menu",
  settings: "Settings",
  transferBudget: "Transfer Budget",
  stadium: "Stadium",
  currentDate: "Date",
  seasonWeek: "Season 2026/27 · Week 1",
  nextFixtureLabel: "Next:",
  nextFixtureValue: "Pre-Season Friendly (H) · 3d",
  drawCup: "Conduct Draw",
  drawCompleted: "{cup} Round {round} draw completed.",
  drawUnavailable: "This draw is not ready yet.",
  ...chHomeEn,
  ...chSquadEn,
  ...chTacticsEn,
  ...chFixturesEn,
  ...chStandingsEn,
  ...chTransfersEn,
  ...chProfileEn,
  ...chNotificationEn,
  ...chScoutingEn,
  ...chAcademyEn,
  ...chOfficeEn,
  ...chFacilitiesEn,
  ...chLeagueCoefficientsEn,
  tacticsTab: chTacticsEn,
  profileTab: chProfileEn,
};

const careerHubId = {
  home: "Beranda",
  continue: "Lanjutkan",
  mainMenu: "Menu Utama",
  settings: "Pengaturan",
  transferBudget: "Anggaran Transfer",
  stadium: "Stadion",
  currentDate: "Tanggal",
  seasonWeek: "Musim 2026/27 · Pekan 1",
  nextFixtureLabel: "Berikutnya:",
  nextFixtureValue: "Uji Coba Pra-Musim (K) · 3h",
  drawCup: "Lakukan Undian",
  drawCompleted: "Undian {cup} Putaran {round} selesai.",
  drawUnavailable: "Undian ini belum tersedia.",
  ...chHomeId,
  ...chSquadId,
  ...chTacticsId,
  ...chFixturesId,
  ...chStandingsId,
  ...chTransfersId,
  ...chProfileId,
  ...chNotificationId,
  ...chScoutingId,
  ...chAcademyId,
  ...chOfficeId,
  ...chFacilitiesId,
  ...chLeagueCoefficientsId,
  tacticsTab: chTacticsId,
  profileTab: chProfileId,
};

const DICTIONARIES = {
  intro: { en: introEn, id: introId },
  "main-menu": { en: mainMenuEn, id: mainMenuId },
  preference: { en: preferenceEn, id: preferenceId },
  "team-picker": { en: teamPickerEn, id: teamPickerId },
  "career-hub": { en: careerHubEn, id: careerHubId },
  "custom-manager": { en: customManagerEn, id: customManagerId },
  "match-menu": { en: matchMenuEn, id: matchMenuId },
} as const;

export type MenuNamespace = keyof typeof DICTIONARIES;
export type LangCode = "en" | "id";

export function getActiveLang(): LangCode {
  try {
    const raw = localStorage.getItem("matchday-manager-prefs");
    if (!raw) return "en";
    const parsed = JSON.parse(raw);
    return parsed.language === "Bahasa Indonesia" ? "id" : "en";
  } catch {
    return "en";
  }
}

export function useTranslation<T extends MenuNamespace>(namespace: T) {
  const [lang, setLang] = useState<LangCode>(getActiveLang);

  useEffect(() => {
    const sync = () => setLang(getActiveLang());
    window.addEventListener("prefs-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("prefs-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return DICTIONARIES[namespace][lang] as (typeof DICTIONARIES)[T]["en"];
}
