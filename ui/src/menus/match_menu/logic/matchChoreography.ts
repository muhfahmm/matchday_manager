// /match_menu/logic/matchChoreography.ts
import type { MatchSimState, Vec2 } from "./simTypes";
import { CENTER, PITCH_LENGTH, PITCH_WIDTH, clamp } from "./simMath";
import { startRestart } from "./rules_logic/restarts";

type ChoreoMode = "handshake" | "toBase" | "toTunnel" | "secondHalfOut";

interface ChoreoState {
  mode: ChoreoMode;
  timer: number;
  afterMode?: "KickOff1" | "KickOff2" | "Done";
}

const TUNNEL_POS: Vec2 = { x: CENTER.x, y: 1.5 };
const WALK_SPEED = 5.5;
const JOG_SPEED = 6.8;

const choreos = new WeakMap<object, ChoreoState>();

function moveToward(
  state: MatchSimState,
  targetOf: (index: number, playerId: string, basePos: Vec2) => Vec2,
  speedLimit: number,
  dt: number
): void {
  state.players = state.players.map((p, idx) => {
    const target = targetOf(idx, p.id, p.basePos);
    const dx = target.x - p.pos.x;
    const dy = target.y - p.pos.y;
    const gap = Math.hypot(dx, dy);
    if (gap <= 0.2) return { ...p, pos: { ...target }, vel: { x: 0, y: 0 } };
    const speed = Math.min(speedLimit, gap / Math.max(dt, 0.05));
    const vx = (dx / gap) * speed;
    const vy = (dy / gap) * speed;
    return {
      ...p,
      pos: {
        x: clamp(p.pos.x + vx * dt, 0.5, PITCH_LENGTH - 0.5),
        y: clamp(p.pos.y + vy * dt, 0.5, PITCH_WIDTH - 0.5),
      },
      vel: { x: vx, y: vy },
    };
  });
}

/** Awal laga: pemain berjejer horizontal di kiri (home) & kanan (away) sebelum ke formasi. */
export function startPreMatchHandshake(state: MatchSimState): void {
  let homeIdx = 0;
  let awayIdx = 0;
  state.players = state.players.map((p) => {
    const colIdx = p.teamIndex === 0 ? homeIdx++ : awayIdx++;
    const x =
      p.teamIndex === 0
        ? clamp(CENTER.x - 4 - colIdx * 3.2, 6, CENTER.x - 3)
        : clamp(CENTER.x + 4 + colIdx * 3.2, CENTER.x + 3, PITCH_LENGTH - 6);
    const y = PITCH_WIDTH - 10;
    return { ...p, pos: { x, y }, vel: { x: 0, y: 0 } };
  });
  choreos.set(state.memoryKey, { mode: "handshake", timer: 1.8, afterMode: "KickOff1" });
}

/** Half-time / Full-time: pemain berjalan masuk ke lorong di tengah lapangan. */
export function startTunnelWalk(state: MatchSimState): void {
  state.ball = { ...state.ball, vel: { x: 0, y: 0 }, ownerId: null };
  state.passTargetId = null;
  choreos.set(state.memoryKey, { mode: "toTunnel", timer: 3.0, afterMode: "Done" });
}

/** Babak kedua: tukar sisi lapangan lalu pemain keluar dari lorong ke posisi baru. */
export function startSecondHalfWalkOut(state: MatchSimState): void {
  state.players = state.players.map((p) => ({
    ...p,
    basePos: {
      x: PITCH_LENGTH - p.basePos.x,
      y: PITCH_WIDTH - p.basePos.y,
    },
    pos: {
      x: clamp(TUNNEL_POS.x + (p.teamIndex === 0 ? -1.5 : 1.5), 1, PITCH_LENGTH - 1),
      y: TUNNEL_POS.y,
    },
    vel: { x: 0, y: 0 },
  }));
  choreos.set(state.memoryKey, { mode: "secondHalfOut", timer: 6.0, afterMode: "KickOff2" });
}

export function isChoreographyActive(matchKey: object): boolean {
  const c = choreos.get(matchKey);
  return Boolean(c && (c.mode === "handshake" || c.mode === "toBase" || c.mode === "secondHalfOut"));
}

export function skipChoreography(state: MatchSimState): void {
  const c = choreos.get(state.memoryKey);
  if (!c) return;
  const nextKick = c.afterMode;
  choreos.delete(state.memoryKey);
  if (nextKick === "KickOff1") startRestart(state, "KickOff", 0, CENTER);
  else if (nextKick === "KickOff2") startRestart(state, "KickOff", 1, CENTER);
}

export function stepChoreography(state: MatchSimState, dt: number): boolean {
  const c = choreos.get(state.memoryKey);
  if (!c) return false;
  c.timer -= dt;

  if (c.mode === "handshake") {
    if (c.timer <= 0) {
      c.mode = "toBase";
      c.timer = 6.0;
    }
    return true;
  }

  if (c.mode === "toBase" || c.mode === "secondHalfOut") {
    const kickTeam = c.afterMode === "KickOff2" ? 1 : 0;
    const taker = state.players
      .filter((p) => p.teamIndex === kickTeam && p.role !== "GK")
      .sort((a, b) => Math.hypot(a.basePos.x - CENTER.x, a.basePos.y - CENTER.y) - Math.hypot(b.basePos.x - CENTER.x, b.basePos.y - CENTER.y))[0];
    const targetFor = (p: { id: string; basePos: Vec2 }) =>
      taker && p.id === taker.id ? CENTER : p.basePos;

    moveToward(state, (i) => targetFor(state.players[i]), JOG_SPEED, dt);
    const allArrived = state.players.every((p) => {
      const t = targetFor(p);
      return Math.hypot(t.x - p.pos.x, t.y - p.pos.y) <= 0.3;
    });
    if (allArrived) {
      const nextKick = c.afterMode;
      choreos.delete(state.memoryKey);
      if (nextKick === "KickOff1") startRestart(state, "KickOff", 0, CENTER);
      else if (nextKick === "KickOff2") startRestart(state, "KickOff", 1, CENTER);
    }
    return true;
  }

  if (c.mode === "toTunnel") {
    moveToward(
      state,
      (idx) => ({
        x: clamp(TUNNEL_POS.x + ((idx % 5) - 2) * 1.2, 1, PITCH_LENGTH - 1),
        y: TUNNEL_POS.y,
      }),
      WALK_SPEED,
      dt
    );
    if (c.timer <= 0) choreos.delete(state.memoryKey);
    return true;
  }

  return false;
}
