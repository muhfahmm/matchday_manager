import type { MatchSimState, PlayerSimState, TeamIndex, Vec2 } from "../simTypes";
import { CENTER, PITCH_LENGTH, PITCH_WIDTH, attackDirection, clamp, distance, nextRandom, toDepth } from "../simMath";
import type { CornerRoutine, SetPieceKind } from "./ruleTypes";

const RESTART_DELAY: Record<SetPieceKind, number> = {
  KickOff: 0.8, ThrowIn: 0.3, GoalKick: 0.4, CornerKick: 0.8, FreeKick: 0.6, IndirectFreeKick: 0.5, Penalty: 1.5,
};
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
  state.players = state.players.map((player) => {
    const still = { x: 0, y: 0 };
    if (kind === "KickOff") {
      return { ...player, vel: still, pos: player.id === takerId ? { ...spot } : { ...player.basePos } };
    }
    if (player.id === takerId) return { ...player, vel: still, pos: { ...spot } };
    let pos = player.pos;
    if (kind === "Penalty") {
      const defending = opponentOf(team);
      if (player.role === "GK" && player.teamIndex === defending) {
        pos = { x: toDepth(0.5, defending), y: CENTER.y };
      } else if (toDepth(pos.x, defending) < 20) {
        pos = { x: toDepth(20, defending), y: pos.y };
      }
    } else if (kind === "CornerKick" && player.role !== "GK") {
      const isRunner = player.role === "FW" || player.role === "MF" || player.teamIndex !== team;
      if (isRunner && boxSlot < 12) {
        boxSlot += 1;
        const defending = opponentOf(team);
        pos = { x: toDepth(5 + (boxSlot % 4) * 2.5, defending), y: 24 + ((boxSlot * 7) % 20) };
      }
    }
    if (player.teamIndex !== team && kind !== "CornerKick" && kind !== "Penalty") {
      const gap = distance(pos, spot);
      const required = kind === "ThrowIn" ? 2 : OPPONENT_DISTANCE;
      if (gap < required) {
        const dx = gap > 0 ? (pos.x - spot.x) / gap : attackDirection(team);
        const dy = gap > 0 ? (pos.y - spot.y) / gap : 0;
        pos = {
          x: clamp(spot.x + dx * required, 0.5, PITCH_LENGTH - 0.5),
          y: clamp(spot.y + dy * required, 0.5, PITCH_WIDTH - 0.5),
        };
      }
    }
    return { ...player, vel: still, pos };
  });
}

export function startRestart(state: MatchSimState, kind: SetPieceKind, team: TeamIndex, spot: Vec2): void {
  const safeSpot = { x: clamp(spot.x, 0, PITCH_LENGTH), y: clamp(spot.y, 0, PITCH_WIDTH) };
  const taker = chooseTaker(state, kind, team, safeSpot);
  if (!taker) return;
  const routine = kind === "CornerKick" ? CORNER_ROUTINES[Math.floor(nextRandom(state) * CORNER_ROUTINES.length)] : undefined;
  arrange(state, kind, team, safeSpot, taker.id);
  state.ball = { pos: { ...safeSpot }, vel: { x: 0, y: 0 }, ownerId: null };
  state.passTargetId = null;
  state.kickerId = null;
  state.rules.stoppageId += 1;
  // Tinjauan VAR yang sedang berjalan tidak boleh tertimpa
  state.rules.phase = state.rules.varCheck ? "VarReview" : "SetPiece";
  state.rules.pendingOffside = null;
  state.rules.advantage = null;
  state.rules.restart = { kind, teamIndex: team, spot: safeSpot, takerId: taker.id, timer: RESTART_DELAY[kind], routine };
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
