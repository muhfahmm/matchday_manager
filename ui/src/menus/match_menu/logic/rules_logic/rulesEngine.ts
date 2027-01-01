/** Orkestrator aturan: menentukan apakah permainan boleh berjalan pada tick ini. */
import type { MatchSimState, TeamIndex } from "../simTypes";
import { CENTER, GOAL_BOTTOM_Y, GOAL_TOP_Y, PITCH_LENGTH, PITCH_WIDTH } from "../simMath";
import { updateClock } from "./matchClock";
import { opponentOf, startGoalCelebration, startRestart } from "./restarts";
import { updateShootout } from "./shootout";
import { startVarCheck, updateVar } from "./varReview";
import { fallbackGoalScorer } from "./goalScorer";

const GOAL_STOPPAGE_MINUTES = 1;

/** Gol, sepak pojok, tendangan gawang, atau lemparan ke dalam. */
const directRestartKinds = new WeakMap<object, "ThrowIn" | "IndirectFreeKick">();
export const markDirectRestart = (matchKey: object, kind: "ThrowIn" | "IndirectFreeKick"): void => {
  directRestartKinds.set(matchKey, kind);
};
export const clearDirectRestart = (matchKey: object): void => {
  directRestartKinds.delete(matchKey);
};

export function handleBoundary(state: MatchSimState): boolean {
  const { x, y } = state.ball.pos;
  if (x > 0 && x < PITCH_LENGTH && y > 0 && y < PITCH_WIDTH) return false;
  const kicker = state.players.find((p) => p.id === state.kickerId);
  const lastTeam: TeamIndex = state.lastTouchTeam;

  if (x > 0 && x < PITCH_LENGTH) {
    startRestart(state, "ThrowIn", opponentOf(lastTeam), { x, y: y <= 0 ? 0 : PITCH_WIDTH });
    return true;
  }
  const attackingTeam: TeamIndex = x >= PITCH_LENGTH ? 0 : 1;
  const directKind = directRestartKinds.get(state.memoryKey);
  clearDirectRestart(state.memoryKey);
  if (y >= GOAL_TOP_Y && y <= GOAL_BOTTOM_Y) {
    // IFAB: tidak boleh gol langsung dari Throw-In atau Indirect Free Kick tanpa sentuhan pemain lain
    if (directKind === "ThrowIn" || directKind === "IndirectFreeKick") {
      if (lastTeam === attackingTeam) {
        const goalX = attackingTeam === 0 ? PITCH_LENGTH - 5.5 : 5.5;
        startRestart(state, "GoalKick", opponentOf(attackingTeam), { x: goalX, y: CENTER.y });
      } else {
        const cornerX = attackingTeam === 0 ? PITCH_LENGTH : 0;
        startRestart(state, "CornerKick", attackingTeam, { x: cornerX, y: y < CENTER.y ? 0 : PITCH_WIDTH });
      }
      return true;
    }
    if (attackingTeam === 0) state.homeScore += 1;
    else state.awayScore += 1;
    state.rules.stoppage += GOAL_STOPPAGE_MINUTES;
    const scorer =
      kicker ??
      fallbackGoalScorer(
        state.players,
        attackingTeam,
        state.lastTouchTeam,
        attackingTeam === 0 ? PITCH_LENGTH : 0,
        CENTER.y
      );
    if (!scorer) return true;
    state.events.push({ type: "goal", teamIndex: attackingTeam, playerId: scorer.id, at: { x, y } });
    startGoalCelebration(state, attackingTeam, scorer.id, { x, y });
    startVarCheck(state, "goal", { ...scorer, teamIndex: attackingTeam }, scorer.pos);
    return true;
  }
  if (lastTeam === attackingTeam) {
    const goalX = attackingTeam === 0 ? PITCH_LENGTH - 5.5 : 5.5;
    startRestart(state, "GoalKick", opponentOf(attackingTeam), { x: goalX, y: CENTER.y });
  } else {
    const cornerX = attackingTeam === 0 ? PITCH_LENGTH : 0;
    startRestart(state, "CornerKick", attackingTeam, { x: cornerX, y: y < CENTER.y ? 0 : PITCH_WIDTH });
  }
  return true;
}

/** Mengembalikan true jika bola hidup sehingga AI boleh bergerak. */
export function advanceRules(state: MatchSimState, dt: number): boolean {
  if (state.rules.phase === "FullTime") return false;
  if (state.rules.phase === "PenaltyShootout") {
    updateShootout(state, dt);
    return false;
  }
  updateClock(state, dt);
  const phase = state.rules.phase as string;
  if (phase === "VarReview") {
    updateVar(state, dt);
    return false;
  }
  return phase === "Playing" || phase === "SetPiece";
}
