// /match_menu/logic/shadowMarking.ts
import type { PlayerSimState, Vec2 } from "./simTypes";
import { CENTER, clamp, distance } from "./simMath";

const WIDE_LATERAL = 14;
/** Hanya lawan sedekat ini dari bola yang layak dibayangi. */
const THREAT_RADIUS = 30;
/** Pemain lebih jauh dari ini tetap di blok agar struktur tidak pecah. */
const SHADOW_LEASH = 18;
const MAX_STEP_OUT = 11;
/** Titik bayangan: dari lawan ke arah bola, menutup jalur sambil tetap bisa menekan. */
const BALL_SIDE_RATIO = 0.25;
const MIN_SHADOWS = 2;
const MAX_SHADOWS = 4;

const sideOf = (y: number) => Math.sign(y - CENTER.y) || 1;
const isWide = (y: number) => Math.abs(y - CENTER.y) > WIDE_LATERAL;

/**
 * Menugaskan gelandang dan penyerang bebas untuk membayangi lawan paling kosong.
 * Bek tidak dilibatkan agar garis belakang tidak berlubang. Mengubah `targets`.
 */
export function assignShadows(
  defenders: PlayerSimState[],
  opponents: PlayerSimState[],
  ball: Vec2,
  pressers: number,
  targets: Map<string, Vec2>
): void {
  // Bek tengah tetap di garis belakang; bek sayap boleh membayangi winger di sisinya sendiri.
  const free = new Set(defenders.filter((p) => p.role !== "DF" || isWide(p.basePos.y)));
  const openness = (opponent: PlayerSimState) =>
    Math.min(...defenders.map((p) => distance(targets.get(p.id) ?? p.pos, opponent.pos)));

  const threats = opponents
    .filter((p) => p.role !== "GK" && distance(p.pos, ball) > 4 && distance(p.pos, ball) <= THREAT_RADIUS)
    .map((opponent) => ({ opponent, gap: openness(opponent) }))
    .sort((a, b) => b.gap - a.gap);

  let remaining = clamp(pressers + 1, MIN_SHADOWS, MAX_SHADOWS);
  for (const { opponent } of threats) {
    if (remaining === 0) return;
    const spot = {
      x: opponent.pos.x + (ball.x - opponent.pos.x) * BALL_SIDE_RATIO,
      y: opponent.pos.y + (ball.y - opponent.pos.y) * BALL_SIDE_RATIO,
    };
    let best: { player: PlayerSimState; from: Vec2; gap: number } | null = null;
    for (const player of free) {
      // Sayap hanya menjaga sisinya sendiri agar tidak menyeberang lapangan.
      if (isWide(player.basePos.y) && sideOf(player.basePos.y) !== sideOf(opponent.pos.y)) continue;
      const from = targets.get(player.id);
      if (!from) continue;
      const gap = distance(from, spot);
      if (gap <= SHADOW_LEASH && (!best || gap < best.gap)) best = { player, from, gap };
    }
    if (!best) continue;
    const ratio = Math.min(1, MAX_STEP_OUT / Math.max(0.1, best.gap));
    targets.set(best.player.id, {
      x: best.from.x + (spot.x - best.from.x) * ratio,
      y: best.from.y + (spot.y - best.from.y) * ratio,
    });
    free.delete(best.player);
    remaining -= 1;
  }
}
