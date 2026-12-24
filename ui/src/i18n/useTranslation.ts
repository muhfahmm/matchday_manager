import { useEffect, useState } from "react";
import introEn from "../../../databases/bahasa/intro/en.json";
import introId from "../../../databases/bahasa/intro/id.json";
import mainMenuEn from "../../../databases/bahasa/main-menu/en.json";
import mainMenuId from "../../../databases/bahasa/main-menu/id.json";
import preferenceEn from "../../../databases/bahasa/preference/en.json";
import preferenceId from "../../../databases/bahasa/preference/id.json";
import teamPickerEn from "../../../databases/bahasa/team-picker/en.json";
import teamPickerId from "../../../databases/bahasa/team-picker/id.json";
import careerHubEn from "../../../databases/bahasa/career-hub/en.json";
import careerHubId from "../../../databases/bahasa/career-hub/id.json";
import customManagerEn from "../../../databases/bahasa/custom-manager/en.json";
import customManagerId from "../../../databases/bahasa/custom-manager/id.json";

const DICTIONARIES = {
  intro: { en: introEn, id: introId },
  "main-menu": { en: mainMenuEn, id: mainMenuId },
  preference: { en: preferenceEn, id: preferenceId },
  "team-picker": { en: teamPickerEn, id: teamPickerId },
  "career-hub": { en: careerHubEn, id: careerHubId },
  "custom-manager": { en: customManagerEn, id: customManagerId },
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
