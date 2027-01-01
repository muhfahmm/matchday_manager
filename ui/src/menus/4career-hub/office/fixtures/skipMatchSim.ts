import type { PlayerRow } from "../../home/HomeTab";
import {
  createScoreBasedPlayerMatchLinesForAppearances,
  type PlayerMatchRecord,
  type PlayerMatchAppearance,
} from "../player_stats/playerStatsLogic.ts";
import {
  buildLineup,
  placeholderSquad,
} from "../../../match_menu/matchLineup.ts";
import {
  simulateQuickSubstitutions,
} from "../../../match_menu/rotation_squad/aiSubstitutions.ts";
import {
  recentMinutesByPlayer,
  seasonMinutesByPlayer,
  buildWeeklyRotatedLineup,
} from "../../../match_menu/rotation_squad/weeklyRotation.ts";
import type { FixtureItem } from "./fixturesData";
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

const RATING_WEIGHT = 0.045;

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
  effectiveRating: number;
  substitutions: number;
  appearances: PlayerMatchAppearance[];
  staminaPlayers: NonNullable<StaminaTeamInput["players"]>;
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

function averageOvr(players: PlayerRow[]): number {
  return players.length === 0
    ? 0
    : players.reduce((total, player) => total + player.ovr, 0) / players.length;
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
  const preferredLineup = buildLineup(players, formation);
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
  const rotationDelta =
    averageOvr(rotatedLineup.starters.map((entry) => entry.player)) -
    averageOvr(preferredLineup.starters.map((entry) => entry.player));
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
    effectiveRating:
      baseRating +
      (rotationDelta + simulated.qualityDelta) * 0.65,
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

function createRng(seed: number): () => number {
  let s = seed || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function sampleGoals(lambda: number, rand: () => number): number {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rand();
  } while (p > L && k < 7);
  return k - 1;
}

function restModifier(restDays: number): number {
  if (restDays >= 5) return 0.12;
  if (restDays <= 2) return -0.15;
  return 0;
}

function simulatePenalties(rand: () => number): { myPen: number; oppPen: number } {
  let myPen = 0;
  let oppPen = 0;
  for (let i = 0; i < 5; i++) {
    if (rand() < 0.76) myPen++;
    if (rand() < 0.76) oppPen++;
  }
  while (myPen === oppPen) {
    const myHit = rand() < 0.74;
    const oppHit = rand() < 0.74;
    if (myHit) myPen++;
    if (oppHit) oppPen++;
  }
  return { myPen, oppPen };
}

/**
 * Simulates a skipped match with symmetric home advantage, rest modifiers,
 * team OVR rating difference, and optional knockout penalty shootout.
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

  const rand = createRng(hashString(`${saveSeed}-${fixture.id}-${fixture.date}`));
  const mySquad = simulateQuickTeam(
    myTeamId,
    myPlayers,
    myRating,
    formation,
    fixture.date,
    playerMatchRecords,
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
    `${saveSeed}-${fixture.id}-opp`,
    injuryWorldState,
    staminaWorldState
  );
  const substitutions = {
    my: mySquad.substitutions,
    opponent: oppSquad.substitutions,
  };
  const ratingDiff = mySquad.effectiveRating - oppSquad.effectiveRating;

  const myHomeMod = fixture.isHome ? 0.22 : -0.12;
  const oppHomeMod = fixture.isHome ? -0.12 : 0.22;

  const myXg = Math.max(
    0.35,
    1.25 + ratingDiff * RATING_WEIGHT + myHomeMod + restModifier(fixture.restDays)
  );
  const oppXg = Math.max(
    0.35,
    1.25 - ratingDiff * RATING_WEIGHT + oppHomeMod + restModifier(oppRestDays)
  );

  const myGoals = sampleGoals(myXg, rand);
  const oppGoals = sampleGoals(oppXg, rand);

  let homeScore = fixture.isHome ? myGoals : oppGoals;
  let awayScore = fixture.isHome ? oppGoals : myGoals;
  const playerMatchRecord =
    myPlayers && myPlayers.length >= 11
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
    const { myPen, oppPen } = simulatePenalties(rand);
    const penalties = fixture.isHome
      ? { home: myPen, away: oppPen }
      : { home: oppPen, away: myPen };
    const winner: "home" | "away" =
      penalties.home > penalties.away ? "home" : "away";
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
