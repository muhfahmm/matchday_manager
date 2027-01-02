import type { PlayerRow } from "../../home/HomeTab";
import {
  createScoreBasedPlayerMatchLinesForAppearances,
  type PlayerMatchRecord,
  type PlayerMatchAppearance,
} from "../player_stats/playerStatsLogic.ts";
import { placeholderSquad } from "../../../match_menu/matchLineup.ts";
import {
  simulateQuickSubstitutions,
} from "../../../match_menu/rotation_squad/aiSubstitutions.ts";
import {
  recentMinutesByPlayer,
  seasonMinutesByPlayer,
  buildWeeklyRotatedLineup,
} from "../../../match_menu/rotation_squad/weeklyRotation.ts";
import type { FixtureItem } from "./fixturesData";
import { simulateMatchScore } from "./matchScore.ts";
import {
  filterEligiblePlayers,
  isPlayerEligibleForMatch,
  rollMatchInjuriesForAllTeams,
} from "../../squad/logic/injuries_logic/injuryEngine.ts";
import { createEmptyInjuryWorldState } from "../../squad/logic/injuries_logic/injuryPersistence.ts";
import type { InjuryWorldState } from "../../squad/logic/injuries_logic/types.ts";
import {
  applyPostMatchStaminaForAllTeams,
  createEmptyStaminaWorldState,
  getPlayerStaminaState,
} from "../../squad/logic/stamina_logic/index.ts";
import type {
  StaminaTeamInput,
  StaminaWorldState,
} from "../../squad/logic/stamina_logic/types.ts";

function seasonStartYear(date: string): number {
  const [year, month] = (date ?? "").split("-").map(Number);
  if (!Number.isInteger(year) || !Number.isInteger(month)) return 2026;
  return month >= 7 ? year : year - 1;
}

export interface SkipMatchOptions {
  saveSeed?: string | number;
  myRating?: number;
  oppRating?: number;
  oppRestDays?: number;
  requiresWinner?: boolean;
  myTeamId?: string;
  oppTeamId?: string;
  myPlayers?: PlayerRow[];
  oppPlayers?: PlayerRow[];
  playerMatchRecords?: readonly PlayerMatchRecord[];
  injuryWorldState?: InjuryWorldState;
  staminaWorldState?: StaminaWorldState;
  healthContext?: MatchSimulationHealthContext;
  formation?: string;
  oppFormation?: string;
  skipPlayerMatchRecord?: boolean;
}

export interface MatchSimulationHealthContext {
  playersByTeam: ReadonlyMap<string, PlayerRow[]>;
  injuryWorldState: InjuryWorldState;
  staminaWorldState: StaminaWorldState;
}

export interface SkipMatchResult {
  homeScore: number;
  awayScore: number;
  penalties?: { home: number; away: number };
  winner?: "home" | "away";
  substitutions: { my: number; opponent: number };
  playerMatchRecord?: PlayerMatchRecord;
  injuryWorldState?: InjuryWorldState;
  staminaWorldState?: StaminaWorldState;
}

interface QuickTeamSimulation {
  attackRating: number;
  defenseRating: number;
  substitutions: number;
  appearances: PlayerMatchAppearance[];
  staminaPlayers: NonNullable<StaminaTeamInput["players"]>;
}

export interface TeamStrengthProfile {
  attack: number;
  defense: number;
}

function positionGroup(
  position: string
): "goalkeeper" | "defender" | "midfielder" | "forward" {
  const normalized = position.trim().toUpperCase();
  if (normalized.startsWith("GK") || normalized.includes("GOALKEEPER")) {
    return "goalkeeper";
  }
  if (/^(ST|CF|FW|FWD|LW|RW|LF|RF|SS|W)/.test(normalized)) {
    return "forward";
  }
  if (/^(D|CB|LB|RB|WB)/.test(normalized)) {
    return "defender";
  }
  return "midfielder";
}

export function calculateTeamStrengthProfile(
  appearances: readonly PlayerMatchAppearance[],
  baseRating: number,
  formRatings: ReadonlyMap<string, number> = new Map()
): TeamStrengthProfile {
  const attackWeights = {
    goalkeeper: 0.12,
    defender: 0.45,
    midfielder: 0.9,
    forward: 1.25,
  };
  const defenseWeights = {
    goalkeeper: 1.3,
    defender: 1.15,
    midfielder: 0.8,
    forward: 0.35,
  };
  let attackTotal = 0;
  let attackWeight = 0;
  let defenseTotal = 0;
  let defenseWeight = 0;

  for (const appearance of appearances) {
    const minutes = Math.max(0, Math.min(90, appearance.minutes));
    if (minutes === 0) continue;

    const group = positionGroup(
      appearance.position ||
        appearance.player.primary_position ||
        appearance.player.position
    );
    const rating = Math.max(
      35,
      Math.min(
        99,
        appearance.player.ovr + (formRatings.get(appearance.player.id) ?? 0)
      )
    );
    const attackShare = minutes * attackWeights[group];
    const defenseShare = minutes * defenseWeights[group];
    attackTotal += rating * attackShare;
    attackWeight += attackShare;
    defenseTotal += rating * defenseShare;
    defenseWeight += defenseShare;
  }

  if (attackWeight === 0 || defenseWeight === 0) {
    return { attack: baseRating, defense: baseRating };
  }

  return {
    attack: Math.max(
      35,
      Math.min(99, attackTotal / attackWeight)
    ),
    defense: Math.max(
      35,
      Math.min(99, defenseTotal / defenseWeight)
    ),
  };
}

export function buildRecentFormRatings(
  records: readonly PlayerMatchRecord[],
  matchDate: string
): Map<string, number> {
  const ratingsByPlayer = new Map<string, { date: string; rating: number }[]>();

  for (const record of records) {
    if (record.date >= matchDate) continue;
    for (const line of record.players) {
      if (
        line.minutes <= 0 ||
        !Number.isFinite(line.rating) ||
        !line.playerId
      ) {
        continue;
      }
      const ratings = ratingsByPlayer.get(line.playerId) ?? [];
      ratings.push({ date: record.date, rating: line.rating });
      ratingsByPlayer.set(line.playerId, ratings);
    }
  }

  const formRatings = new Map<string, number>();
  for (const [playerId, ratings] of ratingsByPlayer) {
    ratings.sort((a, b) => b.date.localeCompare(a.date));
    const recent = ratings.slice(0, 5);
    let weightedRating = 0;
    let totalWeight = 0;
    recent.forEach((entry, index) => {
      const weight = recent.length - index;
      weightedRating += entry.rating * weight;
      totalWeight += weight;
    });
    const averageRating = weightedRating / totalWeight;
    formRatings.set(
      playerId,
      Math.max(-3, Math.min(3, (averageRating - 6.5) * 1.1))
    );
  }
  return formRatings;
}

function injuryParticipantsAfterMatch(
  simulation: QuickTeamSimulation,
  staminaWorldState: StaminaWorldState,
  matchDate: string
) {
  const staminaInputs = new Map(
    simulation.staminaPlayers.map((player) => [player.playerId, player])
  );
  return simulation.appearances.map((appearance) => {
    const stamina = getPlayerStaminaState(
      appearance.player.id,
      staminaWorldState,
      matchDate
    );
    const context = staminaInputs.get(appearance.player.id);
    return {
      playerId: appearance.player.id,
      playerName: appearance.player.name,
      minutesPlayed: appearance.minutes,
      recentMinutes: context?.recentMinutes ?? 0,
      daysSinceLastMatch: context?.daysSinceLastMatch ?? 30,
      currentStamina: stamina.currentStamina,
      matchFitness: stamina.matchFitness,
      fatigueDebt: stamina.fatigueDebt,
      age: appearance.player.age,
    };
  });
}

function generatedSquad(teamId: string, rating: number): PlayerRow[] {
  return placeholderSquad(teamId).map((player, index) => {
    const variation = (hashString(`${teamId}-${player.id}`) % 7) - 3;
    return {
      ...player,
      ovr: Math.max(40, Math.round(rating + variation - (index >= 11 ? 2 : 0))),
    };
  });
}

function simulateQuickTeam(
  teamId: string,
  roster: PlayerRow[] | undefined,
  baseRating: number,
  formation: string,
  matchDate: string,
  records: readonly PlayerMatchRecord[],
  formRatings: ReadonlyMap<string, number>,
  seed: string,
  injuryWorldState?: InjuryWorldState,
  staminaWorldState?: StaminaWorldState
): QuickTeamSimulation {
  const teamPlayers =
    roster && roster.length > 0
      ? roster
      : generatedSquad(teamId, baseRating);
  const players = filterEligiblePlayers(
    teamPlayers,
    matchDate,
    injuryWorldState
  );
  const rotatedLineup = buildWeeklyRotatedLineup(
    players,
    formation,
    records,
    matchDate
  );
  const recentMinutes = recentMinutesByPlayer(records, matchDate);
  const simulated = simulateQuickSubstitutions(
    rotatedLineup,
    seed,
    recentMinutes,
    seasonMinutesByPlayer(records, matchDate)
  );
  const appearances = new Map<string, PlayerMatchAppearance>();
  for (const entry of rotatedLineup.starters) {
    appearances.set(entry.player.id, {
      player: entry.player,
      position: entry.slot.slot,
      minutes: 90,
      started: true,
    });
  }
  for (const substitution of simulated.substitutions) {
    const outgoing = appearances.get(substitution.outPlayerId);
    const incoming = players.find(
      (player) => player.id === substitution.inPlayerId
    );
    if (!outgoing || !incoming) {
      throw new Error(
        `Quick-sim substitution references an unknown player in fixture ${seed}.`
      );
    }
    appearances.set(substitution.outPlayerId, {
      ...outgoing,
      minutes: substitution.minute,
    });
    appearances.set(substitution.inPlayerId, {
      player: incoming,
      position: substitution.position,
      minutes: 90 - substitution.minute,
      started: false,
    });
  }

  const appearancesById = new Map(
    [...appearances.values()].map((appearance) => [
      appearance.player.id,
      appearance,
    ])
  );
  const strength = calculateTeamStrengthProfile(
    [...appearances.values()],
    baseRating,
    formRatings
  );
  const daysSinceMatch = (playerId: string): number => {
    const lastMatchDate = getPlayerStaminaState(
      playerId,
      staminaWorldState,
      matchDate
    ).lastMatchDate;
    if (!lastMatchDate) return 30;
    return Math.max(
      0,
      Math.floor(
        (Date.parse(`${matchDate}T00:00:00.000Z`) -
          Date.parse(`${lastMatchDate}T00:00:00.000Z`)) /
          86_400_000
      )
    );
  };
  return {
    attackRating: strength.attack,
    defenseRating: strength.defense,
    substitutions: simulated.substitutions.length,
    appearances: [...appearances.values()],
    staminaPlayers: teamPlayers.map((player) => ({
      playerId: player.id,
      minutesPlayed: appearancesById.get(player.id)?.minutes ?? 0,
      age: player.age,
      isInjured: !isPlayerEligibleForMatch(
        player.id,
        matchDate,
        injuryWorldState
      ),
      recentMinutes: recentMinutes.get(player.id) ?? 0,
      daysSinceLastMatch: daysSinceMatch(player.id),
    })),
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function getHealthContextRoster(
  healthContext: MatchSimulationHealthContext | undefined,
  teamKey: string
): PlayerRow[] | undefined {
  const normalizedKey = teamKey.trim().toLocaleLowerCase().replace(/[^a-z0-9]/g, "");
  return (
    healthContext?.playersByTeam.get(teamKey) ??
    healthContext?.playersByTeam.get(normalizedKey)
  );
}

function restModifier(restDays: number): number {
  if (restDays >= 5) return 0.12;
  if (restDays <= 2) return -0.15;
  return 0;
}

export function calculateExpectedGoals(
  attackRating: number,
  opponentDefenseRating: number,
  isHome: boolean,
  restDays: number
): number {
  const ratingGap = Math.max(
    -50,
    Math.min(50, attackRating - opponentDefenseRating)
  );
  const venueBaseline = isHome ? 1.42 : 1.1;
  const expectedGoals =
    venueBaseline * Math.exp(ratingGap * 0.025) + restModifier(restDays);
  return Math.max(0.25, Math.min(4.2, expectedGoals));
}

/**
 * Simulates a skipped match using lineup strength, recent player form,
 * rest modifiers, and an optional knockout penalty shootout.
 */
export function simulateSkippedMatch(
  fixture: FixtureItem,
  options: SkipMatchOptions = {}
): SkipMatchResult {
  const {
    saveSeed = Math.floor(Math.random() * 0xffffffff),
    myRating = 75,
    oppRating = 75,
    oppRestDays = 4,
    requiresWinner = false,
    myTeamId = fixture.isHome ? fixture.homeTeam : fixture.awayTeam,
    oppTeamId = fixture.isHome ? fixture.awayTeam : fixture.homeTeam,
    myPlayers: providedMyPlayers,
    oppPlayers: providedOppPlayers,
    playerMatchRecords = [],
    healthContext,
    injuryWorldState: providedInjuryWorldState,
    staminaWorldState: providedStaminaWorldState,
    formation = "4-3-3",
    oppFormation = "4-2-3-1",
    skipPlayerMatchRecord = false,
  } = options;
  const myPlayers =
    providedMyPlayers ??
    getHealthContextRoster(healthContext, myTeamId) ??
    getHealthContextRoster(
      healthContext,
      fixture.isHome ? fixture.homeTeam : fixture.awayTeam
    );
  const oppPlayers =
    providedOppPlayers ??
    getHealthContextRoster(healthContext, oppTeamId) ??
    getHealthContextRoster(
      healthContext,
      fixture.isHome ? fixture.awayTeam : fixture.homeTeam
    );
  const injuryWorldState =
    providedInjuryWorldState ?? healthContext?.injuryWorldState;
  const staminaWorldState =
    providedStaminaWorldState ?? healthContext?.staminaWorldState;
  const formRatings = buildRecentFormRatings(playerMatchRecords, fixture.date);

  const mySquad = simulateQuickTeam(
    myTeamId,
    myPlayers,
    myRating,
    formation,
    fixture.date,
    playerMatchRecords,
    formRatings,
    `${saveSeed}-${fixture.id}-my`,
    injuryWorldState,
    staminaWorldState
  );
  const oppSquad = simulateQuickTeam(
    oppTeamId,
    oppPlayers,
    oppRating,
    oppFormation,
    fixture.date,
    playerMatchRecords,
    formRatings,
    `${saveSeed}-${fixture.id}-opp`,
    injuryWorldState,
    staminaWorldState
  );
  const substitutions = {
    my: mySquad.substitutions,
    opponent: oppSquad.substitutions,
  };
  const myXg = calculateExpectedGoals(
    mySquad.attackRating,
    oppSquad.defenseRating,
    fixture.isHome,
    fixture.restDays
  );
  const oppXg = calculateExpectedGoals(
    oppSquad.attackRating,
    mySquad.defenseRating,
    !fixture.isHome,
    oppRestDays
  );

  const score = simulateMatchScore(
    `${saveSeed}-${fixture.id}-${fixture.date}`,
    myXg,
    oppXg,
    fixture.isHome,
    requiresWinner
  );
  const { homeScore, awayScore, penalties } = score;
  const playerMatchRecord =
    !skipPlayerMatchRecord && myPlayers && myPlayers.length >= 11
      ? {
          fixtureId: fixture.id,
          date: fixture.date,
          seasonYear: seasonStartYear(fixture.date),
          teamId: myTeamId,
          competition: fixture.comp,
          competitionName: fixture.compName,
          opponent: fixture.opponent,
          isHome: fixture.isHome,
          homeScore,
          awayScore,
          players: createScoreBasedPlayerMatchLinesForAppearances(
            mySquad.appearances,
            fixture.id,
            fixture.isHome,
            homeScore,
            awayScore
          ),
          source: "quick_sim_v3" as const,
        }
      : undefined;
  const staminaTick = applyPostMatchStaminaForAllTeams(
    [
      ...(myPlayers?.length
        ? [{ teamId: myTeamId, players: mySquad.staminaPlayers }]
        : []),
      ...(oppPlayers?.length
        ? [{ teamId: oppTeamId, players: oppSquad.staminaPlayers }]
        : []),
    ],
    staminaWorldState ??
      createEmptyStaminaWorldState("simulation", fixture.date),
    fixture.id,
    fixture.date
  );
  const injuryTick = rollMatchInjuriesForAllTeams(
    [
      ...(myPlayers?.length
        ? [{
            teamId: myTeamId,
            players: injuryParticipantsAfterMatch(
              mySquad,
              staminaTick.worldState,
              fixture.date
            ),
          }]
        : []),
      ...(oppPlayers?.length
        ? [{
            teamId: oppTeamId,
            players: injuryParticipantsAfterMatch(
              oppSquad,
              staminaTick.worldState,
              fixture.date
            ),
          }]
        : []),
    ],
    injuryWorldState ??
      createEmptyInjuryWorldState("simulation", fixture.date),
    fixture.id,
    fixture.date
  );
  if (healthContext) {
    healthContext.injuryWorldState = injuryTick.worldState;
    healthContext.staminaWorldState = staminaTick.worldState;
  }

  if (requiresWinner && homeScore === awayScore) {
    if (!penalties) {
      throw new Error("Knockout score simulation did not produce penalties.");
    }
    const winner: "home" | "away" = penalties.home > penalties.away ? "home" : "away";
    return {
      homeScore,
      awayScore,
      penalties,
      winner,
      substitutions,
      playerMatchRecord,
      injuryWorldState: injuryTick.worldState,
      staminaWorldState: staminaTick.worldState,
    };
  }

  const winner: "home" | "away" | undefined =
    homeScore > awayScore ? "home" : awayScore > homeScore ? "away" : undefined;

  return {
    homeScore,
    awayScore,
    winner,
    substitutions,
    playerMatchRecord,
    injuryWorldState: injuryTick.worldState,
    staminaWorldState: staminaTick.worldState,
  };
}
