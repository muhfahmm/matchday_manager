import { useCallback, useEffect, useRef, useState } from "react";
import {
  CAREER_STORAGE_READY_EVENT,
  careerStorage,
  initializeCareerStorage,
} from "../../../careerStorage.ts";
import {
  createEmptyInjuryWorldState,
  loadInjuryWorldState,
  PLAYER_INJURIES_UPDATED_EVENT,
  saveInjuryWorldState,
} from "./injuryPersistence.ts";
import type { InjuryWorldState } from "./types.ts";

export function usePlayerInjuries(saveId: string, fallbackDate: string) {
  const [worldState, setWorldState] = useState<InjuryWorldState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const worldStateRef = useRef<InjuryWorldState | null>(null);

  useEffect(() => {
    let active = true;
    if (saveId === "preview") {
      const empty = createEmptyInjuryWorldState(saveId, fallbackDate);
      worldStateRef.current = empty;
      setWorldState(empty);
      setError(null);
      return () => {
        active = false;
      };
    }
    const reload = () => {
      try {
        const loaded = loadInjuryWorldState(
          careerStorage,
          saveId,
          fallbackDate
        );
        worldStateRef.current = loaded;
        setWorldState(loaded);
        setError(null);
      } catch (cause) {
        const message =
          cause instanceof Error ? cause.message : "Could not load injury data.";
        setError(message);
        console.error("Could not load player injury data.", cause);
      }
    };
    void initializeCareerStorage(saveId)
      .then(() => {
        if (active) reload();
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(
          cause instanceof Error ? cause.message : "Could not initialize career storage."
        );
      });
    window.addEventListener(PLAYER_INJURIES_UPDATED_EVENT, reload);
    window.addEventListener(CAREER_STORAGE_READY_EVENT, reload);
    window.addEventListener("storage", reload);
    return () => {
      active = false;
      window.removeEventListener(PLAYER_INJURIES_UPDATED_EVENT, reload);
      window.removeEventListener(CAREER_STORAGE_READY_EVENT, reload);
      window.removeEventListener("storage", reload);
    };
  }, [fallbackDate, saveId]);

  const updateWorldState = useCallback(
    (update: (current: InjuryWorldState) => InjuryWorldState) => {
      const current =
        worldStateRef.current ??
        createEmptyInjuryWorldState(saveId, fallbackDate);
      const next = update(current);
      saveInjuryWorldState(careerStorage, saveId, next);
      worldStateRef.current = next;
      setWorldState(next);
      setError(null);
    },
    [fallbackDate, saveId]
  );

  return { worldState, error, updateWorldState };
}
