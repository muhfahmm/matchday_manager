import type {
  InjuryCause,
  InjuryCatalogEntry,
  InjurySeverity,
} from "./types.ts";

export const INJURY_CATALOG: readonly InjuryCatalogEntry[] = [
  {
    id: "muscle_knock",
    severity: "knock",
    minimumDays: 1,
    maximumDays: 3,
    attributePenalty: 1,
    staminaPenalty: 4,
    riskWeight: 34,
    baseRisk: 0.025,
    probabilityCap: 0.12,
  },
  {
    id: "minor_muscle_strain",
    severity: "minor",
    minimumDays: 4,
    maximumDays: 10,
    attributePenalty: 3,
    staminaPenalty: 8,
    riskWeight: 32,
    baseRisk: 0.016,
    probabilityCap: 0.08,
  },
  {
    id: "ankle_sprain",
    severity: "moderate",
    minimumDays: 11,
    maximumDays: 28,
    attributePenalty: 6,
    staminaPenalty: 14,
    riskWeight: 20,
    baseRisk: 0.008,
    probabilityCap: 0.05,
  },
  {
    id: "hamstring_tear",
    severity: "severe",
    minimumDays: 29,
    maximumDays: 70,
    attributePenalty: 10,
    staminaPenalty: 22,
    riskWeight: 11,
    baseRisk: 0.003,
    probabilityCap: 0.025,
  },
  {
    id: "ligament_injury",
    severity: "long_term",
    minimumDays: 71,
    maximumDays: 150,
    attributePenalty: 16,
    staminaPenalty: 30,
    riskWeight: 3,
    baseRisk: 0.0008,
    probabilityCap: 0.01,
  },
];

export const INJURY_SEVERITY_RANK: Readonly<Record<InjurySeverity, number>> = {
  knock: 0,
  minor: 1,
  moderate: 2,
  severe: 3,
  long_term: 4,
};

export const INJURY_CAUSE_RISK: Readonly<Record<InjuryCause, number>> = {
  match: 1,
  training: 0.12,
  congestion: 1.5,
  fatigue: 1.7,
};

export function getInjuryBySeverityRoll(roll: number): InjuryCatalogEntry {
  const totalWeight = INJURY_CATALOG.reduce(
    (total, injury) => total + injury.riskWeight,
    0
  );
  let threshold = Math.max(0, Math.min(0.999999, roll)) * totalWeight;
  for (const injury of INJURY_CATALOG) {
    threshold -= injury.riskWeight;
    if (threshold < 0) return injury;
  }
  return INJURY_CATALOG[INJURY_CATALOG.length - 1];
}
