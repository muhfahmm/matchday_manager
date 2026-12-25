// /match_menu/logic/team_instructions/resolveInstructions.ts
import type { FocusArea } from "../passing_logic/types";
import {
  DEFAULT_TEAM_INSTRUCTIONS,
  INSTRUCTION_OPTIONS,
  type InstructionContext,
  type ResolvedInstructionEffects,
  type TeamInstructions,
} from "./types";

const WIDTH = {
  Narrow: { widthScale: 0.84, wingerBias: -0.6, errorScale: 1 },
  Standard: { widthScale: 1, wingerBias: 0, errorScale: 1 },
  // Umpan pindah sisi lebih panjang sehingga sedikit lebih sulit
  Wide: { widthScale: 1.16, wingerBias: 0.6, errorScale: 1.04 },
} as const;

const TEMPO = {
  Patient: { tempo: "low", hold: 1.15, sprint: 0.88, support: 9, error: 0.88, fatigue: 0.92 },
  Standard: { tempo: "standard", hold: 0.8, sprint: 1, support: 11, error: 1, fatigue: 1 },
  High: { tempo: "high", hold: 0.55, sprint: 1.15, support: 14, error: 1.12, fatigue: 1.1 },
} as const;

const PASSING = {
  Shorter: { directness: "short", striker: -2, pivot: -4, support: -2, loft: 0.8, run: "to-feet" },
  Mixed: { directness: "mixed", striker: 0, pivot: 0, support: 0, loft: 1, run: "balanced" },
  Direct: { directness: "direct", striker: 5, pivot: 2, support: 2, loft: 1.3, run: "in-behind" },
} as const;

const PRESSING = {
  "Counter-Press": { seconds: 3.5, pressers: 1, covers: 2, engagement: 6, recovery: 0.9, compact: 0.92, fatigue: 1.18 },
  Regroup: { seconds: 0, pressers: 1, covers: 1, engagement: -5, recovery: 1.15, compact: 1, fatigue: 0.94 },
} as const;

const DEF_LINE = {
  Low: { shift: -7, leashMf: 6.5, leashDf: 3.5, compact: 0.92, trap: false },
  Standard: { shift: 0, leashMf: 8, leashDf: 4.5, compact: 1, trap: false },
  High: { shift: 7, leashMf: 10, leashDf: 5.5, compact: 0.9, trap: true },
} as const;

const CREATIVITY = {
  "Be More Disciplined": { roaming: 3, leashMf: -1.5, rotations: false, dribble: 0.75 },
  Balanced: { roaming: 5, leashMf: 0, rotations: false, dribble: 1 },
  "Be More Expressive": { roaming: 8, leashMf: 1.5, rotations: true, dribble: 1.3 },
} as const;

const ATTACKING_AREA: Record<TeamInstructions["attackingArea"], { area: FocusArea; weight: number; lateral: number }> = {
  "Focus Middle": { area: "middle", weight: 1, lateral: 0 },
  Balanced: { area: "middle", weight: 0, lateral: 0 },
  "Focus Left": { area: "left", weight: 1, lateral: -0.7 },
  "Focus Right": { area: "right", weight: 1, lateral: 0.7 },
  "Focus Wings": { area: "wings", weight: 1, lateral: 0 },
};

const FLANK_RUN = {
  Overlap: { fullback: 1, winger: -0.4, cross: 1.15, cutback: 1 },
  Underlap: { fullback: -0.7, winger: 0.6, cross: 0.9, cutback: 1.15 },
} as const;

const DELIVERY = {
  "Low Cutbacks": { cross: 0.8, cutback: 1.3, loft: 0.6, timing: "byline", boxRunners: 3, edgeRunners: 2 },
  "Whipped/Byline Crosses": { cross: 1.3, cutback: 0.8, loft: 1.25, timing: "early", boxRunners: 4, edgeRunners: 1 },
  Mixed: { cross: 1, cutback: 1, loft: 1, timing: "mixed", boxRunners: 3, edgeRunners: 1 },
} as const;

/**
 * Data dari save, mod, atau IPC tidak dipercaya: nilai di luar daftar
 * diganti default dan field asing dibuang.
 */
export function sanitizeTeamInstructions(input: unknown): TeamInstructions {
  const source = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const result: Record<string, string | boolean> = { ...DEFAULT_TEAM_INSTRUCTIONS };
  for (const [key, allowed] of Object.entries(INSTRUCTION_OPTIONS)) {
    const value = source[key];
    if (typeof value === "string" && (allowed as readonly string[]).includes(value)) result[key] = value;
  }
  for (const key of ["workBallIntoBox", "shootOnSight"]) {
    if (typeof source[key] === "boolean") result[key] = source[key] as boolean;
  }
  return result as unknown as TeamInstructions;
}

/** Konflik toggle: Work Ball berkuasa di dalam kotak, Shoot On Sight hanya melunakkan di luar. */
function resolveShooting({ workBallIntoBox, shootOnSight }: TeamInstructions) {
  if (workBallIntoBox) {
    return { inside: 1.6, outside: shootOnSight ? 1.3 : 1.6, distance: 0 };
  }
  if (shootOnSight) return { inside: 0.9, outside: 0.75, distance: 4 };
  return { inside: 1, outside: 1, distance: 0 };
}

/**
 * Memetakan TeamInstructions ke lapisan Positioning, Movement, dan
 * Decision. Fungsi murni: masukan sama selalu memberi hasil yang sama.
 */
export function resolveTeamInstructions(
  input: TeamInstructions,
  context: InstructionContext = {}
): ResolvedInstructionEffects {
  const inst = sanitizeTeamInstructions(input);
  const width = WIDTH[inst.width];
  const tempo = TEMPO[inst.tempo];
  const passing = PASSING[inst.passing];
  const pressing = PRESSING[inst.pressing];
  const line = DEF_LINE[inst.defLine];
  const BLOCK = {
    Low: { shift: -5, pressers: -1 },
    Medium: { shift: 0, pressers: 0 },
    High: { shift: 6, pressers: 1 },
  } as const;
  const block = BLOCK[inst.defendingBlock ?? "Medium"];
  const creativity = CREATIVITY[inst.creativity];
  const focus = ATTACKING_AREA[inst.attackingArea];
  const flank = FLANK_RUN[inst.flankRun];
  const delivery = DELIVERY[inst.finalThirdDelivery];
  const shooting = resolveShooting(inst);

  const isPlayOut = inst.buildUp === "Play Out From Defence";
  // Guardrail: Play Out + High Tempo membatasi risiko di sepertiga sendiri
  const limitOwnThirdRisk = isPlayOut && inst.tempo === "High";

  return {
    positioning: {
      widthScale: width.widthScale,
      lineShift: line.shift,
      compactnessScale: line.compact * pressing.compact,
      engagementShift: line.shift + pressing.engagement + block.shift,
      blockShift: block.shift,
      strikerDepthBias: passing.striker,
      pivotDepthBias: passing.pivot,
      supportDistance: tempo.support + passing.support,
      gkSplitWidth: isPlayOut ? 12 : 9,
      fullbackDropDepth: isPlayOut ? 6 : 0,
      roamingRadius: creativity.roaming,
      lateralBias: focus.lateral,
      wingerWidthBias: width.wingerBias + flank.winger,
      fullbackWidthBias: flank.fullback,
      boxRunners: delivery.boxRunners + (inst.workBallIntoBox ? 1 : 0),
      edgeOfBoxRunners: delivery.edgeRunners,
    },
    movement: {
      holdSeconds: tempo.hold,
      sprintBlend: tempo.sprint,
      maxLeashMf: line.leashMf + creativity.leashMf,
      maxLeashDf: line.leashDf,
      counterPressSeconds: pressing.seconds,
      pressers: pressing.pressers,
      pressersDelta: block.pressers,
      transitionWin: inst.transitionWin ?? "Balanced",
      shadowCovers: pressing.covers,
      recoveryBlend: pressing.recovery,
      fatigueDrainScale: tempo.fatigue * pressing.fatigue,
      gkHoldSeconds: isPlayOut ? 2 : 1,
      offsideTrap: line.trap && context.offsideEnabled !== false,
      allowRotations: creativity.rotations,
      supportRun: passing.run,
      crossTiming: delivery.timing,
      flankRun: inst.flankRun,
      delivery: inst.finalThirdDelivery,
    },
    decision: {
      passingTactics: {
        directness: passing.directness,
        tempo: tempo.tempo,
        focusArea: focus.area,
        workBallIntoBox: inst.workBallIntoBox,
        playOutFromDefence: isPlayOut,
        moreRiskyPasses: inst.creativity === "Be More Expressive" && !limitOwnThirdRisk,
        takeFewerRisks: inst.creativity === "Be More Disciplined",
        offsideEnabled: context.offsideEnabled ?? true,
      },
      focusWeight: focus.weight,
      minXgMultiplier: shooting.inside,
      outsideBoxMinXgMultiplier: shooting.outside,
      maxShotDistBonus: shooting.distance,
      passErrorScale: tempo.error * width.errorScale,
      loftScale: passing.loft * delivery.loft,
      crossBias: flank.cross * delivery.cross,
      cutbackBias: flank.cutback * delivery.cutback * (inst.workBallIntoBox ? 1.2 : 1),
      dribbleBias: creativity.dribble,
      limitOwnThirdRisk,
      // Play Out menahan sapuan jauh sampai lawan benar-benar menekan
      allowLongClearance: !isPlayOut,
    },
  };
}