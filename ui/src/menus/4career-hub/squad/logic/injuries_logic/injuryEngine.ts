import {
  getInjuryBySeverityRoll,
  INJURY_CAUSE_RISK,
} from "./injuryCatalog.ts";
import type {
  InjuryCause,
  InjuryParticipant,
  InjuryRollContext,
  InjuryRecord,
  InjuryRecoveryEvent,
  InjuryTeamInput,
  InjuryTickResult,
  InjuryWorldState,
  InjurySeverity,
  PlayerInjuryState,
} from "./types.ts";
import { getPlayerStaminaState } from "../stamina_logic/staminaEngine.ts";
import type { StaminaWorldState } from "../stamina_logic/types.ts";

const MAX_PROCESSED_TICKS = 4096;

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function daysBetween(firstDate: string, secondDate: string): number {
  const first = new Date(`${firstDate}T00:00:00.000Z`);
  const second = new Date(`${secondDate}T00:00:00.000Z`);
  return Math.floor((second.getTime() - first.getTime()) / 86_400_000);
}

function hashUnit(seed: string): number {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash = Math.imul(hash ^ seed.charCodeAt(index), 16777619) >>> 0;
  }
  return hash / 0x100000000;
}

function normalizeState(
  state: InjuryWorldState | null | undefined,
  saveId = "unknown",
  fallbackDate = "2026-07-01"
): InjuryWorldState {
  if (
    !state ||
    !Array.isArray(state.injuries) ||
    !Array.isArray(state.processedTickKeys) ||
    !Array.isArray(state.recoveryLog)
  ) {
    return {
      saveId,
      asOfDate: isValidDate(fallbackDate) ? fallbackDate : "2026-07-01",
      injuries: [],
      processedTickKeys: [],
      recoveryLog: [],
      archivedSeasonYears: [],
    };
  }
  return {
    ...state,
    saveId: state.saveId || saveId,
    asOfDate: isValidDate(state.asOfDate) ? state.asOfDate : fallbackDate,
    archivedSeasonYears: Array.isArray(state.archivedSeasonYears)
      ? state.archivedSeasonYears
      : [],
  };
}

function addTickKey(
  existing: readonly string[],
  tickKey: string
): string[] {
  return [...existing.filter((key) => key !== tickKey), tickKey].slice(
    -MAX_PROCESSED_TICKS
  );
}

function createInjuryRecord(
  saveId: string,
  playerId: string,
  playerName: string,
  teamId: string,
  cause: InjuryCause,
  matchId: string | null,
  tickKey: string,
  date: string,
  catalogEntry: ReturnType<typeof getInjuryBySeverityRoll>,
  hash: string
): InjuryRecord {
  const durationRoll = hashUnit(`${hash}:duration`);
  const daysRemaining =
    catalogEntry.minimumDays +
    Math.floor(
      durationRoll *
        (catalogEntry.maximumDays - catalogEntry.minimumDays + 1)
    );
  return {
    injuryId: `${saveId}:${tickKey}:${playerId}`,
    saveId,
    playerId,
    playerName,
    teamId,
    matchId,
    tickKey,
    severity: catalogEntry.severity,
    injuryType: catalogEntry.id,
    startsAt: date,
    endsAt: addDays(date, daysRemaining),
    daysRemaining,
    isActive: true,
    source: cause,
    attributePenalty: catalogEntry.attributePenalty,
    staminaPenalty: catalogEntry.staminaPenalty,
    createdAt: date,
  };
}

function rollForTeams(
  teams: readonly (InjuryTeamInput | null | undefined)[] | null | undefined,
  worldState: InjuryWorldState | null | undefined,
  cause: InjuryCause,
  tickKey: string,
  date: string,
  matchId: string | null
): InjuryTickResult {
  const state = normalizeState(worldState, worldState?.saveId, date);
  if (!tickKey || !isValidDate(date) || state.processedTickKeys.includes(tickKey)) {
    return {
      worldState: state,
      newInjuries: [],
      mergedInjuries: [],
      recoveredInjuries: [],
      skippedTeamIds: [],
    };
  }
  const nextInjuries = [...state.injuries];
  const newInjuries: InjuryRecord[] = [];
  const mergedInjuries: InjuryRecord[] = [];
  const skippedTeamIds: string[] = [];
  const processedPlayerIds = new Set<string>();
  const injuriesByPlayer = new Map<string, InjuryRecord[]>();
  for (const injury of nextInjuries) {
    const history = injuriesByPlayer.get(injury.playerId) ?? [];
    history.push(injury);
    injuriesByPlayer.set(injury.playerId, history);
  }

  for (const team of teams ?? []) {
    const teamId = team?.teamId?.trim();
    const players = Array.isArray(team?.players) ? team.players : [];
    if (!teamId || players.length === 0) {
      if (teamId) skippedTeamIds.push(teamId);
      continue;
    }

    for (const player of players) {
      const playerId = player?.playerId?.trim();
      if (!playerId || processedPlayerIds.has(playerId)) continue;
      processedPlayerIds.add(playerId);
      const minutes = Math.max(0, Math.min(120, player.minutesPlayed ?? 0));
      if (cause === "match" && minutes === 0) continue;
      const recentMinutes = Math.max(
        0,
        Math.min(540, player.recentMinutes ?? minutes)
      );
      const currentStamina = Math.max(
        0,
        Math.min(100, player.currentStamina ?? player.stamina ?? 100)
      );
      const matchFitness = Math.max(
        0,
        Math.min(100, player.matchFitness ?? currentStamina)
      );
      const fatigueDebt = Math.max(
        0,
        Math.min(100, player.fatigueDebt ?? 0)
      );
      const trainingLoad = Math.max(
        0,
        Math.min(1.5, player.trainingLoad ?? (minutes > 0 ? minutes / 90 : 0.35))
      );
      if (cause === "training" && trainingLoad === 0) continue;
      const age = Math.max(16, Math.min(45, player.age ?? 25));
      const daysSinceLastMatch = Math.max(
        0,
        Math.min(30, player.daysSinceLastMatch ?? (recentMinutes > 0 ? 2 : 7))
      );
      const history = injuriesByPlayer.get(playerId) ?? [];
      if (history.some((injury) => injury.isActive)) continue;
      let lastInjury: InjuryRecord | undefined;
      for (const injury of history) {
        if (
          !injury.isActive &&
          (!lastInjury || injury.endsAt > lastInjury.endsAt)
        ) {
          lastInjury = injury;
        }
      }
      const daysSinceInjury = Math.max(
        0,
        player.daysSinceInjury ??
          (lastInjury ? daysBetween(lastInjury.endsAt, date) : 365)
      );
      const context: InjuryRollContext = {
        minutesPlayed: minutes,
        trainingLoad,
        currentStamina,
        matchFitness,
        fatigueDebt,
        recentMinutes,
        age,
        daysSinceLastMatch,
        daysSinceInjury,
      };
      const causeForPlayer: InjuryCause =
        context.recentMinutes >= 240 || context.daysSinceLastMatch <= 2
          ? "congestion"
          : context.currentStamina < 25 || context.fatigueDebt >= 40
            ? "fatigue"
            : cause;
      const exposure =
        cause === "training"
          ? Math.max(0.2, context.trainingLoad)
          : Math.max(0.25, Math.min(1.5, context.minutesPlayed / 90));
      const staminaMultiplier =
        context.currentStamina < 25 ? 2.4
        : context.currentStamina < 45 ? 1.8
        : context.currentStamina < 65 ? 1.3
        : 1;
      const fitnessMultiplier = context.matchFitness < 35 ? 1.25 : 1;
      const fatigueMultiplier = 1 + Math.min(1.5, context.fatigueDebt / 40);
      const congestionMultiplier =
        context.recentMinutes >= 240 || context.daysSinceLastMatch <= 2
          ? 1.7
          : context.recentMinutes >= 180 || context.daysSinceLastMatch <= 3
            ? 1.35
            : 1;
      const ageMultiplier =
        context.age >= 34 ? 1.55 : context.age >= 30 ? 1.25 : context.age <= 20 ? 0.9 : 1;
      const cooldownMultiplier =
        context.daysSinceInjury < 7 ? 0.2
        : context.daysSinceInjury < 14 ? 0.4
        : context.daysSinceInjury < 30 ? 0.7
        : 1;
      const catalogEntry = getInjuryBySeverityRoll(
        hashUnit(`${state.saveId}:${tickKey}:${playerId}:severity`)
      );
      const risk = Math.min(
        catalogEntry.probabilityCap,
        catalogEntry.baseRisk *
          INJURY_CAUSE_RISK[causeForPlayer] *
          exposure *
          staminaMultiplier *
          fitnessMultiplier *
          fatigueMultiplier *
          congestionMultiplier *
          ageMultiplier *
          cooldownMultiplier
      );
      const roll = hashUnit(`${state.saveId}:${tickKey}:${playerId}:risk`);
      if (roll >= risk) continue;

      const injury = createInjuryRecord(
        state.saveId,
        playerId,
        player?.playerName?.trim() || playerId,
        teamId,
        causeForPlayer,
        matchId,
        tickKey,
        date,
        catalogEntry,
        `${state.saveId}:${tickKey}:${playerId}`
      );
      nextInjuries.push(injury);
      newInjuries.push(injury);
    }
  }

  return {
    worldState: {
      ...state,
      injuries: nextInjuries,
      processedTickKeys: addTickKey(state.processedTickKeys, tickKey),
    },
    newInjuries,
    mergedInjuries,
    recoveredInjuries: [],
    skippedTeamIds,
  };
}

export function rollMatchInjuriesForAllTeams(
  teams: readonly (InjuryTeamInput | null | undefined)[] | null | undefined,
  worldState: InjuryWorldState | null | undefined,
  matchId: string,
  matchDate: string
): InjuryTickResult {
  return rollForTeams(
    teams,
    worldState,
    "match",
    `match:${matchId}`,
    matchDate,
    matchId
  );
}

export function rollTrainingInjuriesForAllTeams(
  teams: readonly (InjuryTeamInput | null | undefined)[] | null | undefined,
  worldState: InjuryWorldState | null | undefined,
  tickKey: string,
  trainingDate: string
): InjuryTickResult {
  return rollForTeams(
    teams,
    worldState,
    "training",
    `training:${tickKey}`,
    trainingDate,
    null
  );
}

export function advanceInjuriesByDays(
  days: number,
  worldState: InjuryWorldState | null | undefined
): InjuryTickResult {
  const state = normalizeState(worldState);
  if (!Number.isInteger(days) || days < 0 || days > 366) {
    throw new Error("Injury recovery days must be an integer from 0 to 366.");
  }
  if (days === 0) {
    return {
      worldState: state,
      newInjuries: [],
      mergedInjuries: [],
      recoveredInjuries: [],
      skippedTeamIds: [],
    };
  }
  const tickKey = `advance:${state.asOfDate}:${days}`;
  if (state.processedTickKeys.includes(tickKey)) {
    return {
      worldState: state,
      newInjuries: [],
      mergedInjuries: [],
      recoveredInjuries: [],
      skippedTeamIds: [],
    };
  }

  const nextDate = addDays(state.asOfDate, days);
  const recoveredInjuries: InjuryRecoveryEvent[] = [];
  const injuries = state.injuries.map((injury) => {
    if (!injury.isActive) return injury;
    const daysRemaining = Math.max(0, injury.daysRemaining - days);
    if (daysRemaining > 0) return { ...injury, daysRemaining };
    const recovery = {
      playerId: injury.playerId,
      injuryId: injury.injuryId,
      recoveredAt: nextDate,
      message: `${injury.playerId} recovered from ${injury.injuryType}.`,
    };
    recoveredInjuries.push(recovery);
    return { ...injury, daysRemaining: 0, isActive: false, endsAt: nextDate };
  });

  return {
    worldState: {
      ...state,
      asOfDate: nextDate,
      injuries,
      processedTickKeys: addTickKey(state.processedTickKeys, tickKey),
      recoveryLog: [...state.recoveryLog, ...recoveredInjuries],
    },
    newInjuries: [],
    mergedInjuries: [],
    recoveredInjuries,
    skippedTeamIds: [],
  };
}

export function advanceInjuriesToDate(
  targetDate: string,
  worldState: InjuryWorldState | null | undefined
): InjuryTickResult {
  const state = normalizeState(worldState, worldState?.saveId, targetDate);
  if (!isValidDate(targetDate)) {
    throw new Error("Career date for injury recovery is invalid.");
  }
  if (targetDate <= state.asOfDate) {
    return {
      worldState: state,
      newInjuries: [],
      mergedInjuries: [],
      recoveredInjuries: [],
      skippedTeamIds: [],
    };
  }
  const start = new Date(`${state.asOfDate}T00:00:00.000Z`);
  const target = new Date(`${targetDate}T00:00:00.000Z`);
  const days = Math.round((target.getTime() - start.getTime()) / 86_400_000);
  return advanceInjuriesByDays(days, state);
}

export function isPlayerEligibleForMatch(
  playerId: string | null | undefined,
  matchDate: string | null | undefined,
  worldState: InjuryWorldState | null | undefined
): boolean {
  if (
    !playerId ||
    !matchDate ||
    !isValidDate(matchDate) ||
    !worldState ||
    !Array.isArray(worldState.injuries)
  ) {
    return true;
  }
  return !worldState.injuries.some(
    (injury) =>
      injury.playerId === playerId &&
      injury.isActive &&
      injury.startsAt <= matchDate &&
      injury.endsAt >= matchDate
  );
}

export function filterEligiblePlayers<T extends { id?: string | null }>(
  players: readonly T[] | null | undefined,
  matchDate: string | null | undefined,
  worldState: InjuryWorldState | null | undefined
): T[] {
  return (players ?? []).filter((player) =>
    isPlayerEligibleForMatch(player?.id, matchDate, worldState)
  );
}

export function getPlayerInjuryState(
  playerId: string | null | undefined,
  worldState: InjuryWorldState | null | undefined
): PlayerInjuryState | null {
  if (!playerId || !worldState || !Array.isArray(worldState.injuries)) {
    return null;
  }
  const history = worldState.injuries.filter(
    (injury) => injury.playerId === playerId
  );
  if (history.length === 0) return null;
  const activeInjury =
    history.find((injury) => injury.isActive) ?? null;
  return {
    playerId,
    teamId: activeInjury?.teamId ?? history[0].teamId,
    activeInjury,
    history,
  };
}

export function getPlayerAvailableStamina(
  playerId: string | null | undefined,
  worldState: InjuryWorldState | null | undefined,
  baselineStamina = 95,
  staminaWorldState?: StaminaWorldState | null
): number {
  const baseline = staminaWorldState
    ? getPlayerStaminaState(playerId, staminaWorldState).currentStamina
    : Math.max(0, Math.min(100, baselineStamina));
  const activeInjury = getPlayerInjuryState(playerId, worldState)?.activeInjury;
  if (!activeInjury) return Math.round(baseline);
  const injuryAvailableStamina: Record<InjurySeverity, number> = {
    knock: 30,
    minor: 24,
    moderate: 18,
    severe: 10,
    long_term: 5,
  };
  return Math.round(
    Math.min(baseline, injuryAvailableStamina[activeInjury.severity])
  );
}

export function archiveInjuriesForSeason(
  worldState: InjuryWorldState | null | undefined,
  seasonYear: number
): InjuryWorldState {
  const state = normalizeState(worldState);
  if (!Number.isInteger(seasonYear)) return state;
  return {
    ...state,
    archivedSeasonYears: state.archivedSeasonYears.includes(seasonYear)
      ? state.archivedSeasonYears
      : [...state.archivedSeasonYears, seasonYear].sort((a, b) => a - b),
  };
}

export function getPlayerInjuryParticipants(
  players: readonly InjuryParticipant[] | null | undefined,
  minutesByPlayer: ReadonlyMap<string, number>
): InjuryParticipant[] {
  return (players ?? []).flatMap((player) => {
    if (!player?.playerId) return [];
    return [{
      ...player,
      minutesPlayed: minutesByPlayer.get(player.playerId) ?? 0,
    }];
  });
}
