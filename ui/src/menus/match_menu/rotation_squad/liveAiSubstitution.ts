import type { TeamLineup } from "../matchLineup.ts";
import { isPlayerCompatibleWithSlot } from "../matchLineup.ts";
import { computeLivePlayerRatings } from "../logic/player_rating_logic/playerRating.ts";
import { ratingTallies } from "../logic/ratingMemory.ts";
import { matchMinute } from "../logic/rules_logic/matchClock.ts";
import { substitute } from "../logic/rules_logic/substitutions.ts";
import { staminaOf } from "../logic/stamina.ts";
import type { MatchSimState, PlayerSimState, TeamIndex } from "../logic/simTypes.ts";
import {
  AI_SUBSTITUTION_MAX,
  AI_SUBSTITUTION_MINUTE,
  AI_SUBSTITUTION_RATING_THRESHOLD,
  AI_SUBSTITUTION_STAMINA_THRESHOLD,
} from "./aiSubstitutions.ts";

const AI_MIN_SUBSTITUTION_MINUTE = 75;
const MAX_BENCH_SIZE = 9;
const lastAttemptByMatch = new WeakMap<object, [string | null, string | null]>();

function rawPlayerId(teamIndex: TeamIndex, simPlayerId: string): string {
  const prefix = `${teamIndex}-`;
  return simPlayerId.startsWith(prefix) ? simPlayerId.slice(prefix.length) : "";
}

function slotIndexForPlayer(
  player: PlayerSimState,
  lineup: TeamLineup,
  teamIndex: TeamIndex
): number {
  return lineup.starters.findIndex((entry) => {
    const depthX = 5 + entry.slot.d * 0.45;
    const expectedX = teamIndex === 0 ? depthX : 105 - depthX;
    const lateral = teamIndex === 0 ? entry.slot.y : 100 - entry.slot.y;
    const expectedY = (lateral / 100) * 68;
    return (
      Math.abs(player.basePos.x - expectedX) < 0.001 &&
      Math.abs(player.basePos.y - expectedY) < 0.001
    );
  });
}

function stoppageToken(state: MatchSimState): string {
  return `${state.rules.period}:${state.rules.phase}:${state.rules.stoppageId}`;
}

export function applyAiSubstitutionAtStoppage(
  state: MatchSimState,
  teamIndex: TeamIndex,
  lineup: TeamLineup
): MatchSimState {
  const { phase, config, subsUsed } = state.rules;
  if (phase !== "SetPiece" && phase !== "HalfTime") return state;
  const minute = matchMinute(state.rules);
  const substitutionLimit = Math.min(AI_SUBSTITUTION_MAX, config.maxSubs);
  if (
    minute < AI_SUBSTITUTION_MINUTE ||
    subsUsed[teamIndex] >= substitutionLimit
  ) {
    return state;
  }

  const token = stoppageToken(state);
  const lastAttempts = lastAttemptByMatch.get(state.memoryKey) ?? [null, null];
  if (lastAttempts[teamIndex] === token) return state;
  lastAttempts[teamIndex] = token;
  lastAttemptByMatch.set(state.memoryKey, lastAttempts);

  const bench = lineup.substitutes.slice(
    0,
    Math.min(MAX_BENCH_SIZE, config.benchSize)
  );
  if (bench.length === 0) return state;
  const starterIds = new Set(lineup.starters.map((entry) => entry.player.id));
  const usedIds = new Set([
    ...state.players.map((player) => rawPlayerId(teamIndex, player.id)),
    ...state.rules.substitutedOut.map((playerId) =>
      rawPlayerId(teamIndex, playerId)
    ),
  ]);
  const tallies = ratingTallies(state.memoryKey);
  const liveRatings = computeLivePlayerRatings(state);
  const teamPlayers = state.players.filter(
    (player) => player.teamIndex === teamIndex
  );
  const triggerCandidates = teamPlayers.flatMap((player) => {
    const playerId = rawPlayerId(teamIndex, player.id);
    if (!starterIds.has(playerId) || player.role === "GK") return [];
    const slotIndex = slotIndexForPlayer(player, lineup, teamIndex);
    if (slotIndex < 0) return [];
    const stamina = staminaOf(state.memoryKey, player.id);
    const tally = tallies.get(player.id);
    const rating =
      tally && tally.seconds >= 10 ? liveRatings.get(player.id) : undefined;
    return [{
      player,
      slotIndex,
      stamina,
      rating,
      score: stamina + Math.max(0, (rating ?? 6.5) - 6) * 4,
    }];
  });
  let candidates = triggerCandidates
    .filter(
      ({ stamina, rating }) =>
        stamina < AI_SUBSTITUTION_STAMINA_THRESHOLD ||
        (rating !== undefined && rating < AI_SUBSTITUTION_RATING_THRESHOLD)
    )
    .sort((first, second) => first.score - second.score);

  if (
    candidates.length === 0 &&
    minute >= AI_MIN_SUBSTITUTION_MINUTE &&
    subsUsed[teamIndex] === 0
  ) {
    candidates = triggerCandidates.sort((first, second) => first.score - second.score);
  }

  for (const candidate of candidates) {
    const slot = lineup.starters[candidate.slotIndex].slot;
    const replacement = bench
      .filter(
        ({ player }) =>
          !usedIds.has(player.id) && isPlayerCompatibleWithSlot(player, slot)
      )
      .sort((first, second) => second.player.ovr - first.player.ovr)[0];
    if (!replacement) continue;

    const result = substitute(
      state,
      teamIndex,
      candidate.player.id,
      `${teamIndex}-${replacement.player.id}`,
      bench.map(({ player }) => `${teamIndex}-${player.id}`)
    );
    if (result.error) {
      console.error("AI substitution could not be applied.", result.error);
      return state;
    }
    return result.state;
  }
  return state;
}
