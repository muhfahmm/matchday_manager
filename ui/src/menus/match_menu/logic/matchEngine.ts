// /match_menu/logic/matchEngine.ts
/**
 * Match Simulation Engine (lapangan 2D 105m x 68m).
 * Murni dan deterministik: state + seed yang sama selalu memberi hasil yang sama.
 */
import type {
  MatchSimState, Mentality, PlayerRole, Shout, TeamIndex, TeamTactics,
} from "./simTypes";
import { CENTER, PITCH_LENGTH, PITCH_WIDTH, clamp, toDepth } from "./simMath";
import { movePlayers } from "./teamShape";
import { actWithBall, moveLooseBall, takeRestart } from "./ballActions";
import { recordMatchTick } from "./ratingMemory";
import { advanceRules } from "./rules_logic/rulesEngine";
import { updateAdvantage } from "./rules_logic/fouls";
import { clearRestartSetup, startRestart, stepGoalCelebration, stepRestartSetup } from "./rules_logic/restarts";
import { startPreMatchHandshake, stepChoreography } from "./matchChoreography";
import { createRulesState, LEAGUE_CONFIG, type CompetitionConfig } from "./rules_logic/ruleTypes";
import {
  DEFAULT_TEAM_INSTRUCTIONS,
  resolveTeamInstructions,
  type ResolvedInstructionEffects,
  type TeamInstructions,
} from "./team_instructions";

export * from "./simTypes";
export * from "./rules_logic/ruleTypes";
export { substitute } from "./rules_logic/substitutions";
export { matchMinute } from "./rules_logic/matchClock";

export const SIM_STEP_SECONDS = 0.1;
const MAX_STEP_SECONDS = 0.1;

const MENTALITY_TACTICS: Record<Mentality, TeamTactics> = {
  cautious: { lineShift: -7, pressers: 1, widthScale: 0.9, holdSeconds: 1.2, shootingRange: 37, passError: 3 },
  balanced: { lineShift: 0, pressers: 2, widthScale: 1, holdSeconds: 0.8, shootingRange: 42, passError: 3 },
  attacking: { lineShift: 7, pressers: 3, widthScale: 1.1, holdSeconds: 0.5, shootingRange: 47, passError: 3.6 },
};

export function resolveTactics(mentality: Mentality, shout: Shout): TeamTactics {
  const base = MENTALITY_TACTICS[mentality];
  if (shout === "focus") return { ...base, passError: base.passError * 0.8 };
  if (shout === "demand") {
    return { ...base, pressers: Math.min(3, base.pressers + 1), passError: base.passError * 1.15 };
  }
  return base;
}

export interface LineupSlotInput {
  id: string;
  // /match_menu/logic/matchEngine.ts
/** 0..100 dari gawang sendiri */
  depth: number;
  // /match_menu/logic/matchEngine.ts
/** 0..100 dari sisi kiri */
  lateral: number;
  playstyleFit?: number;
  positionFit?: number;
  ovr?: number;
}

const roleFromDepth = (depth: number, isDeepest: boolean): PlayerRole => {
  if (isDeepest) return "GK";
  if (depth < 40) return "DF";
  return depth < 72 ? "MF" : "FW";
};

export function createMatchState(
  lineups: [LineupSlotInput[], LineupSlotInput[]],
  userTeamIndex: TeamIndex,
  seed: number,
  config: CompetitionConfig = LEAGUE_CONFIG
): MatchSimState {
  const players = lineups.flatMap((slots, index) => {
    const teamIndex: TeamIndex = index === 0 ? 0 : 1;
    const deepest = Math.min(...slots.map((s) => s.depth));
    return slots.map((slot) => {
      const lateral = teamIndex === 0 ? slot.lateral : 100 - slot.lateral;
      const basePos = {
        x: toDepth(5 + clamp(slot.depth, 0, 100) * 0.45, teamIndex),
        y: (clamp(lateral, 0, 100) / 100) * PITCH_WIDTH,
      };
      return {
        id: `${teamIndex}-${slot.id}`,
        teamIndex,
        role: roleFromDepth(slot.depth, slot.depth === deepest),
        basePos,
        pos: { ...basePos },
        vel: { x: 0, y: 0 },
        playstyleFit: slot.playstyleFit ?? 50,
        positionFit: slot.positionFit ?? 1,
        ovr: slot.ovr ?? 70,
      };
    });
  });
  const state: MatchSimState = {
    memoryKey: {},
    ball: { pos: { x: PITCH_LENGTH / 2, y: PITCH_WIDTH / 2 }, vel: { x: 0, y: 0 }, ownerId: null },
    players,
    homeScore: 0,
    awayScore: 0,
    userTeamIndex,
    randomSeed: seed | 0,
    elapsedSeconds: 0,
    holdSeconds: 0,
    kickerId: null,
    kickerLockSeconds: 0,
    passTargetId: null,
    events: [],
    lastTouchTeam: 0,
    rules: createRulesState(config),
  };
  startPreMatchHandshake(state);
  return state;
}

export interface MatchContextInput {
  weather?: "clear" | "rain" | "heavy";
  /** Kebugaran/sharpness tim [home, away] 0..100 (default 85). */
  sharpness?: [number, number];
  /** Moral tim [home, away] 0..100 (default 75). */
  morale?: [number, number];
}

// /match_menu/logic/matchEngine.ts
/** Satu tick simulasi (`dt` dalam detik). State masukan tidak dimutasi. */
export function stepMatchSimulation(
  state: MatchSimState,
  dt: number,
  mentality: Mentality = "balanced",
  shout: Shout = "encourage",
  instructions?: [TeamInstructions, TeamInstructions],
  context?: MatchContextInput
): MatchSimState {
  const next = advanceTick(state, dt, mentality, shout, instructions, context);
  // Dicatat di sini agar event dari semua jalur keluar (termasuk bola mati) ikut terhitung.
  if (next !== state) recordMatchTick(next);
  return next;
}

function advanceTick(
  state: MatchSimState,
  dt: number,
  mentality: Mentality,
  shout: Shout,
  instructions?: [TeamInstructions, TeamInstructions],
  context?: MatchContextInput
): MatchSimState {
  if (!Number.isFinite(dt) || dt <= 0) return state;
  const step = Math.min(dt, MAX_STEP_SECONDS);
  const next: MatchSimState = {
    ...state,
    ball: { ...state.ball },
    events: [],
    rules: { ...state.rules },
    elapsedSeconds: state.elapsedSeconds + step,
    holdSeconds: Math.max(0, state.holdSeconds - step),
    kickerLockSeconds: Math.max(0, state.kickerLockSeconds - step),
  };
  const userTactics = resolveTactics(mentality, shout);
  const opponentTactics = MENTALITY_TACTICS.balanced;
  const baseTactics: [TeamTactics, TeamTactics] =
    state.userTeamIndex === 0 ? [userTactics, opponentTactics] : [opponentTactics, userTactics];
  const weatherErrorMult = context?.weather === "heavy" ? 1.25 : context?.weather === "rain" ? 1.15 : 1;
  // Home Advantage (tim 0), Momentum Skor, Cuaca, Sharpness & Moral
  const tactics = baseTactics.map((t, idx) => {
    const isHome = idx === 0;
    const myScore = idx === 0 ? next.homeScore : next.awayScore;
    const oppScore = idx === 0 ? next.awayScore : next.homeScore;
    const homeErrorMult = isHome ? 0.94 : 1;
    const momentumErrorMult = myScore > oppScore ? 0.95 : 1;
    const sharp = context?.sharpness?.[idx] ?? 85;
    const morale = context?.morale?.[idx] ?? 75;
    const mentalMult = 1 + (85 - sharp) * 0.002 + (75 - morale) * 0.002;
    return {
      ...t,
      passError: t.passError * homeErrorMult * momentumErrorMult * weatherErrorMult * mentalMult,
      shootingRange: t.shootingRange + (isHome ? 1.5 : 0),
      pressers: myScore < oppScore ? Math.min(3, t.pressers + 1) : t.pressers,
    };
  }) as [TeamTactics, TeamTactics];

  if (stepChoreography(next, step)) return next;
  if (!advanceRules(next, step)) return next;
  if (stepGoalCelebration(next, step)) return next;

  const inst: [ResolvedInstructionEffects, ResolvedInstructionEffects] = [
    resolveTeamInstructions(instructions?.[0] ?? DEFAULT_TEAM_INSTRUCTIONS),
    resolveTeamInstructions(instructions?.[1] ?? DEFAULT_TEAM_INSTRUCTIONS),
  ];
  const restart = next.rules.restart;
  if (restart) {
    const setupReady = stepRestartSetup(next, step);
    const isQuickFk =
      restart.kind === "FreeKick" &&
      (inst[restart.teamIndex].decision.passingTactics.tempo === "high" ||
        inst[restart.teamIndex].movement.transitionWin === "Counter-Attack");
    const timer = restart.timer - (isQuickFk ? step * 2 : step);
    next.rules.restart = { ...restart, timer };
    if (timer <= 0 || (setupReady && timer <= 0.4) || (isQuickFk && timer <= 0.6)) {
      clearRestartSetup(next.memoryKey);
      takeRestart(next, tactics, inst);
    }
    return next;
  }
  const blockTactics = tactics.map((teamTactics, index) => ({
    ...teamTactics,
    pressers: clamp(teamTactics.pressers + inst[index].movement.pressersDelta, 1, 3),
  })) as [TeamTactics, TeamTactics];
  movePlayers(next, step, blockTactics, inst);
  const carrier = next.players.find((p) => p.id === next.ball.ownerId);
  if (carrier) actWithBall(next, carrier, step, blockTactics[carrier.teamIndex], inst[carrier.teamIndex]);
  else moveLooseBall(next, step, blockTactics);
  updateAdvantage(next, step);
  return next;
}
