import type { MatchEventType, MatchSimState, PlayerSimState, TeamIndex, Vec2 } from "../simTypes";
import { CENTER, PITCH_WIDTH, clamp, distance, goalCenter, nextRandom, toDepth } from "../simMath";
import type { CornerRoutine } from "./ruleTypes";

/** Waktu tempuh bola (detik) sampai titik sasaran. Short tetap umpan datar biasa. */
const FLIGHT_SECONDS: Record<Exclude<CornerRoutine, "Short">, number> = { NearPost: 1.3, FarPost: 1.6, EdgeOfBox: 1.6 };
const KEEPER_CLAIM_RADIUS = 4.5;
const KEEPER_CLAIM_CHANCE = 0.55;
const HEADER_RADIUS = 3;
const HEADER_SHOT_RANGE = 14;
const HEADER_SPEED = 19;
const VOLLEY_SPEED = 24;
const CLEARANCE_SPEED = 17;
const KNOCKDOWN_SPEED = 10;
const RUNNERS_PER_TEAM = 4;

interface Flight {
  routine: Exclude<CornerRoutine, "Short">;
  spot: Vec2;
  target: Vec2;
  team: TeamIndex;
  stoppageId: number;
}

export interface BallActions {
  kick(state: MatchSimState, kicker: PlayerSimState, target: Vec2, speed: number, error: number): void;
  takeControl(state: MatchSimState, player: PlayerSimState, holdSeconds: number): void;
  emit(state: MatchSimState, type: MatchEventType, player: PlayerSimState): void;
}

const flights = new WeakMap<object, Flight>();

/** Kecepatan awal agar bola dengan gesekan linear menempuh jarak itu dalam waktu yang diminta. */
export function deliverySpeed(length: number, seconds: number, friction: number): number {
  return (length * friction) / (1 - Math.exp(-friction * seconds));
}

/** Daftarkan umpan lambung dan kembalikan kecepatan tendangnya. */
export function startCornerFlight(
  state: MatchSimState,
  team: TeamIndex,
  routine: Exclude<CornerRoutine, "Short">,
  spot: Vec2,
  target: Vec2,
  friction: number
): number {
  flights.set(state.memoryKey, { routine, spot, target, team, stoppageId: state.rules.stoppageId });
  return deliverySpeed(distance(spot, target), FLIGHT_SECONDS[routine], friction);
}

function activeFlight(state: MatchSimState): Flight | undefined {
  const flight = flights.get(state.memoryKey);
  if (flight && flight.stoppageId !== state.rules.stoppageId) {
    flights.delete(state.memoryKey);
    return undefined;
  }
  return flight;
}

/** Pemain yang dekat jatuhnya bola lebih mungkin memenangkan duel. */
function pickWinner(state: MatchSimState, players: PlayerSimState[]): PlayerSimState | undefined {
  const weighted = players.map((player) => ({ player, weight: 1 / (distance(player.pos, state.ball.pos) + 0.5) }));
  let roll = nextRandom(state) * weighted.reduce((sum, entry) => sum + entry.weight, 0);
  return weighted.find((entry) => (roll -= entry.weight) <= 0)?.player;
}

function contest(state: MatchSimState, flight: Flight, actions: BallActions): boolean {
  const keeper = state.players.find((p) => p.role === "GK" && p.teamIndex !== flight.team);
  if (keeper && distance(keeper.pos, state.ball.pos) <= KEEPER_CLAIM_RADIUS && nextRandom(state) < KEEPER_CLAIM_CHANCE) {
    actions.takeControl(state, keeper, 1.5);
    actions.emit(state, "save", keeper);
    return true;
  }

  const nearby = state.players.filter((p) => p.role !== "GK" && distance(p.pos, state.ball.pos) <= HEADER_RADIUS);
  const winner = pickWinner(state, nearby);
  if (!winner) return false;

  if (winner.teamIndex !== flight.team) {
    const away = { x: toDepth(30, winner.teamIndex), y: nextRandom(state) * PITCH_WIDTH };
    actions.kick(state, winner, away, CLEARANCE_SPEED, 6);
    actions.emit(state, "interception", winner);
    return true;
  }

  const goal = goalCenter(winner.teamIndex);
  const isVolley = flight.routine === "EdgeOfBox";
  if (isVolley || distance(winner.pos, goal) <= HEADER_SHOT_RANGE) {
    const aim = { x: goal.x, y: CENTER.y + (nextRandom(state) - 0.5) * 7 };
    const gap = distance(winner.pos, state.ball.pos);
    actions.kick(state, winner, aim, isVolley ? VOLLEY_SPEED : HEADER_SPEED, 3 + gap * 1.5);
    actions.emit(state, "shot", winner);
    return true;
  }
  actions.kick(state, winner, { x: toDepth(11, keeper?.teamIndex ?? winner.teamIndex), y: CENTER.y }, KNOCKDOWN_SPEED, 3);
  actions.emit(state, "pass", winner);
  return true;
}

/** Panggil di moveLooseBall. Mengembalikan true jika tick ini sudah ditangani. */
export function resolveCornerFlight(state: MatchSimState, actions: BallActions): boolean {
  const flight = activeFlight(state);
  if (!flight) return false;
  const hasArrived = distance(state.ball.pos, flight.spot) >= distance(flight.target, flight.spot) - 1;
  if (!hasArrived && Math.hypot(state.ball.vel.x, state.ball.vel.y) > 3) return true;
  flights.delete(state.memoryKey);
  if (contest(state, flight, actions)) return true;
  state.ball.vel = { x: state.ball.vel.x * 0.3, y: state.ball.vel.y * 0.3 };
  return false;
}

/** Selama bola melambung, pemain terdekat menyerbu titik jatuh; yang lain menahan posisi. */
export function applyCornerTargets(state: MatchSimState, targets: Map<string, Vec2>): Map<string, Vec2> {
  const flight = activeFlight(state);
  if (!flight) return targets;
  const result = new Map<string, Vec2>(state.players.map((p) => [p.id, p.pos]));
  for (const team of [0, 1] as TeamIndex[]) {
    state.players
      .filter((p) => p.teamIndex === team && p.role !== "GK")
      .sort((a, b) => distance(a.pos, flight.target) - distance(b.pos, flight.target))
      .slice(0, RUNNERS_PER_TEAM)
      .forEach((player, i) => {
        const offset = (i - 1.5) * 1.6;
        result.set(player.id, { x: flight.target.x, y: clamp(flight.target.y + offset, 1, PITCH_WIDTH - 1) });
      });
  }
  const keeper = state.players.find((p) => p.role === "GK" && p.teamIndex !== flight.team);
  if (keeper && distance(keeper.pos, flight.target) <= 9) result.set(keeper.id, flight.target);
  return result;
}
