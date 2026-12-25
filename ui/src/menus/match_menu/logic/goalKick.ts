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
  const seconds = travelSeconds(length, speed);
  return { receiver, speed, error: LONG_ERROR, airSeconds: seconds - LANDING_MARGIN_SECONDS };
}

const AERIAL_RADIUS = 6;
const AERIAL_LUCK_METERS = 3;

const FRICTION_EPSILON = 0.95;
const GOAL_KICK_PEAK = 9;

export interface BallFlight {
  startedAt: number;
  landsAt: number;
  /** Tinggi puncak dalam meter. */
  peak: number;
  landing: Vec2;
}

/** Lama bola menempuh `length` meter dengan kecepatan awal `speed`. */
export function travelSeconds(length: number, speed: number): number {
  return -Math.log(1 - Math.min(FRICTION_EPSILON, (BALL_FRICTION * length) / speed)) / BALL_FRICTION;
}

/** Titik bola setelah `seconds` detik, dengan gesekan yang sama seperti simulasi. */
export function predictPosition(pos: Vec2, vel: Vec2, seconds: number): Vec2 {
  const factor = (1 - Math.exp(-BALL_FRICTION * seconds)) / BALL_FRICTION;
  return { x: pos.x + vel.x * factor, y: pos.y + vel.y * factor };
}

// Disimpan per laga dengan memoryKey, sama seperti memori simulasi lainnya.
// Dipakai untuk goal kick maupun umpan lambung open play.
const flights = new WeakMap<object, BallFlight>();

export const startBallFlight = (matchKey: object, flight: BallFlight): void => {
  flights.set(matchKey, flight);
};

export const startGoalKickFlight = (
  matchKey: object, startedAt: number, landsAt: number, landing: Vec2
): void => startBallFlight(matchKey, { startedAt, landsAt, landing, peak: GOAL_KICK_PEAK });

export const endGoalKickFlight = (matchKey: object): void => {
  flights.delete(matchKey);
};

export function goalKickPhase(matchKey: object, now: number): "none" | "airborne" | "landing" {
  const flight = flights.get(matchKey);
  if (!flight) return "none";
  return now < flight.landsAt ? "airborne" : "landing";
}

export const flightLanding = (matchKey: object): Vec2 | undefined => flights.get(matchKey)?.landing;

/** Tinggi bola (meter) untuk tampilan: parabola dari tendangan sampai mendarat. */
export function ballHeight(matchKey: object, now: number): number {
  const flight = flights.get(matchKey);
  if (!flight) return 0;
  const progress = (now - flight.startedAt) / Math.max(0.1, flight.landsAt - flight.startedAt);
  return progress <= 0 || progress >= 1 ? 0 : 4 * flight.peak * progress * (1 - progress);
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