// /match_menu/logic/stamina.ts
import type { PlayerSimState } from "./simTypes";

/**
 * Durasi satu laga penuh dalam detik SIMULASI (state.elapsedSeconds).
 * Di matchClock.ts, 1 detik simulasi = 1 menit laga, jadi 90 menit = 90 detik simulasi.
 */
export const MATCH_SIM_SECONDS = 90;
/** Pengurasan per laga penuh: diam, dan tambahan bila terus berlari sekencang mungkin. */
const BASE_DRAIN = 10;
const EFFORT_DRAIN = 40;
const REFERENCE_SPEED = 8;
const MIN_STAMINA = 35;

interface Memory {
  values: Map<string, number>;
  prevVel: Map<string, { x: number; y: number }>;
  updatedAt: number;
}

const memories = new WeakMap<object, Memory>();

function memoryOf(matchKey: object): Memory {
  let memory = memories.get(matchKey);
  if (!memory) {
    memory = { values: new Map(), prevVel: new Map(), updatedAt: 0 };
    memories.set(matchKey, memory);
  }
  return memory;
}

export function staminaOf(matchKey: object, playerId: string): number {
  return memories.get(matchKey)?.values.get(playerId) ?? 100;
}

/** 1 saat segar, turun lebih terasa di bawah 55% hingga sekitar 0,77 saat stamina minimum. */
export function staminaSpeedFactor(stamina: number): number {
  const base = 0.72 + 0.28 * (stamina / 100);
  return stamina < 45 ? base - 0.05 : base;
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
    const speed = Math.hypot(player.vel.x, player.vel.y);
    const effort = Math.min(1.2, speed / REFERENCE_SPEED) ** 2;
    const sprintBoost = speed > 6.5 ? 1.35 : 1;
    const prev = memory.prevVel.get(player.id);
    const accel = prev ? Math.hypot(player.vel.x - prev.x, player.vel.y - prev.y) / Math.max(elapsed, 0.05) : 0;
    const accelBoost = accel > 8 ? 1.2 : 1;
    memory.prevVel.set(player.id, { x: player.vel.x, y: player.vel.y });
    const keeperScale = player.role === "GK" ? 0.35 : 1;
    const drain =
      (elapsed / MATCH_SIM_SECONDS) *
      (BASE_DRAIN + EFFORT_DRAIN * effort * sprintBoost * accelBoost) *
      intensityScale(player) *
      keeperScale;
    const current = memory.values.get(player.id) ?? 100;
    memory.values.set(player.id, Math.max(MIN_STAMINA, current - drain));
  }
}