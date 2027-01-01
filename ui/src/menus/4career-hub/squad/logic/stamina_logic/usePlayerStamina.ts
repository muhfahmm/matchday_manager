import { useCallback, useEffect, useRef, useState } from "react";
import {
  createEmptyStaminaWorldState,
  loadStaminaWorldState,
  PLAYER_STAMINA_UPDATED_EVENT,
  saveStaminaWorldState,
} from "./staminaPersistence.ts";
import type { StaminaWorldState } from "./types.ts";

export function usePlayerStamina(saveId: string, fallbackDate: string) {
  const [worldState, setWorldState] = useState<StaminaWorldState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const worldStateRef = useRef<StaminaWorldState | null>(null);

  useEffect(() => {
    const reload = () => {
      try {
        const loaded = loadStaminaWorldState(
          window.localStorage,
          saveId,
          fallbackDate
        );
        worldStateRef.current = loaded;
        setWorldState(loaded);
        setError(null);
      } catch (cause) {
        const message =
          cause instanceof Error ? cause.message : "Could not load stamina data.";
        setError(message);
        console.error("Could not load player stamina data.", cause);
      }
    };
    reload();
    window.addEventListener(PLAYER_STAMINA_UPDATED_EVENT, reload);
    window.addEventListener("storage", reload);
    return () => {
      window.removeEventListener(PLAYER_STAMINA_UPDATED_EVENT, reload);
      window.removeEventListener("storage", reload);
    };
  }, [fallbackDate, saveId]);

  const updateWorldState = useCallback(
    (update: (current: StaminaWorldState) => StaminaWorldState) => {
      const current =
        worldStateRef.current ??
        createEmptyStaminaWorldState(saveId, fallbackDate);
      const next = update(current);
      saveStaminaWorldState(window.localStorage, saveId, next);
      worldStateRef.current = next;
      setWorldState(next);
      setError(null);
    },
    [fallbackDate, saveId]
  );

  return { worldState, error, updateWorldState };
}
