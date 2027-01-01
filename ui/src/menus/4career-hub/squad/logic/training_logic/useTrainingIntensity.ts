import { useCallback, useEffect, useRef, useState } from "react";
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
    const reload = () => {
      try {
        const loaded = loadTrainingIntensities(window.localStorage, saveId);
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
    reload();
    window.addEventListener(TRAINING_INTENSITIES_UPDATED_EVENT, reload);
    window.addEventListener("storage", reload);
    return () => {
      active = false;
      window.removeEventListener(TRAINING_INTENSITIES_UPDATED_EVENT, reload);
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
        saveTrainingIntensities(window.localStorage, saveId, next);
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
