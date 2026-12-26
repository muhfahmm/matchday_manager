// /match_menu/logic/fitProfile.ts
import type { PlayerSimState } from "./simTypes";
import { clamp } from "./simMath";

export interface DerivedFitProfile {
  fit: number;
  roamingScale: number;
  passErrorMult: number;
  safeFallback: boolean;
}

/**
 * Menggabungkan kesesuaian posisi, kecocokan gaya main, dan stamina menjadi
 * profil perilaku pemain di lapangan tanpa mematikan separation/fisika dasar.
 */
export function deriveFitProfile(player: PlayerSimState, stamina: number): DerivedFitProfile {
  const posFit = player.positionFit ?? 1;
  const styleMult = 0.85 + ((player.playstyleFit ?? 50) / 100) * 0.3;
  const staminaMult = 0.85 + (clamp(stamina, 0, 100) / 100) * 0.15;
  const fit = clamp(posFit * styleMult * staminaMult, 0.55, 1.15);

  return {
    fit,
    roamingScale: fit < 0.9 ? clamp(0.55 + (fit - 0.55) * 1.28, 0.55, 1) : 1,
    passErrorMult: fit < 0.95 ? clamp(1 + (0.95 - fit) * 0.85, 1, 1.35) : 1,
    safeFallback: fit < 0.85,
  };
}
