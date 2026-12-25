// /match_menu/logic/stamina.ts
import type { PlayerSimState } from "./simTypes";

/**
 * Durasi satu laga dalam detik SIMULASI (state.elapsedSeconds).
 * Sesuaikan bila jam laga dipercepat, mis. 90 menit dimainkan dalam 600 detik simulasi.
 */
export const MATCH_SIM_SECONDS = 5400;
/** Pengurasan per laga penuh: diam, dan tambahan bila terus berlari sekencang mungkin. */
const BASE_DRAIN = 10;
const EFFORT_DRAIN = 40;
const REFERENCE_SPEED = 8;
const MIN_STAMINA = 35;

interface Memory {
  values: Map<string, number>;
  updatedAt: number;
}

const memories = new WeakMap<object, Memory>();

function memoryOf(matchKey: object): Memory {
  let memory = memories.get(matchKey);
  if (!memory) {
    memory = { values: new Map(), updatedAt: 0 };
    memories.set(matchKey, memory);
  }
  return memory;
}

export function staminaOf(matchKey: object, playerId: string): number {
  return memories.get(matchKey)?.values.get(playerId) ?? 100;
}

/** 1 saat segar, turun menuju sekitar 0,87 saat stamina minimum. */
export function staminaSpeedFactor(stamina: number): number {
  return 0.8 + 0.2 * (stamina / 100);
}

/**
 * Kuras stamina sesuai waktu yang benar-benar berlalu, sehingga tick yang
 * dieksekusi ulang tidak menguras dua kali.
 */
export function drainStamina(
  matchKey: object,
  now: number,
  players: PlayerSimState[],
  intensityScale: (player: PlayerSimState) => number
): void {
  const memory = memoryOf(matchKey);
  const elapsed = now - memory.updatedAt;
  if (elapsed <= 0) return;
  memory.updatedAt = now;
  for (const player of players) {
    const effort = Math.min(1.2, Math.hypot(player.vel.x, player.vel.y) / REFERENCE_SPEED) ** 2;
    const keeperScale = player.role === "GK" ? 0.35 : 1;
    const drain =
      (elapsed / MATCH_SIM_SECONDS) * (BASE_DRAIN + EFFORT_DRAIN * effort) * intensityScale(player) * keeperScale;
    const current = memory.values.get(player.id) ?? 100;
    memory.values.set(player.id, Math.max(MIN_STAMINA, current - drain));
  }
}