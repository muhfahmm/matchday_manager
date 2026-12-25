// /match_menu/logic/goalKick.ts
import type { PlayerSimState, Vec2 } from "./simTypes";
import { distance, distanceToSegment, toDepth } from "./simMath";

export interface GoalKickStyle {
  playOutFromDefence: boolean;
  directness: "short" | "mixed" | "direct";
}

export interface GoalKickPlan {
  receiver: PlayerSimState;
  speed: number;
  error: number;
  /** Lama bola di udara; 0 berarti umpan darat. */
  airSeconds: number;
}

const SHORT_RANGE = { min: 5, max: 30 };
const LONG_RANGE = { min: 35, max: 70 };
/** Play Out menerima ruang yang lebih sempit daripada gaya lain. */
const SAFE_SPACE = { playOut: 3.5, standard: 5 };
const SAFE_LANE = 2.5;
const HIGH_PRESS_DEPTH = 35;
const HIGH_PRESS_COUNT = 3;
const BALL_FRICTION = 0.6;
const SHORT_BASE_SPEED = 8;
const SHORT_MAX_SPEED = 20;
const LONG_BASE_SPEED = 8;
const SHORT_ERROR = 1.5;
const LONG_ERROR = 6;
const LANDING_MARGIN_SECONDS = 0.2;

const spaceOf = (player: PlayerSimState, opponents: PlayerSimState[]) =>
  Math.min(20, ...opponents.map((o) => distance(o.pos, player.pos)));

function findShortOption(
  taker: PlayerSimState,
  mates: PlayerSimState[],
  opponents: PlayerSimState[],
  minSpace: number
): PlayerSimState | undefined {
  return mates
    .filter((mate) => {
      const length = distance(taker.pos, mate.pos);
      return (
        length >= SHORT_RANGE.min &&
        length <= SHORT_RANGE.max &&
        spaceOf(mate, opponents) >= minSpace &&
        opponents.every((o) => distanceToSegment(o.pos, taker.pos, mate.pos) >= SAFE_LANE)
      );
    })
    .sort((a, b) => spaceOf(b, opponents) - spaceOf(a, opponents))[0];
}

function findLongOption(
  taker: PlayerSimState,
  mates: PlayerSimState[],
  opponents: PlayerSimState[]
): PlayerSimState | undefined {
  const score = (p: PlayerSimState) =>
    spaceOf(p, opponents) + toDepth(p.pos.x, taker.teamIndex) * 0.2 + (p.role === "FW" ? 4 : 0);
  return mates
    .filter((mate) => {
      const length = distance(taker.pos, mate.pos);
      return length >= LONG_RANGE.min && length <= LONG_RANGE.max;
    })
    .sort((a, b) => score(b) - score(a))[0];
}

export function planGoalKick(
  taker: PlayerSimState,
  players: PlayerSimState[],
  style: GoalKickStyle
): GoalKickPlan | null {
  const mates = players.filter((p) => p.teamIndex === taker.teamIndex && p.id !== taker.id);
  const opponents = players.filter((p) => p.teamIndex !== taker.teamIndex);
  const pressingCount = opponents.filter((o) => toDepth(o.pos.x, taker.teamIndex) < HIGH_PRESS_DEPTH).length;

  const short = findShortOption(
    taker, mates, opponents, style.playOutFromDefence ? SAFE_SPACE.playOut : SAFE_SPACE.standard
  );
  const prefersShort =
    style.playOutFromDefence ||
    style.directness === "short" ||
    (style.directness === "mixed" && pressingCount < HIGH_PRESS_COUNT);
  const long = findLongOption(taker, mates, opponents);
  const receiver = (prefersShort ? short ?? long : long ?? short) ?? mates[0];
  if (!receiver) return null;

  const length = distance(taker.pos, receiver.pos);
  if (length < LONG_RANGE.min) {
    const speed = Math.min(SHORT_MAX_SPEED, length * BALL_FRICTION + SHORT_BASE_SPEED);
    return { receiver, speed, error: SHORT_ERROR, airSeconds: 0 };
  }
  const speed = length * BALL_FRICTION + LONG_BASE_SPEED;
  const travelSeconds = -Math.log(1 - (BALL_FRICTION * length) / speed) / BALL_FRICTION;
  return { receiver, speed, error: LONG_ERROR, airSeconds: travelSeconds - LANDING_MARGIN_SECONDS };
}

const AERIAL_RADIUS = 6;
const AERIAL_LUCK_METERS = 3;

// Disimpan per laga dengan memoryKey, sama seperti memori simulasi lainnya.
const flights = new WeakMap<object, number>();

export const startGoalKickFlight = (matchKey: object, landsAt: number): void => {
  flights.set(matchKey, landsAt);
};

export const endGoalKickFlight = (matchKey: object): void => {
  flights.delete(matchKey);
};

export function goalKickPhase(matchKey: object, now: number): "none" | "airborne" | "landing" {
  const landsAt = flights.get(matchKey);
  if (landsAt === undefined) return "none";
  return now < landsAt ? "airborne" : "landing";
}

/** Duel udara: yang terdekat ke titik jatuh menang, dengan sedikit faktor acak. */
export function pickAerialWinner(
  players: PlayerSimState[],
  landing: Vec2,
  random: () => number
): PlayerSimState | undefined {
  return players
    .filter((p) => distance(p.pos, landing) <= AERIAL_RADIUS)
    .map((player) => ({ player, score: distance(player.pos, landing) + random() * AERIAL_LUCK_METERS }))
    .sort((a, b) => a.score - b.score)[0]?.player;
}
