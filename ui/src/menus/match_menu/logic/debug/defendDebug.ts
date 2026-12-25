import type { MatchSimState, PlayerSimState, Vec2 } from "../simTypes";
import { distance } from "../simMath";

export type DefendDebugKind = "press" | "shadow";

export interface DefendDebugLine {
  defenderId: string;
  targetId: string | null;
  from: Vec2;
  to: Vec2;
  kind: DefendDebugKind;
  distance: number;
  color: string;
}

const PRESS_RADIUS = 9;
const SHADOW_RADIUS = 14;

/**
 * Menghasilkan garis debug pergerakan bertahan:
 * - `press` (pink): bek terdekat / dalam radius press yang menekan pembawa bola atau bola.
 * - `shadow` (biru muda): bek lain yang membayangi/menjaga pemain lawan terdekat.
 */
export function getDefendDebugLines(state: MatchSimState): DefendDebugLine[] {
  const owner = state.ball.ownerId
    ? state.players.find((p) => p.id === state.ball.ownerId) ?? null
    : null;

  // Jika bola sedang dikuasai, tim bertahan adalah tim lawan dari pemilik bola.
  const defendingTeam = owner ? (owner.teamIndex === 0 ? 1 : 0) : null;
  if (defendingTeam === null) return [];

  const defenders = state.players.filter(
    (p) => p.teamIndex === defendingTeam && p.role !== "GK"
  );
  const attackers = state.players.filter(
    (p) => p.teamIndex !== defendingTeam && p.role !== "GK"
  );
  if (defenders.length === 0 || attackers.length === 0) return [];

  const ballPos = owner ? owner.pos : state.ball.pos;
  const lines: DefendDebugLine[] = [];

  // 1. Tentukan pemain yang melakukan press (dalam radius PRESS_RADIUS atau minimal 1 terdekat)
  const sortedByBall = [...defenders]
    .map((d) => ({ player: d, dist: distance(d.pos, ballPos) }))
    .sort((a, b) => a.dist - b.dist);

  const pressers = new Set<string>();
  for (const entry of sortedByBall) {
    if (entry.dist <= PRESS_RADIUS || pressers.size === 0) {
      pressers.add(entry.player.id);
      lines.push({
        defenderId: entry.player.id,
        targetId: owner?.id ?? null,
        from: { ...entry.player.pos },
        to: { ...ballPos },
        kind: "press",
        distance: entry.dist,
        color: "#ec4899", // pink: pressing pembawa bola
      });
    }
  }

  // 2. Bek lain membayangi (shadow/marking) penyerang terdekat selain pembawa bola
  const nonBallAttackers = attackers.filter((a) => a.id !== owner?.id);
  for (const def of defenders) {
    if (pressers.has(def.id)) continue;
    let nearest: { attacker: PlayerSimState; dist: number } | null = null;
    for (const att of nonBallAttackers) {
      const d = distance(def.pos, att.pos);
      if (!nearest || d < nearest.dist) {
        nearest = { attacker: att, dist: d };
      }
    }
    if (nearest && nearest.dist <= SHADOW_RADIUS) {
      lines.push({
        defenderId: def.id,
        targetId: nearest.attacker.id,
        from: { ...def.pos },
        to: { ...nearest.attacker.pos },
        kind: "shadow",
        distance: nearest.dist,
        color: "#38bdf8", // biru muda: membayangi lawan
      });
    }
  }

  return lines;
}
