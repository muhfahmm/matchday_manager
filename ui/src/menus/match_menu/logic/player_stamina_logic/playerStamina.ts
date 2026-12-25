// /match_menu/logic/player_stamina_logic/playerStamina.ts
import type { MatchSimState } from "../simTypes";
import { staminaOf } from "../stamina";

/**
 * Mengambil persentase stamina live tiap pemain di lapangan (0 - 100)
 * dari memori simulasi `stamina.ts`.
 */
export function computeLivePlayerStamina(state: MatchSimState): Map<string, number> {
  const result = new Map<string, number>();
  for (const player of state.players) {
    result.set(player.id, Math.round(staminaOf(state.memoryKey, player.id)));
  }
  return result;
}

/** Warna stamina: >= 75% hijau, 55–74% kuning, < 55% merah. */
export function staminaColor(stamina: number): string {
  if (stamina >= 75) return "#22c55e";
  if (stamina >= 55) return "#eab308";
  return "#ef4444";
}
