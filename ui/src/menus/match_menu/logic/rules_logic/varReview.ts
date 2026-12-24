import type { MatchSimState, PlayerSimState, Vec2 } from "../simTypes";
import { CENTER, nextRandom } from "../simMath";
import { opponentOf, startRestart } from "./restarts";
import type { VarCheck } from "./ruleTypes";

const REVIEW_SECONDS = 2;
const REVIEW_STOPPAGE_MINUTES = 1.5;
const GOAL_REVIEW_CHANCE = 0.2;

/** `overturned` ditentukan di awal dari peluang kesalahan wasit, lalu diungkap setelah jeda. */
export function startVarCheck(state: MatchSimState, subject: VarCheck["subject"], player: PlayerSimState, spot: Vec2): void {
  const { config } = state.rules;
  if (!config.varEnabled || state.rules.varCheck) return;
  if (subject === "goal" && nextRandom(state) >= GOAL_REVIEW_CHANCE) return;
  state.rules.varCheck = {
    subject,
    overturned: nextRandom(state) < config.refereeErrorRate,
    timer: REVIEW_SECONDS,
    teamIndex: player.teamIndex,
    spot: { ...spot },
    playerId: player.id,
  };
  state.rules.stoppage += REVIEW_STOPPAGE_MINUTES;
  state.rules.phase = "VarReview";
}

function overturn(state: MatchSimState, check: VarCheck): void {
  if (check.subject === "goal") {
    if (check.teamIndex === 0) state.homeScore -= 1;
    else state.awayScore -= 1;
    startRestart(state, "IndirectFreeKick", opponentOf(check.teamIndex), check.spot);
  } else if (check.subject === "penalty") {
    startRestart(state, "IndirectFreeKick", check.teamIndex, check.spot);
  } else {
    // Kartu merah diturunkan: pemain kembali ke lapangan
    const player = state.rules.sentOff.find((p) => p.id === check.playerId);
    if (!player) return;
    state.rules.sentOff = state.rules.sentOff.filter((p) => p.id !== player.id);
    state.players = [...state.players, { ...player, pos: { x: CENTER.x, y: 1 } }];
  }
}

export function updateVar(state: MatchSimState, dt: number): void {
  const check = state.rules.varCheck;
  if (!check) return;
  if (check.timer - dt > 0) {
    state.rules.varCheck = { ...check, timer: check.timer - dt };
    return;
  }
  state.rules.varCheck = null;
  state.rules.phase = state.rules.restart ? "SetPiece" : "Playing";
  state.events.push({ type: "var", subject: check.subject, overturned: check.overturned });
  if (check.overturned) overturn(state, check);
}
