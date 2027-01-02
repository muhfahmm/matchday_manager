import { useCallback, useEffect, useRef, useState } from "react";
import {
  CAREER_STORAGE_READY_EVENT,
  careerStorage,
  initializeCareerStorage,
} from "../../../careerStorage.ts";
import {
  loadTrainingIntensities,
  saveTrainingIntensities,
  type TrainingIntensity,
} from "./trainingIntensity.ts";

export const TRAINING_INTENSITIES_UPDATED_EVENT =
  "matchday-player-training-intensities-updated";

export function useTrainingIntensity(saveId: string) {
  const [intensities, setIntensities] = useState<
    Record<string, TrainingIntensity>
  >({});
  const [error, setError] = useState<string | null>(null);
  const intensitiesRef = useRef(intensities);

  useEffect(() => {
    let active = true;
    if (saveId === "preview") {
      intensitiesRef.current = {};
      setIntensities({});
      setError(null);
      return () => {
        active = false;
      };
    }
    const reload = () => {
      try {
        const loaded = loadTrainingIntensities(careerStorage, saveId);
        if (!active) return;
        intensitiesRef.current = loaded;
        setIntensities(loaded);
        setError(null);
      } catch (cause) {
        if (!active) return;
        const message =
          cause instanceof Error
            ? cause.message
            : "Could not load training intensity settings.";
        setError(message);
        console.error("Could not load training intensity settings.", cause);
      }
    };

    intensitiesRef.current = {};
    setIntensities({});
    setError(null);
    void initializeCareerStorage(saveId)
      .then(() => {
        if (active) reload();
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not initialize career storage."
        );
      });
    window.addEventListener(TRAINING_INTENSITIES_UPDATED_EVENT, reload);
    window.addEventListener(CAREER_STORAGE_READY_EVENT, reload);
    window.addEventListener("storage", reload);
    return () => {
      active = false;
      window.removeEventListener(TRAINING_INTENSITIES_UPDATED_EVENT, reload);
      window.removeEventListener(CAREER_STORAGE_READY_EVENT, reload);
      window.removeEventListener("storage", reload);
    };
  }, [saveId]);

  const setPlayerIntensity = useCallback(
    (playerId: string, intensity: TrainingIntensity) => {
      try {
        if (!playerId.trim()) {
          throw new Error("A player ID is required for training intensity.");
        }
        const next = { ...intensitiesRef.current, [playerId]: intensity };
        saveTrainingIntensities(careerStorage, saveId, next);
        intensitiesRef.current = next;
        setIntensities(next);
        setError(null);
        window.dispatchEvent(new Event(TRAINING_INTENSITIES_UPDATED_EVENT));
      } catch (cause) {
        const message =
          cause instanceof Error
            ? cause.message
            : "Could not save training intensity settings.";
        setError(message);
        console.error("Could not save training intensity settings.", cause);
      }
    },
    [saveId]
  );

  return { intensities, error, setPlayerIntensity };
}
