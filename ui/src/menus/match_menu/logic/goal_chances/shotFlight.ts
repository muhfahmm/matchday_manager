/** Menggerakkan bola tembakan dan menerapkan hasilnya saat sampai. */
import type { MatchSimState, PlayerSimState } from "../simTypes";
import { PITCH_LENGTH, PITCH_WIDTH, attackDirection, distance, nextRandom, toDepth } from "../simMath";
import { judgeHandball } from "../rules_logic/fouls";
import { handleBoundary } from "../rules_logic/rulesEngine";
import { startRestart } from "../rules_logic/restarts";

const PARRY_CORNER_CHANCE = 0.3;
const PARRY_REBOUND_CHANCE = 0.25;
const CHANCE_SECONDS = 2.5;

function deflect(state: MatchSimState, by: PlayerSimState, speed: number): void {
  const back = -attackDirection(state.activeShot!.teamIndex);
  state.ball.vel = { x: back * speed, y: (nextRandom(state) - 0.5) * speed * 1.6 };
  state.chance = { source: "rebound", teamIndex: state.activeShot!.teamIndex, until: state.elapsedSeconds + CHANCE_SECONDS };
  state.lastTouchTeam = by.teamIndex;
  state.kickerId = by.id;
  state.kickerLockSeconds = 0.6;
}

export function moveShot(state: MatchSimState, dt: number): void {
  const shot = state.activeShot;
  if (!shot) return;
  const previous = state.ball.pos;
  const next = { x: previous.x + state.ball.vel.x * dt, y: previous.y + state.ball.vel.y * dt };
  if (toDepth(next.x, shot.teamIndex) < shot.stopDepth) {
    state.ball = { ...state.ball, pos: next };
    return;
  }
  const x = toDepth(shot.stopDepth, shot.teamIndex);
  const ratio = next.x === previous.x ? 1 : (x - previous.x) / (next.x - previous.x);
  state.ball = { ...state.ball, pos: { x, y: previous.y + (next.y - previous.y) * ratio } };

  if (shot.outcome === "goal" || shot.outcome === "miss") {
    // Sedikit melewati garis agar aturan gol/tendangan gawang berlaku
    state.ball.pos = { x: shot.teamIndex === 0 ? PITCH_LENGTH + 0.1 : -0.1, y: shot.target.y };
    state.activeShot = null;
    handleBoundary(state);
    return;
  }
  const defenders = state.players.filter((p) => p.teamIndex !== shot.teamIndex);
  const keeper = defenders.find((p) => p.role === "GK");
  if (shot.outcome === "woodwork") {
    const hit = keeper ?? defenders[0];
    if (hit) {
      deflect(state, hit, 14);
      state.lastTouchTeam = shot.teamIndex;
    }
  } else if (shot.outcome === "block") {
    const blocker = [...defenders].sort((a, b) => distance(a.pos, state.ball.pos) - distance(b.pos, state.ball.pos))[0];
    if (blocker && !judgeHandball(state, blocker)) deflect(state, blocker, 12);
  } else if (keeper) {
    state.events.push({ type: "save", teamIndex: keeper.teamIndex, playerId: keeper.id, at: { ...state.ball.pos } });
    const roll = nextRandom(state);
    if (roll < PARRY_CORNER_CHANCE) {
      const y = state.ball.pos.y < PITCH_WIDTH / 2 ? 0 : PITCH_WIDTH;
      startRestart(state, "CornerKick", shot.teamIndex, { x: toDepth(PITCH_LENGTH, shot.teamIndex), y });
    } else if (roll < PARRY_CORNER_CHANCE + PARRY_REBOUND_CHANCE) {
      deflect(state, keeper, 9);
    } else {
      state.ball = { pos: { ...keeper.pos }, vel: { x: 0, y: 0 }, ownerId: keeper.id };
      state.lastTouchTeam = keeper.teamIndex;
      state.holdSeconds = 1.5;
    }
  }
  state.activeShot = null;
}
