import type { MatchSimState, TeamIndex } from "../simTypes";
import { CENTER } from "../simMath";
import { startRestart } from "./restarts";
import { startSecondHalfWalkOut, startTunnelWalk } from "../matchChoreography";
import type { MatchPhase, RulesState } from "./ruleTypes";

const HALF_TIME_SECONDS = 3;
const PERIOD_LENGTH: Record<RulesState["period"], number> = { 1: 45, 2: 45, 3: 15, 4: 15 };
const PERIOD_START_MINUTE: Record<RulesState["period"], number> = { 1: 0, 2: 45, 3: 90, 4: 105 };

export const matchMinute = (rules: RulesState) => PERIOD_START_MINUTE[rules.period] + rules.periodElapsed;

/** Pemenang agregat dua leg; null berarti masih imbang. Tim 0 adalah tuan rumah laga ini. */
export function aggregateWinner(state: MatchSimState): TeamIndex | null {
  const { firstLeg, awayGoalsRule } = state.rules.config;
  const [homeFirst, awayFirst] = firstLeg ?? [0, 0];
  const home = state.homeScore + homeFirst;
  const away = state.awayScore + awayFirst;
  if (home !== away) return home > away ? 0 : 1;
  // Gol tandang: tim 0 bertandang di leg pertama, tim 1 bertandang di laga ini
  if (firstLeg && awayGoalsRule && homeFirst !== state.awayScore) return homeFirst > state.awayScore ? 0 : 1;
  return null;
}

function setPhase(state: MatchSimState, phase: MatchPhase): void {
  state.rules.phase = phase;
  state.events.push({ type: "phase", phase });
}

function endPeriod(state: MatchSimState): void {
  const { rules } = state;
  const { config, period } = rules;
  rules.restart = null;
  rules.advantage = null;
  rules.pendingOffside = null;
  state.ball = { pos: { ...CENTER }, vel: { x: 0, y: 0 }, ownerId: null };

  const isRegulationDone = period === 2 || period === 4;
  if (isRegulationDone) {
    const winner = aggregateWinner(state);
    const needsDecider = winner === null && (config.extraTimeEnabled || config.shootoutEnabled);
    if (!needsDecider) {
      rules.winner = winner;
      setPhase(state, "FullTime");
      return;
    }
    if (period === 4 || !config.extraTimeEnabled) {
      if (!config.shootoutEnabled) {
        setPhase(state, "FullTime");
        startTunnelWalk(state);
        return;
      }
      rules.shootout = { scores: [0, 0], taken: [0, 0], next: 0, timer: 1.5 };
      setPhase(state, "PenaltyShootout");
      return;
    }
  }
  rules.breakTimer = HALF_TIME_SECONDS;
  setPhase(state, "HalfTime");
  startTunnelWalk(state);
}

/** Waktu tetap berjalan saat bola mati; hanya jeda babak yang membekukannya. */
export function updateClock(state: MatchSimState, dt: number): void {
  const { rules } = state;
  if (rules.phase === "HalfTime") {
    rules.breakTimer -= dt;
    if (rules.breakTimer > 0) return;
    rules.period = (rules.period + 1) as RulesState["period"];
    rules.periodElapsed = 0;
    rules.stoppage = 0;
    setPhase(state, "Playing");
    if (rules.period === 2) startSecondHalfWalkOut(state);
    else startRestart(state, "KickOff", rules.period % 2 === 0 ? 1 : 0, CENTER);
    return;
  }
  rules.periodElapsed += dt;
  const limit = PERIOD_LENGTH[rules.period] + Math.ceil(rules.stoppage);
  // Peluit tidak memotong penalti atau tinjauan VAR
  const isBusy = rules.phase === "VarReview" || rules.restart?.kind === "Penalty";
  if (rules.periodElapsed >= limit && !isBusy) endPeriod(state);
}
