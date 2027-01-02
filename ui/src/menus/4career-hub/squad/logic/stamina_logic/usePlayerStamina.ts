import { useCallback, useEffect, useRef, useState } from "react";
import {
  CAREER_STORAGE_READY_EVENT,
  careerStorage,
  initializeCareerStorage,
} from "../../../careerStorage.ts";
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
    let active = true;
    if (saveId === "preview") {
      const empty = createEmptyStaminaWorldState(saveId, fallbackDate);
      worldStateRef.current = empty;
      setWorldState(empty);
      setError(null);
      return () => {
        active = false;
      };
    }
    const reload = () => {
      try {
        const loaded = loadStaminaWorldState(
          careerStorage,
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
    window.addEventListener(PLAYER_STAMINA_UPDATED_EVENT, reload);
    window.addEventListener(CAREER_STORAGE_READY_EVENT, reload);
    window.addEventListener("storage", reload);
    return () => {
      active = false;
      window.removeEventListener(PLAYER_STAMINA_UPDATED_EVENT, reload);
      window.removeEventListener(CAREER_STORAGE_READY_EVENT, reload);
      window.removeEventListener("storage", reload);
    };
  }, [fallbackDate, saveId]);

  const updateWorldState = useCallback(
    (update: (current: StaminaWorldState) => StaminaWorldState) => {
      const current =
        worldStateRef.current ??
        createEmptyStaminaWorldState(saveId, fallbackDate);
      const next = update(current);
      saveStaminaWorldState(careerStorage, saveId, next);
      worldStateRef.current = next;
      setWorldState(next);
      setError(null);
    },
    [fallbackDate, saveId]
  );

  return { worldState, error, updateWorldState };
}
