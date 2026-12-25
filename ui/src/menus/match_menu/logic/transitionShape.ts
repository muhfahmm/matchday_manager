// /match_menu/logic/transitionShape.ts
import type { PlayerSimState, TeamIndex, Vec2 } from "./simTypes";
import { CENTER, PITCH_WIDTH, clamp, distance, toDepth } from "./simMath";

const COUNTER_PRESS_RADIUS = 18;
const MAX_COUNTER_PRESSERS = 3;
/** Toleransi (meter) sebelum pemain dianggap tertinggal di depan bola. */
const RECOVERY_MARGIN = 2;
const COUNTER_RUN_AHEAD = 22;
const WIDE_LATERAL = 14;

/** Presser terdekat selalu dipertahankan; tambahan hanya yang sudah dekat bola. */
export function limitCounterPressers(ids: string[], players: PlayerSimState[], ball: Vec2): string[] {
  return ids
    .filter((id, index) => {
      const player = players.find((p) => p.id === id);
      return index === 0 || (player !== undefined && distance(player.pos, ball) <= COUNTER_PRESS_RADIUS);
    })
    .slice(0, MAX_COUNTER_PRESSERS);
}

/** Pemain di sisi gawang sendiri dari bola; sisanya harus mundur dulu. */
export const goalSideOf = (players: PlayerSimState[], team: TeamIndex, ball: Vec2): PlayerSimState[] =>
  players.filter((p) => toDepth(p.pos.x, team) <= toDepth(ball.x, team) + RECOVERY_MARGIN);

/** Penyerang dan sayap berlari vertikal di jalurnya tanpa melewati garis offside. */
export function applyCounterRuns(
  players: PlayerSimState[],
  team: TeamIndex,
  ball: Vec2,
  offsideLimit: number,
  lockedIds: Set<string>,
  targets: Map<string, Vec2>
): Map<string, Vec2> {
  const result = new Map(targets);
  for (const player of players) {
    const isRunner =
      player.role === "FW" || (player.role === "MF" && Math.abs(player.basePos.y - CENTER.y) > WIDE_LATERAL);
    const target = targets.get(player.id);
    if (player.teamIndex !== team || !isRunner || lockedIds.has(player.id) || !target) continue;
    const depth = Math.max(toDepth(target.x, team), toDepth(ball.x, team) + COUNTER_RUN_AHEAD);
    result.set(player.id, {
      x: toDepth(Math.min(depth, offsideLimit), team),
      y: clamp(player.basePos.y, 4, PITCH_WIDTH - 4),
    });
  }
  return result;
}
