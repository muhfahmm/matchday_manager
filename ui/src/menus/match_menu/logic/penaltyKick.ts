// /match_menu/logic/penaltyKick.ts
import type { PlayerSimState, TeamIndex, Vec2 } from "./simTypes";
import { CENTER, attackDirection, clamp, goalCenter } from "./simMath";
import { penaltySpot } from "./rules_logic/restarts";

export type PenaltyDirection = "left" | "center" | "right";
export type PenaltyOutcome = "goal" | "saved" | "missed";

export interface PenaltyAttributes {
  composure: number;
  penaltyTaking: number;
  gkDiving: number;
  fatigue: number;
}

export interface PenaltyPlan {
  shotDirection: PenaltyDirection;
  diveDirection: PenaltyDirection;
  outcome: PenaltyOutcome;
  /** Titik bidik di garis gawang, sudah termasuk kesalahan penendang. */
  target: Vec2;
  keeperStart: Vec2;
  divePos: Vec2;
}

/** "left" = y lebih kecil, "right" = y lebih besar (koordinat lapangan, bukan sudut pandang penendang). */
const DIRECTION_OFFSET: Record<PenaltyDirection, number> = { left: -2.9, center: 0, right: 2.9 };
const GOAL_HALF_WIDTH = 3.66;
const TAKER_CENTER_CHANCE = 0.14;
const KEEPER_CENTER_CHANCE = 0.1;
/** Jarak kiper di depan garis gawang (sama dengan batas posisi pemain di movePlayers). */
const KEEPER_DEPTH = 0.5;
/** Bola mendekati tiang lebih sulit dijangkau. */
const CORNER_OFFSET = 3.2;
const ATTRIBUTE_MAX = 20;

const unit = (value: number) => clamp(value / ATTRIBUTE_MAX, 0, 1);

function chooseDirection(roll: number, centerChance: number): PenaltyDirection {
  if (roll < centerChance) return "center";
  return roll < centerChance + (1 - centerChance) / 2 ? "left" : "right";
}

export function planPenalty(
  team: TeamIndex,
  taker: PenaltyAttributes,
  keeper: PenaltyAttributes,
  takerStamina: number,
  random: () => number
): PenaltyPlan {
  const skill = (unit(taker.composure) + unit(taker.penaltyTaking)) / 2;
  const diving = unit(keeper.gkDiving);
  // Diasumsikan fatigue berskala 0..100; stamina laga ikut diperhitungkan.
  const tiredness = clamp(Math.max(taker.fatigue / 100, (100 - takerStamina) / 100), 0, 1);

  const shotDirection = chooseDirection(random(), TAKER_CENTER_CHANCE);
  // Sebaran segitiga: kebanyakan dekat bidikan, sesekali melebar keluar tiang.
  const spread = (1.8 - 1.2 * skill) * (1 + 0.5 * tiredness);
  const offset = DIRECTION_OFFSET[shotDirection] + (random() - random()) * spread;

  // Kiper terkadang membaca arah penendang, selebihnya menebak.
  const reads = random() < 0.05 + 0.1 * diving;
  const guess = chooseDirection(random(), KEEPER_CENTER_CHANCE);
  const diveDirection = reads ? shotDirection : guess;

  const onTarget = Math.abs(offset) < GOAL_HALF_WIDTH;
  const reachChance = (0.2 + 0.32 * diving) * (Math.abs(offset) > CORNER_OFFSET ? 0.5 : 1);
  const isSaved = onTarget && diveDirection === shotDirection && random() < reachChance;
  const outcome: PenaltyOutcome = !onTarget ? "missed" : isSaved ? "saved" : "goal";

  const goalX = goalCenter(team).x;
  const keeperX = goalX - attackDirection(team) * KEEPER_DEPTH;
  const spot = penaltySpot(team);
  const target = { x: goalX, y: CENTER.y + offset };
  // Tinggi lintasan bola tepat di bidang kiper
  const ratio = (keeperX - spot.x) / (goalX - spot.x);
  const ballAtKeeper = spot.y + (target.y - spot.y) * ratio;

  let diveY = CENTER.y + DIRECTION_OFFSET[diveDirection];
  if (isSaved) diveY = ballAtKeeper;
  else if (diveDirection === shotDirection && diveDirection !== "center") {
    diveY = CENTER.y + DIRECTION_OFFSET[diveDirection] * 0.6; // tebakan benar, jangkauan kurang
  }

  return {
    shotDirection,
    diveDirection,
    outcome,
    target,
    keeperStart: { x: keeperX, y: CENTER.y },
    divePos: { x: keeperX, y: diveY },
  };
}

export interface ActivePenalty {
  plan: PenaltyPlan;
  team: TeamIndex;
  keeperId: string;
  startedAt: number;
  diveSeconds: number;
}

const active = new WeakMap<object, ActivePenalty>();

export const startPenalty = (matchKey: object, penalty: ActivePenalty): void => {
  active.set(matchKey, penalty);
};
export const activePenalty = (matchKey: object): ActivePenalty | undefined => active.get(matchKey);
export const endPenalty = (matchKey: object): void => {
  active.delete(matchKey);
};

/**
 * Menempatkan kiper di sepanjang lompatannya. Hanya bergantung pada waktu,
 * jadi aman dipanggil lebih dari sekali dalam satu tick.
 */
export function applyKeeperDive(
  matchKey: object,
  now: number,
  players: PlayerSimState[],
  complete = false
): PlayerSimState[] {
  const penalty = active.get(matchKey);
  if (!penalty) return players;
  const { keeperStart, divePos } = penalty.plan;
  const progress = complete ? 1 : clamp((now - penalty.startedAt) / penalty.diveSeconds, 0, 1);
  const pos = {
    x: keeperStart.x + (divePos.x - keeperStart.x) * progress,
    y: keeperStart.y + (divePos.y - keeperStart.y) * progress,
  };
  return players.map((p) => (p.id === penalty.keeperId ? { ...p, pos, vel: { x: 0, y: 0 } } : p));
}