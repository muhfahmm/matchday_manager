import type { PlayerRow } from "../../4career-hub/home/HomeTab";
import type { PlayerMatchRecord } from "../../4career-hub/office/player_stats/playerStatsLogic";
import {
  buildLineup,
  isPlayerCompatibleWithSlot,
  type TeamLineup,
} from "../matchLineup.ts";

export const ROTATION_LOOKBACK_DAYS = 7;
export const ROTATION_MINUTES_THRESHOLD = 150;
export const ROTATION_MAX_OVR_DROP = 7;

export function recentMinutesByPlayer(
  records: readonly PlayerMatchRecord[],
  matchDate: string
): Map<string, number> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(matchDate)) {
    throw new Error(`Invalid match date for squad rotation: ${matchDate}`);
  }
  const start = new Date(`${matchDate}T00:00:00.000Z`);
  start.setUTCDate(start.getUTCDate() - ROTATION_LOOKBACK_DAYS);
  const firstDate = start.toISOString().slice(0, 10);
  const minutes = new Map<string, number>();

  for (const record of records) {
    if (record.date < firstDate || record.date >= matchDate) continue;
    for (const player of record.players) {
      minutes.set(
        player.playerId,
        (minutes.get(player.playerId) ?? 0) + player.minutes
      );
    }
  }
  return minutes;
}

export function seasonMinutesByPlayer(
  records: readonly PlayerMatchRecord[],
  matchDate: string
): Map<string, number> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(matchDate)) {
    throw new Error(`Invalid match date for squad rotation: ${matchDate}`);
  }
  const [year, month] = matchDate.split("-").map(Number);
  const seasonYear = month >= 7 ? year : year - 1;
  const minutes = new Map<string, number>();

  for (const record of records) {
    if (record.seasonYear !== seasonYear || record.date >= matchDate) continue;
    for (const player of record.players) {
      minutes.set(
        player.playerId,
        (minutes.get(player.playerId) ?? 0) + player.minutes
      );
    }
  }
  return minutes;
}

export function buildWeeklyRotatedLineup(
  players: PlayerRow[],
  formation: string,
  records: readonly PlayerMatchRecord[],
  matchDate: string
): TeamLineup {
  const recentMinutes = recentMinutesByPlayer(records, matchDate);
  const selected = buildLineup(players, formation);
  const starters = selected.starters.map((entry) => ({ ...entry }));
  const substitutes = [...selected.substitutes];
  const rotationCandidates = starters
    .map((entry, slotIndex) => ({
      entry,
      slotIndex,
      minutes: recentMinutes.get(entry.player.id) ?? 0,
    }))
    .filter(({ minutes }) => minutes >= ROTATION_MINUTES_THRESHOLD)
    .sort((first, second) => second.minutes - first.minutes);

  for (const candidate of rotationCandidates) {
    const replacementIndex = substitutes
      .map((entry, index) => ({ entry, index }))
      .filter(
        ({ entry }) =>
          entry.player.ovr >=
            candidate.entry.player.ovr - ROTATION_MAX_OVR_DROP &&
          isPlayerCompatibleWithSlot(entry.player, candidate.entry.slot)
      )
      .sort((first, second) => {
        const firstPrimary =
          (first.entry.player.primary_position ??
            first.entry.player.position) === candidate.entry.slot.slot;
        const secondPrimary =
          (second.entry.player.primary_position ??
            second.entry.player.position) === candidate.entry.slot.slot;
        if (firstPrimary !== secondPrimary) return firstPrimary ? -1 : 1;
        return second.entry.player.ovr - first.entry.player.ovr;
      })[0];
    if (!replacementIndex) continue;

    const replacement = substitutes[replacementIndex.index];
    substitutes[replacementIndex.index] = {
      player: candidate.entry.player,
      shirt: candidate.entry.shirt,
    };
    starters[candidate.slotIndex] = {
      ...candidate.entry,
      player: replacement.player,
      shirt: replacement.shirt,
      isCaptain: false,
    };
  }

  for (const entry of starters) entry.isCaptain = false;
  if (starters.length > 0) {
    const captain = starters.reduce((best, entry) =>
      entry.player.ovr > best.player.ovr ? entry : best
    );
    captain.isCaptain = true;
  }
  return {
    ...selected,
    starters,
    substitutes,
  };
}
