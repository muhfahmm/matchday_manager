import type { MatchSimState, PlayerSimState } from "../simTypes";
import { CENTER, toDepth } from "../simMath";
import { opponentOf, startRestart } from "./restarts";

/**
 * Posisi offside: di paruh lawan, serta lebih dekat ke garis gawang daripada
 * bola DAN pemain lawan kedua terakhir pada saat bola dilepas.
 */
export function snapshotOffside(state: MatchSimState, passer: PlayerSimState): void {
  if (!state.rules.config.offsideEnabled) return;
  const team = passer.teamIndex;
  const secondLast = state.players
    .filter((p) => p.teamIndex !== team)
    .map((p) => toDepth(p.pos.x, team))
    .sort((a, b) => b - a)[1];
  if (secondLast === undefined) return;
  const line = Math.max(secondLast, toDepth(state.ball.pos.x, team), CENTER.x);
  const playerIds = state.players
    .filter((p) => p.teamIndex === team && p.id !== passer.id && toDepth(p.pos.x, team) > line)
    .map((p) => p.id);
  state.rules.pendingOffside = { teamIndex: team, playerIds, lineX: toDepth(line, team) };
}

/**
 * Dipanggil saat pemain menerima bola. Penyerang yang offside dihukum; bila lawan
 * menguasai bola, catatan dihapus (pantulan liar tidak melewati fungsi ini).
 */
export function resolveOffside(state: MatchSimState, receiver: PlayerSimState): boolean {
  const pending = state.rules.pendingOffside;
  state.rules.pendingOffside = null;
  if (!pending || receiver.teamIndex !== pending.teamIndex || !pending.playerIds.includes(receiver.id)) return false;
  state.events.push({ type: "offside", playerId: receiver.id, lineX: pending.lineX });
  startRestart(state, "IndirectFreeKick", opponentOf(pending.teamIndex), receiver.pos);
  return true;
}
