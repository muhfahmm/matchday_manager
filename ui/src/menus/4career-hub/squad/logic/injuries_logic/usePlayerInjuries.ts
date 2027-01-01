import { useCallback, useEffect, useRef, useState } from "react";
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
    const reload = () => {
      try {
        const loaded = loadInjuryWorldState(
          window.localStorage,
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
    reload();
    window.addEventListener(PLAYER_INJURIES_UPDATED_EVENT, reload);
    window.addEventListener("storage", reload);
    return () => {
      window.removeEventListener(PLAYER_INJURIES_UPDATED_EVENT, reload);
      window.removeEventListener("storage", reload);
    };
  }, [fallbackDate, saveId]);

  const updateWorldState = useCallback(
    (update: (current: InjuryWorldState) => InjuryWorldState) => {
      const current =
        worldStateRef.current ??
        createEmptyInjuryWorldState(saveId, fallbackDate);
      const next = update(current);
      saveInjuryWorldState(window.localStorage, saveId, next);
      worldStateRef.current = next;
      setWorldState(next);
      setError(null);
    },
    [fallbackDate, saveId]
  );

  return { worldState, error, updateWorldState };
}
