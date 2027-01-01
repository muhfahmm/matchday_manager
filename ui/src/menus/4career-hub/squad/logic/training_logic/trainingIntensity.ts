export const TRAINING_INTENSITY_LOADS = {
  light: 0.2,
  normal: 0.4,
  intense: 0.75,
} as const;

export type TrainingIntensity = keyof typeof TRAINING_INTENSITY_LOADS;

export interface TrainingIntensityStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function storageKey(saveId: string): string {
  if (!saveId.trim()) throw new Error("A training save ID is required.");
  return `matchday_player_training_intensity_v1:${saveId}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function isTrainingIntensity(value: unknown): value is TrainingIntensity {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(TRAINING_INTENSITY_LOADS, value)
  );
}

export function getTrainingLoad(
  intensity: TrainingIntensity | undefined
): number {
  return TRAINING_INTENSITY_LOADS[intensity ?? "normal"];
}

export function loadTrainingIntensities(
  storage: TrainingIntensityStorage,
  saveId: string
): Record<string, TrainingIntensity> {
  const raw = storage.getItem(storageKey(saveId));
  if (raw === null) return {};

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Saved training intensity settings are not valid JSON.");
  }
  if (
    !isRecord(parsed) ||
    parsed.saveId !== saveId ||
    !isRecord(parsed.intensities)
  ) {
    throw new Error("Saved training intensity settings have an invalid shape.");
  }

  const intensities: Record<string, TrainingIntensity> = {};
  for (const [playerId, intensity] of Object.entries(parsed.intensities)) {
    if (!playerId || !isTrainingIntensity(intensity)) {
      throw new Error("Saved training intensity settings contain an invalid entry.");
    }
    intensities[playerId] = intensity;
  }
  return intensities;
}

export function saveTrainingIntensities(
  storage: TrainingIntensityStorage,
  saveId: string,
  intensities: Readonly<Record<string, TrainingIntensity>>
): void {
  storage.setItem(
    storageKey(saveId),
    JSON.stringify({ saveId, intensities })
  );
}
