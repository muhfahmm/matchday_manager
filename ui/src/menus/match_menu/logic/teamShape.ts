import type { MatchSimState, PlayerSimState, TeamIndex, TeamTactics, Vec2 } from "./simTypes";
import { CENTER, PITCH_LENGTH, PITCH_WIDTH, attackDirection, clamp, distance, goalCenter, toDepth } from "./simMath";

const TEAMMATE_SPACING = 3.5;
// Lawan boleh lebih rapat agar pressing dan tekel bisa terjadi
const OPPONENT_SPACING = 1.2;
const RUN_SPEED = 6.5;
const SPRINT_SPEED = 8;
const ARRIVE_RADIUS = 3;

/** Kedalaman bek terakhir kedua lawan (atau posisi bola) = batas offside penyerang. */
export function offsideDepth(state: MatchSimState, attackingTeam: TeamIndex): number {
  const depths = state.players
    .filter((p) => p.teamIndex !== attackingTeam)
    .map((p) => toDepth(p.pos.x, attackingTeam))
    .sort((a, b) => b - a);
  return Math.max(depths[1] ?? PITCH_LENGTH, toDepth(state.ball.pos.x, attackingTeam), PITCH_LENGTH / 2);
}

/** Posisi formasi yang ikut bergeser bersama bola, sehingga tiap lini bergerak serentak. */
function formationTarget(state: MatchSimState, player: PlayerSimState, tactics: TeamTactics, hasBall: boolean): Vec2 {
  const team = player.teamIndex;
  const ballDepth = toDepth(state.ball.pos.x, team);
  const baseDepth = toDepth(player.basePos.x, team);
  const push = hasBall ? 19 : 0;
  const depth = baseDepth + (ballDepth - CENTER.x) * 0.62 + push + tactics.lineShift;
  const width = (hasBall ? 1.1 : 0.75) * tactics.widthScale;
  const lateral = CENTER.y + (player.basePos.y - CENTER.y) * width + (state.ball.pos.y - CENTER.y) * 0.3;
  const limit = hasBall && player.role === "FW" ? offsideDepth(state, team) - 0.5 : PITCH_LENGTH - 8;
  return { x: toDepth(clamp(depth, 6, limit), team), y: clamp(lateral, 2, PITCH_WIDTH - 2) };
}

function goalkeeperTarget(state: MatchSimState, keeper: PlayerSimState): Vec2 {
  const depth = clamp(toDepth(state.ball.pos.x, keeper.teamIndex) * 0.12, 1.5, 12);
  const lateral = CENTER.y + (state.ball.pos.y - CENTER.y) * 0.25;
  return { x: toDepth(depth, keeper.teamIndex), y: lateral };
}

/** Dua rekan terdekat membentuk segitiga dukungan di depan kiri dan kanan pembawa bola. */
function addSupportRuns(state: MatchSimState, carrier: PlayerSimState, targets: Map<string, Vec2>): void {
  const supporters = state.players
    .filter((p) => p.teamIndex === carrier.teamIndex && p.id !== carrier.id && p.role !== "GK")
    .sort((a, b) => distance(a.pos, carrier.pos) - distance(b.pos, carrier.pos))
    .slice(0, 2)
    .sort((a, b) => a.pos.y - b.pos.y);
  supporters.forEach((player, index) => {
    targets.set(player.id, {
      x: clamp(carrier.pos.x + attackDirection(carrier.teamIndex) * 7, 3, PITCH_LENGTH - 3),
      y: clamp(carrier.pos.y + (index === 0 ? -11 : 11), 2, PITCH_WIDTH - 2),
    });
  });
}

/** Pemain pertama menekan bola, pemain berikutnya menutup jalur ke gawang. */
function addPressing(state: MatchSimState, team: TeamIndex, tactics: TeamTactics, targets: Map<string, Vec2>): void {
  const ownGoal = goalCenter(team === 0 ? 1 : 0);
  const chasers = state.players
    .filter((p) => p.teamIndex === team && p.role !== "GK")
    .sort((a, b) => distance(a.pos, state.ball.pos) - distance(b.pos, state.ball.pos))
    .slice(0, tactics.pressers);
  chasers.forEach((player, index) => {
    const cover = index * 0.14;
    targets.set(player.id, {
      x: state.ball.pos.x + (ownGoal.x - state.ball.pos.x) * cover,
      y: state.ball.pos.y + (ownGoal.y - state.ball.pos.y) * cover,
    });
  });
}

function buildTargets(state: MatchSimState, tactics: [TeamTactics, TeamTactics]): Map<string, Vec2> {
  const owner = state.players.find((p) => p.id === state.ball.ownerId);
  const targets = new Map<string, Vec2>();
  for (const player of state.players) {
    const hasBall = owner?.teamIndex === player.teamIndex;
    targets.set(
      player.id,
      player.role === "GK"
        ? goalkeeperTarget(state, player)
        : formationTarget(state, player, tactics[player.teamIndex], hasBall)
    );
  }
  if (!owner) {
    addPressing(state, 0, { ...tactics[0], pressers: 1 }, targets);
    addPressing(state, 1, { ...tactics[1], pressers: 1 }, targets);
    if (state.passTargetId) {
      targets.set(state.passTargetId, {
        x: state.ball.pos.x + state.ball.vel.x * 0.5,
        y: state.ball.pos.y + state.ball.vel.y * 0.5,
      });
    }
    return targets;
  }
  addSupportRuns(state, owner, targets);
  const defending: TeamIndex = owner.teamIndex === 0 ? 1 : 0;
  addPressing(state, defending, tactics[defending], targets);
  targets.set(owner.id, {
    x: toDepth(PITCH_LENGTH - 6, owner.teamIndex),
    y: owner.pos.y + (CENTER.y - owner.pos.y) * 0.4,
  });
  return targets;
}

function separation(player: PlayerSimState, players: PlayerSimState[]): Vec2 {
  const push = { x: 0, y: 0 };
  for (const other of players) {
    const gap = distance(player.pos, other.pos);
    const spacing = other.teamIndex === player.teamIndex ? TEAMMATE_SPACING : OPPONENT_SPACING;
    if (other.id === player.id || gap >= spacing || gap === 0) continue;
    const strength = (spacing - gap) / spacing;
    push.x += ((player.pos.x - other.pos.x) / gap) * strength * 4;
    push.y += ((player.pos.y - other.pos.y) / gap) * strength * 4;
  }
  return push;
}

export function movePlayers(state: MatchSimState, dt: number, tactics: [TeamTactics, TeamTactics]): void {
  const targets = buildTargets(state, tactics);
  const snapshot = state.players;
  state.players = snapshot.map((player) => {
    const target = targets.get(player.id) ?? player.basePos;
    const gap = distance(player.pos, target);
    const isCarrier = player.id === state.ball.ownerId;
    const topSpeed = isCarrier ? RUN_SPEED * 1.3 : gap > 10 ? SPRINT_SPEED : RUN_SPEED;
    const speed = topSpeed * Math.min(1, gap / ARRIVE_RADIUS);
    const push = separation(player, snapshot);
    const desiredX = gap > 0 ? ((target.x - player.pos.x) / gap) * speed + push.x : push.x;
    const desiredY = gap > 0 ? ((target.y - player.pos.y) / gap) * speed + push.y : push.y;
    // Perubahan arah bertahap agar gerakan punya momentum
    const blend = Math.min(1, dt * 5);
    const vel = {
      x: player.vel.x + (desiredX - player.vel.x) * blend,
      y: player.vel.y + (desiredY - player.vel.y) * blend,
    };
    const pos = {
      x: clamp(player.pos.x + vel.x * dt, 0.5, PITCH_LENGTH - 0.5),
      y: clamp(player.pos.y + vel.y * dt, 0.5, PITCH_WIDTH - 0.5),
    };
    return { ...player, pos, vel };
  });
}