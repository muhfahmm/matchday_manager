import type { MatchSimState, PlayerSimState, TeamIndex, Vec2 } from "../simTypes";
import { CENTER, PITCH_LENGTH, PITCH_WIDTH, attackDirection, clamp, distance, nextRandom, toDepth } from "../simMath";
import type { CornerRoutine, SetPieceKind } from "./ruleTypes";

const RESTART_DELAY: Record<SetPieceKind, number> = {
  KickOff: 0.8, ThrowIn: 1.0, GoalKick: 1.2, CornerKick: 2.4, FreeKick: 1.8, IndirectFreeKick: 1.5, Penalty: 2.4, DroppedBall: 1.0,
};
const JOG_SPEED = 5.2;
const TAKER_JOG_SPEED = 6.5;
const CELEBRATION_SECONDS = 2.0;
const setupTargets = new WeakMap<object, Map<string, Vec2>>();

interface GoalCelebration {
  team: TeamIndex;
  scorerId: string;
  corner: Vec2;
  timer: number;
}
const celebrations = new WeakMap<object, GoalCelebration>();

/** Mulai selebrasi gol 2 detik menuju sudut lapangan (corner flag) sebelum kick-off. */
export function startGoalCelebration(
  state: MatchSimState,
  team: TeamIndex,
  scorerId: string,
  goalPos: Vec2
): void {
  const corner: Vec2 = {
    x: team === 0 ? PITCH_LENGTH - 2.5 : 2.5,
    y: goalPos.y < CENTER.y ? 2.5 : PITCH_WIDTH - 2.5,
  };
  celebrations.set(state.memoryKey, { team, scorerId, corner, timer: CELEBRATION_SECONDS });
  state.ball = { ...state.ball, vel: { x: 0, y: 0 }, ownerId: null };
  state.passTargetId = null;
}

/** Jalankan animasi selebrasi gol; otomatis memulai KickOff setelah 2 detik selesai. */
export function stepGoalCelebration(state: MatchSimState, dt: number): boolean {
  const celeb = celebrations.get(state.memoryKey);
  if (!celeb) return false;
  celeb.timer -= dt;
  if (celeb.timer <= 0) {
    celebrations.delete(state.memoryKey);
    startRestart(state, "KickOff", opponentOf(celeb.team), CENTER);
    return true;
  }

  const celebrators = state.players
    .filter((p) => p.teamIndex === celeb.team && p.role !== "GK" && p.id !== celeb.scorerId)
    .sort((a, b) => distance(a.pos, celeb.corner) - distance(b.pos, celeb.corner))
    .slice(0, 4)
    .map((p) => p.id);

  state.players = state.players.map((player) => {
    const isScorer = player.id === celeb.scorerId;
    const mateIdx = celebrators.indexOf(player.id);
    if (!isScorer && mateIdx === -1) {
      return { ...player, vel: { x: 0, y: 0 } };
    }
    const target: Vec2 = isScorer
      ? celeb.corner
      : {
          x: clamp(celeb.corner.x + (celeb.team === 0 ? -2.2 : 2.2) * (1 + (mateIdx % 2) * 0.6), 1, PITCH_LENGTH - 1),
          y: clamp(celeb.corner.y + (celeb.corner.y < CENTER.y ? 1 : -1) * (1.5 + mateIdx * 1.1), 1, PITCH_WIDTH - 1),
        };
    const dx = target.x - player.pos.x;
    const dy = target.y - player.pos.y;
    const gap = Math.hypot(dx, dy);
    if (gap <= 0.3) return { ...player, vel: { x: 0, y: 0 } };
    const speed = Math.min(isScorer ? 7.2 : 6.2, gap / Math.max(dt, 0.05));
    const vx = (dx / gap) * speed;
    const vy = (dy / gap) * speed;
    return {
      ...player,
      pos: {
        x: clamp(player.pos.x + vx * dt, 0.5, PITCH_LENGTH - 0.5),
        y: clamp(player.pos.y + vy * dt, 0.5, PITCH_WIDTH - 0.5),
      },
      vel: { x: vx, y: vy },
    };
  });
  return true;
}

export const clearRestartSetup = (matchKey: object): void => {
  setupTargets.delete(matchKey);
};

/** Menggerakkan pemain secara natural (jogging) menuju posisi set-piece tanpa teleport. */
export function stepRestartSetup(state: MatchSimState, dt: number): boolean {
  const targets = setupTargets.get(state.memoryKey);
  if (!targets) return true;
  const takerId = state.rules.restart?.takerId;
  let arrivedCount = 0;
  let takerReady = true;

  state.players = state.players.map((player) => {
    const target = targets.get(player.id);
    if (!target) {
      arrivedCount++;
      return { ...player, vel: { x: 0, y: 0 } };
    }
    const dx = target.x - player.pos.x;
    const dy = target.y - player.pos.y;
    const gap = Math.hypot(dx, dy);
    const isTaker = player.id === takerId;
    if (gap <= 1.5) arrivedCount++;
    if (isTaker && gap > 0.8) takerReady = false;
    if (gap <= 0.15) {
      return { ...player, pos: { ...target }, vel: { x: 0, y: 0 } };
    }
    const maxSpeed = isTaker ? TAKER_JOG_SPEED : JOG_SPEED;
    const speed = Math.min(maxSpeed, gap / Math.max(dt, 0.05));
    const vx = (dx / gap) * speed;
    const vy = (dy / gap) * speed;
    return {
      ...player,
      pos: {
        x: clamp(player.pos.x + vx * dt, 0.5, PITCH_LENGTH - 0.5),
        y: clamp(player.pos.y + vy * dt, 0.5, PITCH_WIDTH - 0.5),
      },
      vel: { x: vx, y: vy },
    };
  });

  const ratio = arrivedCount / Math.max(1, state.players.length);
  return takerReady && ratio >= 0.85;
}
const OPPONENT_DISTANCE = 9.15;
const BOX_DEPTH = 16.5;
const BOX_TOP = 13.84;
const BOX_BOTTOM = 54.16;
const CORNER_ROUTINES: CornerRoutine[] = ["NearPost", "FarPost", "Short", "EdgeOfBox"];

export const opponentOf = (team: TeamIndex): TeamIndex => (team === 0 ? 1 : 0);

/** Apakah titik berada di kotak penalti milik tim bertahan. */
export const isInPenaltyBox = (point: Vec2, defendingTeam: TeamIndex) =>
  toDepth(point.x, defendingTeam) <= BOX_DEPTH && point.y >= BOX_TOP && point.y <= BOX_BOTTOM;

export const penaltySpot = (attackingTeam: TeamIndex): Vec2 => ({
  x: attackingTeam === 0 ? PITCH_LENGTH - 11 : 11,
  y: CENTER.y,
});

function chooseTaker(state: MatchSimState, kind: SetPieceKind, team: TeamIndex, spot: Vec2): PlayerSimState | undefined {
  const squad = state.players.filter((p) => p.teamIndex === team);
  if (kind === "GoalKick") return squad.find((p) => p.role === "GK") ?? squad[0];
  const outfield = squad.filter((p) => p.role !== "GK");
  if (kind === "Penalty") {
    const skill = (p: PlayerSimState) => state.rules.attributes[p.id]?.penaltyTaking ?? (p.role === "FW" ? 12 : 10);
    return [...outfield].sort((a, b) => skill(b) - skill(a))[0];
  }
  return [...outfield].sort((a, b) => distance(a.pos, spot) - distance(b.pos, spot))[0];
}

/** Mengunci posisi awal sesuai jenis bola mati. */
function arrange(state: MatchSimState, kind: SetPieceKind, team: TeamIndex, spot: Vec2, takerId: string): void {
  let boxSlot = 0;
  if (kind === "KickOff") {
    setupTargets.delete(state.memoryKey);
    state.players = state.players.map((player) => {
      const still = { x: 0, y: 0 };
      if (player.id === takerId) return { ...player, vel: still, pos: { ...spot } };
      let pos = { ...player.basePos };
      const gap = distance(pos, spot);
      // Lawan wajib berada di luar lingkaran tengah
      if (player.teamIndex !== team && gap < OPPONENT_DISTANCE) {
        const dx = gap > 0 ? (pos.x - spot.x) / gap : attackDirection(team);
        const dy = gap > 0 ? (pos.y - spot.y) / gap : 0;
        pos = { x: spot.x + dx * OPPONENT_DISTANCE, y: spot.y + dy * OPPONENT_DISTANCE };
      }
      return { ...player, vel: still, pos };
    });
    return;
  }

  const targets = new Map<string, Vec2>();
  const defending = opponentOf(team);
  const ballDepthForTeam = toDepth(spot.x, team);
  const isDirectFkZone =
    (kind === "FreeKick" || kind === "IndirectFreeKick") && ballDepthForTeam > 68;

  // Outlet dekat untuk Throw-In (2 rekan terdekat mendekat memberi opsi lemparan)
  const throwOutlets =
    kind === "ThrowIn"
      ? state.players
          .filter((p) => p.teamIndex === team && p.id !== takerId && p.role !== "GK")
          .sort((a, b) => distance(a.pos, spot) - distance(b.pos, spot))
          .slice(0, 2)
          .map((p) => p.id)
      : [];

  // Pagar betis (wall) 2-3 pemain untuk FreeKick berbahaya
  const wallIds = isDirectFkZone
    ? state.players
        .filter((p) => p.teamIndex === defending && p.role !== "GK")
        .sort((a, b) => distance(a.pos, spot) - distance(b.pos, spot))
        .slice(0, 3)
        .map((p) => p.id)
    : [];

  let cbSplitIdx = 0;
  let penArcIdx = 0;
  for (const player of state.players) {
    if (player.id === takerId) {
      targets.set(player.id, { ...spot });
      continue;
    }

    const isAttacking = player.teamIndex === team;
    let pos: Vec2;

    if (player.role === "GK") {
      pos = { x: toDepth(player.teamIndex === defending ? 1.5 : 4, player.teamIndex), y: CENTER.y };
    } else if (kind === "Penalty") {
      penArcIdx += 1;
      const spreadY = 14 + ((penArcIdx * 5.5) % 40);
      pos = { x: toDepth(20 + (penArcIdx % 3) * 1.6, defending), y: clamp(spreadY, 8, PITCH_WIDTH - 8) };
    } else if (kind === "CornerKick") {
      const isRunner = player.role === "FW" || player.role === "MF" || !isAttacking;
      if (isRunner && boxSlot < 12) {
        boxSlot += 1;
        pos = { x: toDepth(5 + (boxSlot % 4) * 2.8, defending), y: 20 + ((boxSlot * 7) % 28) };
      } else {
        // Rest defence menjaga setengah lapangan
        pos = { x: toDepth(46, team), y: clamp(player.basePos.y, 12, PITCH_WIDTH - 12) };
      }
    } else if (kind === "GoalKick") {
      if (isAttacking) {
        if (player.role === "DF") {
          const isCb = Math.abs(player.basePos.y - CENTER.y) <= 14;
          if (isCb) {
            cbSplitIdx += 1;
            pos = { x: toDepth(14, team), y: cbSplitIdx === 1 ? 21 : 47 };
          } else {
            pos = { x: toDepth(28, team), y: player.basePos.y < CENTER.y ? 8 : PITCH_WIDTH - 8 };
          }
        } else {
          const baseDepth = toDepth(player.basePos.x, team);
          pos = { x: toDepth(clamp(baseDepth + 12, 26, 68), team), y: player.basePos.y };
        }
      } else {
        // Lawan wajib mundur keluar kotak penalti & menata blok
        const baseDepth = toDepth(player.basePos.x, defending);
        pos = { x: toDepth(clamp(baseDepth + 14, 24, 72), defending), y: player.basePos.y };
      }
    } else if (kind === "ThrowIn") {
      const outletIdx = throwOutlets.indexOf(player.id);
      if (outletIdx !== -1) {
        const inwardY = spot.y < CENTER.y ? spot.y + 8 + outletIdx * 3 : spot.y - 8 - outletIdx * 3;
        const shiftX = (outletIdx === 0 ? 5 : -4) * attackDirection(team);
        pos = { x: clamp(spot.x + shiftX, 4, PITCH_LENGTH - 4), y: clamp(inwardY, 4, PITCH_WIDTH - 4) };
      } else {
        // Semua pemain lain bergeser mengikuti posisi bola di garis samping
        const baseDepth = toDepth(player.basePos.x, player.teamIndex);
        const targetDepth = clamp(
          baseDepth * 0.6 + toDepth(spot.x, player.teamIndex) * 0.4 + (isAttacking ? 5 : -4),
          14,
          86
        );
        const shiftedY = clamp(player.basePos.y * 0.7 + spot.y * 0.3, 4, PITCH_WIDTH - 4);
        pos = { x: toDepth(targetDepth, player.teamIndex), y: shiftedY };
      }
    } else {
      // FreeKick, IndirectFreeKick, DroppedBall: semua pemain bergeser menata bentuk
      const wallIdx = wallIds.indexOf(player.id);
      if (wallIdx !== -1) {
        const goalX = toDepth(0, defending);
        const dx = goalX - spot.x;
        const dy = CENTER.y - spot.y;
        const distToGoal = Math.max(1, Math.hypot(dx, dy));
        const wx = spot.x + (dx / distToGoal) * OPPONENT_DISTANCE;
        const wy = spot.y + (dy / distToGoal) * OPPONENT_DISTANCE + (wallIdx - 1) * 1.3;
        pos = { x: clamp(wx, 2, PITCH_LENGTH - 2), y: clamp(wy, 4, PITCH_WIDTH - 4) };
      } else {
        const baseDepth = toDepth(player.basePos.x, player.teamIndex);
        const ballD = toDepth(spot.x, player.teamIndex);
        const shift = isAttacking ? Math.max(0, ballD - 35) * 0.45 : (ballD - 50) * 0.4 - 6;
        pos = {
          x: toDepth(clamp(baseDepth + shift, 12, isAttacking ? 88 : 78), player.teamIndex),
          y: clamp(player.basePos.y * 0.78 + spot.y * 0.22, 4, PITCH_WIDTH - 4),
        };
      }
    }

    if (!isAttacking && kind !== "CornerKick" && kind !== "Penalty") {
      const gap = distance(pos, spot);
      const required = kind === "ThrowIn" ? 2.5 : OPPONENT_DISTANCE;
      if (gap < required) {
        const dx = gap > 0 ? (pos.x - spot.x) / gap : attackDirection(team);
        const dy = gap > 0 ? (pos.y - spot.y) / gap : 0;
        pos = {
          x: clamp(spot.x + dx * required, 1, PITCH_LENGTH - 1),
          y: clamp(spot.y + dy * required, 1, PITCH_WIDTH - 1),
        };
      }
    }
    targets.set(player.id, pos);
  }
  setupTargets.set(state.memoryKey, targets);
}

export function startRestart(state: MatchSimState, kind: SetPieceKind, team: TeamIndex, spot: Vec2): void {
  const safeSpot = { x: clamp(spot.x, 0, PITCH_LENGTH), y: clamp(spot.y, 0, PITCH_WIDTH) };
  // IFAB Modern Dropped Ball: di dalam kotak penalti otomatis diberikan ke kiper bertahan
  let activeTeam = team;
  let taker: PlayerSimState | undefined;
  if (kind === "DroppedBall" && safeSpot.y >= BOX_TOP && safeSpot.y <= BOX_BOTTOM) {
    if (safeSpot.x <= BOX_DEPTH) {
      activeTeam = 0;
      taker = state.players.find((p) => p.teamIndex === 0 && p.role === "GK");
    } else if (safeSpot.x >= PITCH_LENGTH - BOX_DEPTH) {
      activeTeam = 1;
      taker = state.players.find((p) => p.teamIndex === 1 && p.role === "GK");
    }
  }
  taker ??= chooseTaker(state, kind, activeTeam, safeSpot);
  if (!taker) return;
  const routine = kind === "CornerKick" ? CORNER_ROUTINES[Math.floor(nextRandom(state) * CORNER_ROUTINES.length)] : undefined;
  arrange(state, kind, activeTeam, safeSpot, taker.id);
  state.ball = { pos: { ...safeSpot }, vel: { x: 0, y: 0 }, ownerId: null };
  state.passTargetId = null;
  state.kickerId = null;
  state.rules.stoppageId += 1;
  // Tinjauan VAR yang sedang berjalan tidak boleh tertimpa
  state.rules.phase = state.rules.varCheck ? "VarReview" : "SetPiece";
  state.rules.pendingOffside = null;
  state.rules.advantage = null;
  state.rules.restart = { kind, teamIndex: activeTeam, spot: safeSpot, takerId: taker.id, timer: RESTART_DELAY[kind], routine };
  state.events.push({ type: "restart", kind, spot: safeSpot, takerId: taker.id, routine });
}

export function cornerTarget(team: TeamIndex, routine: CornerRoutine, spot: Vec2): Vec2 {
  const defending = opponentOf(team);
  const isTop = spot.y < CENTER.y;
  if (routine === "Short") return { x: toDepth(6, defending), y: isTop ? 8 : 60 };
  if (routine === "EdgeOfBox") return { x: toDepth(18, defending), y: CENTER.y };
  const nearY = isTop ? 30 : 38;
  const farY = isTop ? 39 : 29;
  return { x: toDepth(6, defending), y: routine === "NearPost" ? nearY : farY };
}