// /match_menu/logic/team_instructions/types.ts
import type { TeamTactics as PassingTactics } from "../passing_logic/types";

// Daftar nilai menjadi sumber tunggal untuk tipe dan validasi
export const INSTRUCTION_OPTIONS = {
  width: ["Narrow", "Standard", "Wide"],
  tempo: ["Patient", "Standard", "High"],
  passing: ["Shorter", "Mixed", "Direct"],
  pressing: ["Counter-Press", "Regroup"],
  transitionWin: ["Counter-Attack", "Balanced", "Hold Shape"],
  defLine: ["Low", "Standard", "High"],
  defendingBlock: ["Low", "Medium", "High"],
  buildUp: ["Play Out From Defence", "Mixed"],
  creativity: ["Be More Disciplined", "Balanced", "Be More Expressive"],
  attackingArea: ["Focus Middle", "Balanced", "Focus Left", "Focus Right", "Focus Wings"],
  flankRun: ["Overlap", "Underlap"],
  finalThirdDelivery: ["Low Cutbacks", "Whipped/Byline Crosses", "Mixed"],
} as const;

type OptionOf<K extends keyof typeof INSTRUCTION_OPTIONS> = (typeof INSTRUCTION_OPTIONS)[K][number];

export type WidthOption = OptionOf<"width">;
export type TempoOption = OptionOf<"tempo">;
export type PassingOption = OptionOf<"passing">;
export type PressingOption = OptionOf<"pressing">;
export type DefLineOption = OptionOf<"defLine">;
export type DefendingBlockOption = OptionOf<"defendingBlock">;
export type BuildUpOption = OptionOf<"buildUp">;
export type CreativityOption = OptionOf<"creativity">;
export type AttackingAreaOption = OptionOf<"attackingArea">;
export type FlankRunOption = OptionOf<"flankRun">;
export type DeliveryOption = OptionOf<"finalThirdDelivery">;

export interface TeamInstructions {
  width: WidthOption;
  tempo: TempoOption;
  passing: PassingOption;
  pressing: PressingOption;
  transitionWin?: OptionOf<"transitionWin">;
  defLine: DefLineOption;
  defendingBlock?: DefendingBlockOption;
  buildUp: BuildUpOption;
  workBallIntoBox: boolean;
  shootOnSight: boolean;
  creativity: CreativityOption;
  attackingArea: AttackingAreaOption;
  flankRun: FlankRunOption;
  finalThirdDelivery: DeliveryOption;
}

export const DEFAULT_TEAM_INSTRUCTIONS: Readonly<TeamInstructions> = Object.freeze({
  width: "Standard",
  tempo: "Standard",
  passing: "Mixed",
  pressing: "Regroup",
  transitionWin: "Balanced",
  defLine: "Standard",
  defendingBlock: "Medium",
  buildUp: "Mixed",
  workBallIntoBox: false,
  shootOnSight: false,
  creativity: "Balanced",
  attackingArea: "Balanced",
  flankRun: "Overlap",
  finalThirdDelivery: "Mixed",
});

/** Kondisi laga yang bukan bagian dari instruksi pelatih. */
export interface InstructionContext {
  offsideEnabled?: boolean;
}

/** Satuan jarak: meter. Satuan waktu: detik simulasi. Faktor 1 berarti netral. */
export interface ResolvedInstructionEffects {
  positioning: {
    widthScale: number;
    lineShift: number;
    /** Jarak antar lini; di bawah 1 berarti lebih rapat. */
    compactnessScale: number;
    /** Garis mulai menekan relatif netral; positif berarti lebih tinggi. */
    engagementShift: number;
    blockShift: number;
    strikerDepthBias: number;
    pivotDepthBias: number;
    supportDistance: number;
    gkSplitWidth: number;
    fullbackDropDepth: number;
    roamingRadius: number;
    /** -1 penuh ke kiri, 1 penuh ke kanan (sudut pandang tim menyerang). */
    lateralBias: number;
    wingerWidthBias: number;
    fullbackWidthBias: number;
    boxRunners: number;
    edgeOfBoxRunners: number;
  };
  movement: {
    holdSeconds: number;
    sprintBlend: number;
    maxLeashMf: number;
    maxLeashDf: number;
    counterPressSeconds: number;
    pressers: number;
    pressersDelta: number;
    transitionWin: OptionOf<"transitionWin">;
    shadowCovers: number;
    recoveryBlend: number;
    fatigueDrainScale: number;
    gkHoldSeconds: number;
    offsideTrap: boolean;
    allowRotations: boolean;
    supportRun: "to-feet" | "balanced" | "in-behind";
    crossTiming: "early" | "mixed" | "byline";
    flankRun: FlankRunOption;
    delivery: DeliveryOption;
  };
  decision: {
    passingTactics: PassingTactics;
    /** 0 berarti abaikan passingTactics.focusArea. */
    focusWeight: number;
    /** Berlaku untuk tembakan di dalam kotak penalti. */
    minXgMultiplier: number;
    /** Berlaku untuk tembakan dari luar kotak. */
    outsideBoxMinXgMultiplier: number;
    maxShotDistBonus: number;
    passErrorScale: number;
    loftScale: number;
    crossBias: number;
    cutbackBias: number;
    dribbleBias: number;
    limitOwnThirdRisk: boolean;
    allowLongClearance: boolean;
  };
}