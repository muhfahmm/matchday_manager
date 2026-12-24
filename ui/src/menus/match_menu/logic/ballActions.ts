import type { MatchEventType, MatchSimState, PlayerSimState, TeamIndex, TeamTactics, Vec2 } from "./simTypes";
import {
  CENTER, GOAL_BOTTOM_Y, GOAL_TOP_Y, PITCH_LENGTH, PITCH_WIDTH,
  attackDirection, clamp, distance, distanceToSegment, goalCenter, isInsidePenaltyBox, nextRandom, toDepth,
} from "./simMath";
import { offsideDepth } from "./teamShape";

const PASS_SPEED = 20;
const SHOT_SPEED = 28;
const BALL_FRICTION = 0.6;
const CONTROL_RADIUS = 0.7;
// Bola baru ditendang belum bisa dikuasai, agar tidak dipotong lawan yang menempel
const LAUNCH_SECONDS = 0.25;
const KICKER_LOCK_SECONDS = 0.6;
const TACKLE_RADIUS = 1.6;
const TACKLE_CHANCE_PER_SECOND = 0.5;
const SAVE_CHANCE = 0.3;
const CLOSE_SHOT_RATE = 16;
const LONG_SHOT_RATE = 9;
const KEEPER_REACH = 2.8;

function emit(state: MatchSimState, type: MatchEventType, player: PlayerSimState): void {
  state.events.push({ type, teamIndex: player.teamIndex, playerId: player.id, at: { ...state.ball.pos } });
}

function takeControl(state: MatchSimState, player: PlayerSimState, holdSeconds: number): void {
  state.ball = { pos: { ...player.pos }, vel: { x: 0, y: 0 }, ownerId: player.id };
  state.holdSeconds = holdSeconds;
  state.passTargetId = null;
}

function kick(state: MatchSimState, kicker: PlayerSimState, target: Vec2, speed: number, error: number): void {
  const aimX = target.x + (nextRandom(state) - 0.5) * error;
  const aimY = target.y + (nextRandom(state) - 0.5) * error;
  const length = Math.max(0.1, Math.hypot(aimX - kicker.pos.x, aimY - kicker.pos.y));
  state.ball = {
    pos: { ...kicker.pos },
    vel: { x: ((aimX - kicker.pos.x) / length) * speed, y: ((aimY - kicker.pos.y) / length) * speed },
    ownerId: null,
  };
  state.passTargetId = null;
  state.kickerId = kicker.id;
  state.kickerLockSeconds = KICKER_LOCK_SECONDS;
}

/** Nilai operan: ruang penerima, keamanan jalur, dan kemajuan ke depan. */
function findPassTarget(state: MatchSimState, carrier: PlayerSimState): { player: PlayerSimState; score: number } | null {
  const opponents = state.players.filter((p) => p.teamIndex !== carrier.teamIndex);
  const offsideLimit = offsideDepth(state, carrier.teamIndex);
  let best: { player: PlayerSimState; score: number } | null = null;
  for (const mate of state.players) {
    if (mate.teamIndex !== carrier.teamIndex || mate.id === carrier.id) continue;
    const length = distance(carrier.pos, mate.pos);
    if (length < 5 || length > 40 || toDepth(mate.pos.x, carrier.teamIndex) > offsideLimit) continue;
    const space = Math.min(...opponents.map((o) => distance(o.pos, mate.pos)));
    const lane = Math.min(...opponents.map((o) => distanceToSegment(o.pos, carrier.pos, mate.pos)));
    const progress = (mate.pos.x - carrier.pos.x) * attackDirection(carrier.teamIndex);
    const score = Math.min(space, 10) + Math.min(lane, 6) * 1.5 + progress * 0.8 - length * 0.1;
    if (!best || score > best.score) best = { player: mate, score };
  }
  return best;
}

function attemptTackle(state: MatchSimState, carrier: PlayerSimState, dt: number, hold: number): boolean {
  // Sentuhan pertama dilindungi agar penguasaan tidak bolak-balik setiap tick
  if (state.holdSeconds > Math.max(0, hold - 0.3)) return false;
  const tackler = state.players.find(
    (p) => p.teamIndex !== carrier.teamIndex && distance(p.pos, carrier.pos) < TACKLE_RADIUS
  );
  if (!tackler || nextRandom(state) >= TACKLE_CHANCE_PER_SECOND * dt) return false;
  takeControl(state, tackler, 0.6);
  emit(state, "tackle", tackler);
  return true;
}

export function actWithBall(state: MatchSimState, carrier: PlayerSimState, dt: number, tactics: TeamTactics): void {
  state.ball.pos = {
    x: clamp(carrier.pos.x + attackDirection(carrier.teamIndex) * 0.8, 0, PITCH_LENGTH),
    y: carrier.pos.y,
  };
  if (attemptTackle(state, carrier, dt, tactics.holdSeconds) || state.holdSeconds > 0) return;

  const goal = goalCenter(carrier.teamIndex);
  const range = distance(carrier.pos, goal);
  if (range < tactics.shootingRange && nextRandom(state) < dt * (range < 16 ? CLOSE_SHOT_RATE : LONG_SHOT_RATE)) {
    const corner = { x: goal.x, y: CENTER.y + (nextRandom(state) - 0.5) * 7 };
    kick(state, carrier, corner, SHOT_SPEED, tactics.passError + range * 0.08);
    emit(state, "shot", carrier);
    return;
  }

  const isPressed = state.players.some(
    (p) => p.teamIndex !== carrier.teamIndex && distance(p.pos, carrier.pos) < 4
  );
  if (nextRandom(state) >= dt * (isPressed ? 3 : 0.8)) return;
  const option = findPassTarget(state, carrier);
  if (!option) return;
  const lead = { x: option.player.pos.x + option.player.vel.x * 0.5, y: option.player.pos.y + option.player.vel.y * 0.5 };
  const speed = clamp(distance(carrier.pos, lead) * BALL_FRICTION + 8, 9, PASS_SPEED);
  kick(state, carrier, lead, speed, tactics.passError);
  state.passTargetId = option.player.id;
  emit(state, "pass", carrier);
}

/** Posisi semua pemain saat kickoff; tim yang kebobolan memulai. */
export function resetForKickoff(state: MatchSimState, team: TeamIndex): void {
  state.players = state.players.map((p) => ({ ...p, pos: { ...p.basePos }, vel: { x: 0, y: 0 } }));
  const taker = state.players
    .filter((p) => p.teamIndex === team && p.role !== "GK")
    .sort((a, b) => distance(a.basePos, CENTER) - distance(b.basePos, CENTER))[0];
  if (!taker) return;
  state.players = state.players.map((p) => (p.id === taker.id ? { ...p, pos: { ...CENTER } } : p));
  state.ball = { pos: { ...CENTER }, vel: { x: 0, y: 0 }, ownerId: taker.id };
  state.holdSeconds = 1;
  state.kickerId = null;
  state.passTargetId = null;
}

/** Bola keluar: diberikan ke pemain lawan terdekat (lemparan, sepak pojok, gawang disederhanakan). */
function restartFromOut(state: MatchSimState, team: TeamIndex): void {
  const spot = { x: clamp(state.ball.pos.x, 1, PITCH_LENGTH - 1), y: clamp(state.ball.pos.y, 1, PITCH_WIDTH - 1) };
  const taker = state.players
    .filter((p) => p.teamIndex === team)
    .sort((a, b) => distance(a.pos, spot) - distance(b.pos, spot))[0];
  if (!taker) return;
  const placed = { ...taker, pos: spot, vel: { x: 0, y: 0 } };
  state.players = state.players.map((p) => (p.id === taker.id ? placed : p));
  takeControl(state, placed, 1);
  emit(state, "restart", placed);
}

function handleGoalLine(state: MatchSimState, lastTeam: TeamIndex): boolean {
  const { x, y } = state.ball.pos;
  if (x > 0 && x < PITCH_LENGTH && y > 0 && y < PITCH_WIDTH) return false;
  const isGoalMouth = (x <= 0 || x >= PITCH_LENGTH) && y >= GOAL_TOP_Y && y <= GOAL_BOTTOM_Y;
  if (!isGoalMouth) {
    restartFromOut(state, lastTeam === 0 ? 1 : 0);
    return true;
  }
  const scoringTeam: TeamIndex = x >= PITCH_LENGTH ? 0 : 1;
  if (scoringTeam === 0) state.homeScore += 1;
  else state.awayScore += 1;
  const scorer = state.players.find((p) => p.id === state.kickerId);
  if (scorer) emit(state, "goal", scorer);
  resetForKickoff(state, scoringTeam === 0 ? 1 : 0);
  return true;
}

/** Kiper hanya punya satu kesempatan menepis tiap tembakan. */
function attemptSave(state: MatchSimState, previous: Vec2): boolean {
  if (Math.hypot(state.ball.vel.x, state.ball.vel.y) < 18) return false;
  const kickerTeam = state.players.find((p) => p.id === state.kickerId)?.teamIndex;
  const keeper = state.players.find(
    (p) => p.role === "GK" && p.teamIndex !== kickerTeam &&
      distanceToSegment(p.pos, previous, state.ball.pos) < KEEPER_REACH &&
      isInsidePenaltyBox(state.ball.pos, p.teamIndex)
  );
  if (!keeper) return false;
  if (nextRandom(state) >= SAVE_CHANCE) {
    state.kickerLockSeconds = 2;
    return false;
  }
  takeControl(state, keeper, 1.5);
  emit(state, "save", keeper);
  return true;
}

export function moveLooseBall(state: MatchSimState, dt: number, tactics: [TeamTactics, TeamTactics]): void {
  const previous = state.ball.pos;
  const decay = Math.max(0, 1 - BALL_FRICTION * dt);
  state.ball = {
    ...state.ball,
    pos: { x: previous.x + state.ball.vel.x * dt, y: previous.y + state.ball.vel.y * dt },
    vel: { x: state.ball.vel.x * decay, y: state.ball.vel.y * decay },
  };
  const lastTeam = state.players.find((p) => p.id === state.kickerId)?.teamIndex ?? 0;
  if (attemptSave(state, previous) || handleGoalLine(state, lastTeam)) return;
  if (state.kickerLockSeconds > KICKER_LOCK_SECONDS - LAUNCH_SECONDS) return;

  const isFastShot = Math.hypot(state.ball.vel.x, state.ball.vel.y) > 22;
  const receiver = state.players
    .filter(
      (p) =>
        !(p.id === state.kickerId && state.kickerLockSeconds > 0) &&
        !(isFastShot && p.role === "GK") &&
        !(p.role === "GK" && !isInsidePenaltyBox(state.ball.pos, p.teamIndex))
    )
    .map((p) => ({ player: p, gap: distanceToSegment(p.pos, previous, state.ball.pos) }))
    .filter((entry) => entry.gap < (isFastShot ? 0.6 : CONTROL_RADIUS))
    .sort((a, b) => a.gap - b.gap)[0]?.player;
  if (!receiver) return;
  takeControl(state, receiver, tactics[receiver.teamIndex].holdSeconds);
  if (receiver.teamIndex !== lastTeam) emit(state, "interception", receiver);
}