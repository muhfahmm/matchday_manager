import type { MatchSimState } from "../simTypes";
import { ratingTallies, type PlayerTally } from "../ratingMemory";
import { clamp } from "../simMath";

const BASE_RATING = 6.5;
const GOAL = 1.2;
const OWN_GOAL = -0.8;
const ASSIST = 0.7;
const TEAM_GOAL = 0.15;
const CONCEDED = { keeper: -0.6, defender: -0.3, other: -0.15 };
const FOUL = -0.2;
const YELLOW_CARD = -0.5;
const RED_CARD = -1.5;
const BLUNDER = -0.8;
/** Waktu sebelum bonus aktivitas berlaku penuh (detik simulasi). */
const ACTIVITY_RAMP_SECONDS = 300;

/**
 * Nilai per aksi dengan hasil yang makin mengecil: aksi pertama bernilai
 * sekitar `perAction`, totalnya tidak pernah melewati `limit`.
 */
const diminishing = (count: number, perAction: number, limit: number) =>
  limit * Math.tanh((count * perAction) / limit);

function eventScore(t: PlayerTally): number {
  return (
    t.goals * GOAL +
    t.ownGoals * OWN_GOAL +
    t.assists * ASSIST +
    t.teamGoals * TEAM_GOAL +
    t.teamConceded * (t.isKeeper ? CONCEDED.keeper : t.isDefender ? CONCEDED.defender : CONCEDED.other) +
    diminishing(t.saves, 0.45, 1.8) +
    diminishing(t.tackles, 0.18, 0.6) +
    diminishing(t.interceptions, 0.12, 0.5) +
    diminishing(t.shots, 0.1, 0.5) +
    diminishing(t.passesCompleted, 0.03, 0.6) -
    diminishing(t.passesLost, 0.12, 1.2) +
    t.fouls * FOUL +
    t.yellowCards * YELLOW_CARD +
    t.redCards * RED_CARD +
    t.blunders * BLUNDER +
    clamp(t.microScore, -1.4, 1.4) +
    cleanSheetBonus(t) -
    invisibilityPenalty(t)
  );
}

function invisibilityPenalty(t: PlayerTally): number {
  if (t.isKeeper || t.seconds < 45) return 0;
  const involvements =
    t.goals + t.assists + t.shots + t.passesCompleted + t.passesLost + t.tackles + t.interceptions;
  const expected = t.seconds / 120;
  if (involvements >= expected) return 0;
  return clamp((expected - involvements) * 0.1, 0, 0.4);
}

function cleanSheetBonus(t: PlayerTally): number {
  if (t.teamConceded > 0 || t.seconds < 60) return 0;
  const progress = Math.min(1, t.seconds / 540);
  if (t.isKeeper) return 0.5 * progress;
  if (t.isDefender) return 0.35 * progress;
  return 0.1 * progress;
}

/**
 * Menghitung rating performa live pemain (skala 1.0 - 10.0) dari akumulasi
 * seluruh laga. Pemain yang sudah diganti tetap ikut dalam hasil.
 */
export function computeLivePlayerRatings(state: MatchSimState): Map<string, number> {
  const tallies = ratingTallies(state.memoryKey);

  // Aktivitas dibandingkan dengan rata-rata pemain lapangan di laga yang sama.
  const paces = [...tallies.values()]
    .filter((t) => !t.isKeeper && t.seconds > 0)
    .map((t) => t.distance / t.seconds);
  const averagePace = paces.reduce((sum, pace) => sum + pace, 0) / Math.max(1, paces.length);

  const ids = new Set([...state.players.map((p) => p.id), ...tallies.keys()]);
  const result = new Map<string, number>();
  for (const id of ids) {
    const tally = tallies.get(id);
    let raw = BASE_RATING;
    if (tally) {
      raw += eventScore(tally);
      if (!tally.isKeeper && tally.seconds > 0 && averagePace > 0) {
        const relative = tally.distance / tally.seconds / averagePace - 1;
        raw += clamp(relative * 1.2, -0.4, 0.5) * Math.min(1, tally.seconds / ACTIVITY_RAMP_SECONDS);
      }
    }
    result.set(id, Math.round(clamp(raw, 1.0, 10.0) * 10) / 10);
  }
  return result;
}

/** Warna rating: 1.0-5.9 merah, 6.0-7.9 kuning, 8.0-10.0 hijau. */
export function ratingColor(rating: number): string {
  if (rating >= 8.0) return "#22c55e";
  if (rating >= 6.0) return "#eab308";
  return "#ef4444";
}