/**
 * English Football Pyramid & Domestic Cup Rules Logic
 * 92 EFL clubs plus 72 National League and National League North/South clubs.
 */

export type EnglandDivisionId =
  | "premier_league"
  | "efl_championship"
  | "efl_league_one"
  | "efl_league_two";

export type EnglandCupId = "efl_cup" | "fa_cup";
export type CupCompetitionId =
  | EnglandCupId
  | "domestic_cup"
  | "ucl_qualifying"
  | "uel_qualifying"
  | "uecl_qualifying";
export type EuropeanQualificationCupId = Extract<
  CupCompetitionId,
  "ucl_qualifying" | "uel_qualifying" | "uecl_qualifying"
>;

export function isEuropeanQualificationCupId(
  competitionId: CupCompetitionId
): competitionId is EuropeanQualificationCupId {
  return competitionId.endsWith("_qualifying");
}

export type TieBreakerMethod =
  | "penalties_only"
  | "extra_time_then_penalties"
  | "two_leg_aggregate_et_penalties";

export interface DivisionRules {
  id: EnglandDivisionId;
  name: string;
  tier: 1 | 2 | 3 | 4;
  clubCount: number;
  matchesPerClub: number;
  pointsWin: number;
  pointsDraw: number;
  pointsLoss: number;
  tieBreakers: ("points" | "goal_difference" | "goals_for" | "head_to_head")[];
  promotionSpots: number;
  playoffSpots: number;
  relegationSpots: number;
  uclSpots: number;
  uelSpots: number;
  ueclSpots: number;
}

export interface CupRoundRule {
  round: number;
  name: string;
  teamsInRound: number;
  legs: 1 | 2;
  neutralVenue: boolean;
  regionalized: boolean;
  tieBreaker: TieBreakerMethod;
  prizePoolGbp: number;
}

export interface CupCompetitionRules {
  id: CupCompetitionId;
  name: string;
  totalClubs: number;
  entryRoundByDivision: Record<EnglandDivisionId, number>;
  entryRoundByTier?: Partial<Record<5 | 6, number>>;
  rounds: CupRoundRule[];
  minRecoveryHours: number;
  respectsEuropeanBlackoutDates: boolean;
}

export const ENGLAND_DIVISIONS: Record<EnglandDivisionId, DivisionRules> = {
  premier_league: {
    id: "premier_league",
    name: "Premier League",
    tier: 1,
    clubCount: 20,
    matchesPerClub: 38,
    pointsWin: 3,
    pointsDraw: 1,
    pointsLoss: 0,
    tieBreakers: ["points", "goal_difference", "goals_for", "head_to_head"],
    promotionSpots: 0,
    playoffSpots: 0,
    relegationSpots: 3,
    uclSpots: 4,
    uelSpots: 1,
    ueclSpots: 1,
  },
  efl_championship: {
    id: "efl_championship",
    name: "EFL Championship",
    tier: 2,
    clubCount: 24,
    matchesPerClub: 46,
    pointsWin: 3,
    pointsDraw: 1,
    pointsLoss: 0,
    tieBreakers: ["points", "goal_difference", "goals_for", "head_to_head"],
    promotionSpots: 2,
    playoffSpots: 4,
    relegationSpots: 3,
    uclSpots: 0,
    uelSpots: 0,
    ueclSpots: 0,
  },
  efl_league_one: {
    id: "efl_league_one",
    name: "EFL League One",
    tier: 3,
    clubCount: 24,
    matchesPerClub: 46,
    pointsWin: 3,
    pointsDraw: 1,
    pointsLoss: 0,
    tieBreakers: ["points", "goal_difference", "goals_for", "head_to_head"],
    promotionSpots: 2,
    playoffSpots: 4,
    relegationSpots: 4,
    uclSpots: 0,
    uelSpots: 0,
    ueclSpots: 0,
  },
  efl_league_two: {
    id: "efl_league_two",
    name: "EFL League Two",
    tier: 4,
    clubCount: 24,
    matchesPerClub: 46,
    pointsWin: 3,
    pointsDraw: 1,
    pointsLoss: 0,
    tieBreakers: ["points", "goal_difference", "goals_for", "head_to_head"],
    promotionSpots: 3,
    playoffSpots: 4,
    relegationSpots: 2,
    uclSpots: 0,
    uelSpots: 0,
    ueclSpots: 0,
  },
};

export const EFL_CUP_RULES: CupCompetitionRules = {
  id: "efl_cup",
  name: "Carabao Cup",
  totalClubs: 92,
  entryRoundByDivision: {
    efl_league_two: 1,
    efl_league_one: 1,
    efl_championship: 1,
    premier_league: 2, // Non-European clubs enter R2, European clubs enter R3
  },
  minRecoveryHours: 48,
  respectsEuropeanBlackoutDates: true,
  rounds: [
    {
      round: 1,
      name: "Round 1",
      teamsInRound: 72,
      legs: 1,
      neutralVenue: false,
      regionalized: true,
      tieBreaker: "penalties_only",
      prizePoolGbp: 10000,
    },
    {
      round: 2,
      name: "Round 2",
      teamsInRound: 48,
      legs: 1,
      neutralVenue: false,
      regionalized: true,
      tieBreaker: "penalties_only",
      prizePoolGbp: 20000,
    },
    {
      round: 3,
      name: "Round 3",
      teamsInRound: 32,
      legs: 1,
      neutralVenue: false,
      regionalized: false,
      tieBreaker: "penalties_only",
      prizePoolGbp: 35000,
    },
    {
      round: 4,
      name: "Round of 16",
      teamsInRound: 16,
      legs: 1,
      neutralVenue: false,
      regionalized: false,
      tieBreaker: "penalties_only",
      prizePoolGbp: 50000,
    },
    {
      round: 5,
      name: "Quarter-Finals",
      teamsInRound: 8,
      legs: 1,
      neutralVenue: false,
      regionalized: false,
      tieBreaker: "penalties_only",
      prizePoolGbp: 100000,
    },
    {
      round: 6,
      name: "Semi-Finals",
      teamsInRound: 4,
      legs: 2,
      neutralVenue: false,
      regionalized: false,
      tieBreaker: "two_leg_aggregate_et_penalties",
      prizePoolGbp: 200000,
    },
    {
      round: 7,
      name: "Final",
      teamsInRound: 2,
      legs: 1,
      neutralVenue: true,
      regionalized: false,
      tieBreaker: "extra_time_then_penalties",
      prizePoolGbp: 500000,
    },
  ],
};

export const FA_CUP_RULES: CupCompetitionRules = {
  id: "fa_cup",
  name: "FA Cup",
  totalClubs: 164,
  entryRoundByDivision: {
    efl_league_two: 1,
    efl_league_one: 1,
    efl_championship: 3,
    premier_league: 3,
  },
  entryRoundByTier: {
    5: 0,
    6: -1,
  },
  minRecoveryHours: 72,
  respectsEuropeanBlackoutDates: true,
  rounds: [
    {
      round: -1,
      name: "Qualifying Round 1",
      teamsInRound: 48,
      legs: 1,
      neutralVenue: false,
      regionalized: true,
      tieBreaker: "extra_time_then_penalties",
      prizePoolGbp: 2000,
    },
    {
      round: 0,
      name: "Qualifying Round 2",
      teamsInRound: 48,
      legs: 1,
      neutralVenue: false,
      regionalized: true,
      tieBreaker: "extra_time_then_penalties",
      prizePoolGbp: 6000,
    },
    {
      round: 1,
      name: "First Round",
      teamsInRound: 80,
      legs: 1,
      neutralVenue: false,
      regionalized: true,
      tieBreaker: "extra_time_then_penalties",
      prizePoolGbp: 45000,
    },
    {
      round: 2,
      name: "Second Round",
      teamsInRound: 40,
      legs: 1,
      neutralVenue: false,
      regionalized: true,
      tieBreaker: "extra_time_then_penalties",
      prizePoolGbp: 75000,
    },
    {
      round: 3,
      name: "Third Round",
      teamsInRound: 64,
      legs: 1,
      neutralVenue: false,
      regionalized: false,
      tieBreaker: "extra_time_then_penalties",
      prizePoolGbp: 115000,
    },
    {
      round: 4,
      name: "Round 4",
      teamsInRound: 32,
      legs: 1,
      neutralVenue: false,
      regionalized: false,
      tieBreaker: "extra_time_then_penalties",
      prizePoolGbp: 120000,
    },
    {
      round: 5,
      name: "Round 5",
      teamsInRound: 16,
      legs: 1,
      neutralVenue: false,
      regionalized: false,
      tieBreaker: "extra_time_then_penalties",
      prizePoolGbp: 225000,
    },
    {
      round: 6,
      name: "Quarter-Finals",
      teamsInRound: 8,
      legs: 1,
      neutralVenue: false,
      regionalized: false,
      tieBreaker: "extra_time_then_penalties",
      prizePoolGbp: 450000,
    },
    {
      round: 7,
      name: "Semi-Finals",
      teamsInRound: 4,
      legs: 1,
      neutralVenue: true,
      regionalized: false,
      tieBreaker: "extra_time_then_penalties",
      prizePoolGbp: 1000000,
    },
    {
      round: 8,
      name: "Final",
      teamsInRound: 2,
      legs: 1,
      neutralVenue: true,
      regionalized: false,
      tieBreaker: "extra_time_then_penalties",
      prizePoolGbp: 2000000,
    },
  ],
};

export function getDomesticCupRules(
  name: string,
  teamCount: number
): CupCompetitionRules {
  let remainingTeams = Math.max(2, teamCount);
  let roundCount = 1;
  while (remainingTeams > 2) {
    remainingTeams = Math.ceil(remainingTeams / 2);
    roundCount += 1;
  }

  const rounds: CupRoundRule[] = Array.from(
    { length: roundCount },
    (_, index) => {
      const round = index + 1;
      const isFinal = round === roundCount;
      const isSemiFinal = round === roundCount - 1;
      return {
        round,
        name: isFinal
          ? "Final"
          : isSemiFinal
            ? "Semi-Finals"
            : `Round ${round}`,
        teamsInRound: remainingTeamsForRound(teamCount, round),
        legs: 2 as const,
        neutralVenue: false,
        regionalized: false,
        tieBreaker: "two_leg_aggregate_et_penalties" as const,
        prizePoolGbp: isFinal ? 1000000 : isSemiFinal ? 250000 : 50000,
      };
    }

  );

  return {
    id: "domestic_cup",
    name,
    totalClubs: teamCount,
    entryRoundByDivision: {} as CupCompetitionRules["entryRoundByDivision"],
    rounds,
    minRecoveryHours: 72,
    respectsEuropeanBlackoutDates: true,
  };
}

export function getEuropeanQualificationRules(
  participantCount: number,
  competitionId: EuropeanQualificationCupId = "ucl_qualifying"
): CupCompetitionRules {
  const roundTeamCounts =
    competitionId === "ucl_qualifying"
      ? [
          participantCount,
          Math.ceil(participantCount / 2),
          Math.ceil(Math.ceil(participantCount / 2) / 2),
          Math.ceil(Math.ceil(Math.ceil(participantCount / 2) / 2) / 2),
        ]
      : [participantCount];
  return {
    id: competitionId,
    name:
      competitionId === "ucl_qualifying"
        ? "UEFA Champions League Qualification"
        : competitionId === "uel_qualifying"
          ? "UEFA Europa League Qualification"
          : "UEFA Conference League Qualification",
    totalClubs: participantCount,
    entryRoundByDivision: {} as CupCompetitionRules["entryRoundByDivision"],
    rounds: roundTeamCounts.map((teamsInRound, index) => ({
      round: index + 1,
      name:
        competitionId === "ucl_qualifying"
          ? `Qualifying Round ${index + 1}`
          : "Qualifying Play-off",
      teamsInRound,
      legs: 2 as const,
      neutralVenue: false,
      regionalized: false,
      tieBreaker: "two_leg_aggregate_et_penalties" as const,
      prizePoolGbp: 0,
    })),
    minRecoveryHours: 72,
    respectsEuropeanBlackoutDates: true,
  };
}

function remainingTeamsForRound(teamCount: number, round: number): number {
  let remaining = Math.max(2, teamCount);
  for (let index = 1; index < round; index += 1) {
    remaining = Math.ceil(remaining / 2);
  }
  return remaining;
}

export interface CompetitionRuleConfig {
  teams_count: number;
  allow_replays: boolean;
  away_goals_rule: boolean;
  regional_draw_rounds: number[];
  extra_time_rounds: string[];
  two_legged_rounds: string[];
  neutral_venue_rounds: string[];
  subs_normal: number;
  subs_extra_time: number;
  matchday_squad: { starters: number; subs: number };
  yellow_card_ban_threshold: number;
  yellow_card_reset_after: string;
  prize_tier: "medium" | "high";
  european_qualification: "UECL_PLAYOFF" | "UEL_GROUP";
}

export const COMPETITION_RULES_CONFIG: Record<
  CupCompetitionId,
  CompetitionRuleConfig
> = {
  efl_cup: {
    teams_count: 92,
    allow_replays: false,
    away_goals_rule: false,
    regional_draw_rounds: [1, 2],
    extra_time_rounds: ["SF_LEG2", "FINAL"],
    two_legged_rounds: ["SF"],
    neutral_venue_rounds: ["FINAL"],
    subs_normal: 5,
    subs_extra_time: 1,
    matchday_squad: { starters: 11, subs: 9 },
    yellow_card_ban_threshold: 2,
    yellow_card_reset_after: "QF",
    prize_tier: "medium",
    european_qualification: "UECL_PLAYOFF",
  },
  fa_cup: {
    teams_count: 164,
    allow_replays: false,
    away_goals_rule: false,
    regional_draw_rounds: [-1, 0, 1, 2],
    extra_time_rounds: ["Q1", "Q2", "R1", "R2", "R3", "R4", "R5", "QF", "SF", "FINAL"],
    two_legged_rounds: [],
    neutral_venue_rounds: ["SF", "FINAL"],
    subs_normal: 5,
    subs_extra_time: 1,
    matchday_squad: { starters: 11, subs: 9 },
    yellow_card_ban_threshold: 2,
    yellow_card_reset_after: "QF",
    prize_tier: "high",
    european_qualification: "UEL_GROUP",
  },
  domestic_cup: {
    teams_count: 18,
    allow_replays: false,
    away_goals_rule: false,
    regional_draw_rounds: [],
    extra_time_rounds: ["ALL"],
    two_legged_rounds: ["ALL"],
    neutral_venue_rounds: [],
    subs_normal: 5,
    subs_extra_time: 1,
    matchday_squad: { starters: 11, subs: 9 },
    yellow_card_ban_threshold: 2,
    yellow_card_reset_after: "FINAL",
    prize_tier: "medium",
    european_qualification: "UEL_GROUP",
  },
  ucl_qualifying: {
    teams_count: 110,
    allow_replays: false,
    away_goals_rule: false,
    regional_draw_rounds: [],
    extra_time_rounds: [],
    two_legged_rounds: [],
    neutral_venue_rounds: [],
    subs_normal: 5,
    subs_extra_time: 1,
    matchday_squad: { starters: 11, subs: 9 },
    yellow_card_ban_threshold: 2,
    yellow_card_reset_after: "FINAL",
    prize_tier: "high",
    european_qualification: "UEL_GROUP",
  },
  uel_qualifying: {
    teams_count: 110,
    allow_replays: false,
    away_goals_rule: false,
    regional_draw_rounds: [],
    extra_time_rounds: [],
    two_legged_rounds: [],
    neutral_venue_rounds: [],
    subs_normal: 5,
    subs_extra_time: 1,
    matchday_squad: { starters: 11, subs: 9 },
    yellow_card_ban_threshold: 2,
    yellow_card_reset_after: "FINAL",
    prize_tier: "high",
    european_qualification: "UEL_GROUP",
  },
  uecl_qualifying: {
    teams_count: 110,
    allow_replays: false,
    away_goals_rule: false,
    regional_draw_rounds: [],
    extra_time_rounds: [],
    two_legged_rounds: [],
    neutral_venue_rounds: [],
    subs_normal: 5,
    subs_extra_time: 1,
    matchday_squad: { starters: 11, subs: 9 },
    yellow_card_ban_threshold: 2,
    yellow_card_reset_after: "FINAL",
    prize_tier: "high",
    european_qualification: "UEL_GROUP",
  },
};

export function getCupEntryRound(
  cupId: CupCompetitionId,
  division: EnglandDivisionId,
  playsInEurope = false
): number {
  if (cupId === "domestic_cup") return 1;
  if (cupId.endsWith("_qualifying")) return 1;
  if (cupId === "efl_cup" && division === "premier_league") {
    return playsInEurope ? 3 : 2;
  }
  const rules = cupId === "efl_cup" ? EFL_CUP_RULES : FA_CUP_RULES;
  return rules.entryRoundByDivision[division];
}

export function hasFixtureCongestionConflict(
  hoursBetweenMatches: number,
  cupId: CupCompetitionId
): boolean {
  if (cupId === "domestic_cup") return hoursBetweenMatches < 72;
  if (cupId.endsWith("_qualifying")) return hoursBetweenMatches < 72;
  const rules = cupId === "efl_cup" ? EFL_CUP_RULES : FA_CUP_RULES;
  return hoursBetweenMatches < rules.minRecoveryHours;
}
