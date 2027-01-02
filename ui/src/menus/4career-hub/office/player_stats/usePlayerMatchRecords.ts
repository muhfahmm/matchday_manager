import { useEffect, useState } from "react";
import {
  CAREER_STORAGE_READY_EVENT,
  CAREER_STORAGE_UPDATED_EVENT,
  careerStorage,
  initializeCareerStorage,
} from "../../careerStorage.ts";
import {
  parsePlayerMatchRecords,
  PLAYER_STATS_UPDATED_EVENT,
  type PlayerMatchRecord,
} from "./playerStatsLogic";

export function usePlayerMatchRecords(saveId: string) {
  const [records, setRecords] = useState<PlayerMatchRecord[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const loadRecords = () => {
      try {
        setRecords(
          parsePlayerMatchRecords(
            careerStorage.getItem(`matchday_player_stats_v1:${saveId}`)
          )
        );
        setLoadError(null);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unknown player stats error.";
        setRecords(null);
        setLoadError(message);
        console.error("Could not load player match statistics.", error);
      }
    };

    void initializeCareerStorage(saveId)
      .then(loadRecords)
      .catch((error: unknown) => {
        const message =
          error instanceof Error ? error.message : "Could not initialize career storage.";
        setRecords(null);
        setLoadError(message);
        console.error("Could not initialize career storage.", error);
      });
    window.addEventListener(PLAYER_STATS_UPDATED_EVENT, loadRecords);
    window.addEventListener(CAREER_STORAGE_READY_EVENT, loadRecords);
    window.addEventListener(CAREER_STORAGE_UPDATED_EVENT, loadRecords);
    window.addEventListener("storage", loadRecords);
    return () => {
      window.removeEventListener(PLAYER_STATS_UPDATED_EVENT, loadRecords);
      window.removeEventListener(CAREER_STORAGE_READY_EVENT, loadRecords);
      window.removeEventListener(CAREER_STORAGE_UPDATED_EVENT, loadRecords);
      window.removeEventListener("storage", loadRecords);
    };
  }, [saveId]);

  return { records, loadError };
}
