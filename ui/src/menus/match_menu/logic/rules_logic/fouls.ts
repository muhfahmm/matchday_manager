import type { MatchSimState, PlayerSimState } from "../simTypes";
import { nextRandom, toDepth } from "../simMath";
import { showCard } from "./discipline";
import { isInPenaltyBox, opponentOf, penaltySpot, startRestart } from "./restarts";
import { startVarCheck } from "./varReview";

const FOUL_CHANCE = 0.4;
const HANDBALL_CHANCE = 0.012;
const ADVANTAGE_SECONDS = 3;

/** Mengembalikan true jika duel tekel berujung pelanggaran. */
export function judgeTackle(state: MatchSimState, offender: PlayerSimState, victim: PlayerSimState): boolean {
  if (nextRandom(state) >= FOUL_CHANCE) return false;
  const defending = offender.teamIndex;
  const inBox = isInPenaltyBox(victim.pos, defending);
  const coverDefenders = state.players.filter(
    (p) => p.teamIndex === defending && p.role !== "GK" && p.id !== offender.id &&
      toDepth(p.pos.x, defending) < toDepth(victim.pos.x, defending)
  ).length;
  const deniesClearChance = coverDefenders === 0 && toDepth(victim.pos.x, defending) < 30;
  const isTactical = coverDefenders <= 2 && !deniesClearChance;

  const roll = nextRandom(state);
  const severity = roll < 0.01 ? "serious" : roll < (isTactical ? 0.45 : 0.18) ? "reckless" : "careless";
  state.events.push({ type: "foul", offenderId: offender.id, victimId: victim.id, inBox, severity });

  // DOGSO di dalam kotak penalti dengan upaya merebut bola cukup kartu kuning
  const isRed = severity === "serious" || (deniesClearChance && !inBox);
  const isYellow = !isRed && (severity === "reckless" || deniesClearChance);
  if (isRed || isYellow) {
    const kind = showCard(state, offender, isRed);
    if (kind === "DirectRed") startVarCheck(state, "redCard", offender, victim.pos);
  }

  if (inBox) {
    startRestart(state, "Penalty", victim.teamIndex, penaltySpot(victim.teamIndex));
    startVarCheck(state, "penalty", offender, victim.pos);
    return true;
  }
  const hasPromisingAttack = !isRed && toDepth(victim.pos.x, victim.teamIndex) > 60 && coverDefenders <= 3;
  if (hasPromisingAttack) {
    state.rules.advantage = { teamIndex: victim.teamIndex, spot: { ...victim.pos }, timer: ADVANTAGE_SECONDS };
    state.holdSeconds = 1;
    state.events.push({ type: "advantage", teamIndex: victim.teamIndex });
    return true;
  }
  startRestart(state, "FreeKick", victim.teamIndex, victim.pos);
  return true;
}

/** Jika tim korban kehilangan bola selama advantage, kembali ke titik pelanggaran. */
export function updateAdvantage(state: MatchSimState, dt: number): void {
  const advantage = state.rules.advantage;
  if (!advantage) return;
  const owner = state.players.find((p) => p.id === state.ball.ownerId);
  if (owner && owner.teamIndex === opponentOf(advantage.teamIndex)) {
    startRestart(state, "FreeKick", advantage.teamIndex, advantage.spot);
    return;
  }
  const timer = advantage.timer - dt;
  state.rules.advantage = timer > 0 ? { ...advantage, timer } : null;
}

/** Bola kencang yang lewat di dekat pemain lapangan bisa mengenai tangannya. */
export function judgeHandball(state: MatchSimState, player: PlayerSimState): boolean {
  if (player.role === "GK" || nextRandom(state) >= HANDBALL_CHANCE) return false;
  const inBox = isInPenaltyBox(player.pos, player.teamIndex);
  const awardedTo = opponentOf(player.teamIndex);
  state.events.push({ type: "handball", playerId: player.id, inBox });
  if (inBox) {
    startRestart(state, "Penalty", awardedTo, penaltySpot(awardedTo));
    startVarCheck(state, "penalty", player, player.pos);
  } else {
    startRestart(state, "FreeKick", awardedTo, player.pos);
  }
  return true;
}
