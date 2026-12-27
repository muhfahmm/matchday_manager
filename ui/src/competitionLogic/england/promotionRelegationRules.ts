export type EnglandLeagueId =
  | "premier_league"
  | "efl_championship"
  | "efl_league_one"
  | "efl_league_two"
  | "national_league"
  | "national_league_north"
  | "national_league_south";

export type EnglandRegion = "NORTH" | "SOUTH";

export type Tier7PoolId =
  | "northern_premier_league"
  | "southern_league_premier_central"
  | "southern_league_premier_south"
  | "isthmian_league_premier";

export type LeagueDestination =
  | EnglandLeagueId
  | "regional_national_league"
  | "regional_tier_7";

export interface DivisionMovementRule {
  id: EnglandLeagueId;
  name: string;
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  teamCount: number;
  automaticPromotionPositions: number[];
  playoffPositions: number[];
  playoffPromotionSpots: number;
  relegationCount: number;
  promotionDestination?: LeagueDestination;
  relegationDestination?: LeagueDestination;
}

export interface Tier7Division {
  id: Tier7PoolId;
  name: string;
  tier: 7;
  region: EnglandRegion;
  isPlaceholder: true;
}

export const PROMOTION_RELEGATION_RULES: Record<
  EnglandLeagueId,
  DivisionMovementRule
> = {
  premier_league: {
    id: "premier_league",
    name: "Premier League",
    tier: 1,
    teamCount: 20,
    automaticPromotionPositions: [],
    playoffPositions: [],
    playoffPromotionSpots: 0,
    relegationCount: 3,
    relegationDestination: "efl_championship",
  },
  efl_championship: {
    id: "efl_championship",
    name: "EFL Championship",
    tier: 2,
    teamCount: 24,
    automaticPromotionPositions: [1, 2],
    playoffPositions: [3, 4, 5, 6],
    playoffPromotionSpots: 1,
    relegationCount: 3,
    promotionDestination: "premier_league",
    relegationDestination: "efl_league_one",
  },
  efl_league_one: {
    id: "efl_league_one",
    name: "EFL League One",
    tier: 3,
    teamCount: 24,
    automaticPromotionPositions: [1, 2],
    playoffPositions: [3, 4, 5, 6],
    playoffPromotionSpots: 1,
    relegationCount: 4,
    promotionDestination: "efl_championship",
    relegationDestination: "efl_league_two",
  },
  efl_league_two: {
    id: "efl_league_two",
    name: "EFL League Two",
    tier: 4,
    teamCount: 24,
    automaticPromotionPositions: [1, 2, 3],
    playoffPositions: [4, 5, 6, 7],
    playoffPromotionSpots: 1,
    relegationCount: 2,
    promotionDestination: "efl_league_one",
    relegationDestination: "national_league",
  },
  national_league: {
    id: "national_league",
    name: "National League",
    tier: 5,
    teamCount: 24,
    automaticPromotionPositions: [1],
    playoffPositions: [2, 3, 4, 5, 6, 7],
    playoffPromotionSpots: 1,
    relegationCount: 4,
    promotionDestination: "efl_league_two",
    relegationDestination: "regional_national_league",
  },
  national_league_north: {
    id: "national_league_north",
    name: "National League North",
    tier: 6,
    teamCount: 24,
    automaticPromotionPositions: [1],
    playoffPositions: [2, 3, 4, 5, 6, 7],
    playoffPromotionSpots: 1,
    relegationCount: 4,
    promotionDestination: "national_league",
    relegationDestination: "regional_tier_7",
  },
  national_league_south: {
    id: "national_league_south",
    name: "National League South",
    tier: 6,
    teamCount: 24,
    automaticPromotionPositions: [1],
    playoffPositions: [2, 3, 4, 5, 6, 7],
    playoffPromotionSpots: 1,
    relegationCount: 4,
    promotionDestination: "national_league",
    relegationDestination: "regional_tier_7",
  },
};

export const TIER_7_DIVISIONS: Record<Tier7PoolId, Tier7Division> = {
  northern_premier_league: {
    id: "northern_premier_league",
    name: "Northern Premier League",
    tier: 7,
    region: "NORTH",
    isPlaceholder: true,
  },
  southern_league_premier_central: {
    id: "southern_league_premier_central",
    name: "Southern League Premier Central",
    tier: 7,
    region: "SOUTH",
    isPlaceholder: true,
  },
  southern_league_premier_south: {
    id: "southern_league_premier_south",
    name: "Southern League Premier South",
    tier: 7,
    region: "SOUTH",
    isPlaceholder: true,
  },
  isthmian_league_premier: {
    id: "isthmian_league_premier",
    name: "Isthmian League Premier",
    tier: 7,
    region: "SOUTH",
    isPlaceholder: true,
  },
};
