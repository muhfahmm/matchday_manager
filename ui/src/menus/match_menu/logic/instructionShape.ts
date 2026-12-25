import type { MatchSimState, PlayerSimState, TeamIndex, Vec2 } from "./simTypes";
import type { ResolvedInstructionEffects } from "./team_instructions";
import { CENTER, PITCH_WIDTH, attackDirection, clamp, distance, toDepth } from "./simMath";
import { flankRunSpot } from "./finalThird";

const WIDE_LATERAL = 13;
const WINGER_BIAS_METERS = 4;
const FULLBACK_BIAS_METERS = 5;
const LATERAL_FOCUS_METERS = 8;
const SUPPORT_PLAYERS = 2;
const SUPPORT_BLEND = 0.6;
const BUILD_UP_DEPTH = 35;
const FINAL_THIRD_DEPTH = 72;
const TRAP_MIN_BALL_DEPTH = 35;
const BASE_ROAMING = 5;
const BOX_SLOTS = [
  { depth: 94, lateral: -5 },
  { depth: 94, lateral: 5 },
  { depth: 97, lateral: 0 },
  { depth: 92, lateral: -11 },
  { depth: 92, lateral: 11 },
];
const EDGE_SLOTS = [
  { depth: 85, lateral: -6 },
  { depth: 85, lateral: 6 },
];

export interface InstructionShapeInput {
  state: MatchSimState;
  targets: Map<string, Vec2>;
  effects: [ResolvedInstructionEffects, ResolvedInstructionEffects];
  possession: TeamIndex | null;
  /** Pemain yang targetnya tidak boleh diubah: pembawa bola, penerima, presser. */
  lockedIds: Set<string>;
  offsideLimit: number;
}

interface Spot { depth: number; y: number }

const isWide = (p: PlayerSimState) => Math.abs(p.basePos.y - CENTER.y) > WIDE_LATERAL;
const isCenterBack = (p: PlayerSimState) => p.role === "DF" && !isWide(p);
const sideOf = (y: number) => Math.sign(y - CENTER.y) || 1;
const phaseOf = (id: string) => [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0);

function shapeAttacker(
  player: PlayerSimState,
  spot: Spot,
  effects: ResolvedInstructionEffects,
  ballDepth: number,
  elapsed: number
): Spot {
  const { positioning } = effects;
  const side = sideOf(player.basePos.y);
  let { depth, y } = spot;

  y = CENTER.y + (y - CENTER.y) * positioning.widthScale;
  if (isWide(player)) {
    const isFullback = player.role === "DF";
    const bias = isFullback ? positioning.fullbackWidthBias : positioning.wingerWidthBias;
    y += side * bias * (isFullback ? FULLBACK_BIAS_METERS : WINGER_BIAS_METERS);
  }
  y += positioning.lateralBias * LATERAL_FOCUS_METERS * attackDirection(player.teamIndex);

  if (player.role === "FW") depth += positioning.strikerDepthBias;
  if (player.role === "MF" && !isWide(player)) depth += positioning.pivotDepthBias;
  if (isCenterBack(player)) depth += positioning.lineShift * 0.5;

  if (ballDepth < BUILD_UP_DEPTH && player.role === "DF") {
    if (isCenterBack(player)) y = CENTER.y + side * positioning.gkSplitWidth;
    else depth -= positioning.fullbackDropDepth;
  }

  // Deterministik: hanya bergantung pada waktu simulasi dan id pemain.
  const drift = (positioning.roamingRadius - BASE_ROAMING) * 0.6;
  y += Math.sin(elapsed * 0.7 + phaseOf(player.id)) * drift;
  return { depth, y };
}

function moveSupport(
  mates: PlayerSimState[],
  spots: Map<string, Spot>,
  carrier: PlayerSimState,
  supportDistance: number
): void {
  const carrierDepth = toDepth(carrier.pos.x, carrier.teamIndex);
  const nearest = [...mates]
    .filter((p) => !isCenterBack(p))
    .sort((a, b) => distance(a.pos, carrier.pos) - distance(b.pos, carrier.pos))
    .slice(0, SUPPORT_PLAYERS);
  for (const mate of nearest) {
    const spot = spots.get(mate.id);
    if (!spot) continue;
    const dd = spot.depth - carrierDepth;
    const dy = spot.y - carrier.pos.y;
    const gap = Math.max(0.1, Math.hypot(dd, dy));
    const scale = 1 + (supportDistance / gap - 1) * SUPPORT_BLEND;
    spots.set(mate.id, { depth: carrierDepth + dd * scale, y: carrier.pos.y + dy * scale });
  }
}

function fillBox(mates: PlayerSimState[], spots: Map<string, Spot>, effects: ResolvedInstructionEffects): void {
  const runners = mates
    .filter((p) => p.role !== "DF")
    .sort((a, b) => (spots.get(b.id)?.depth ?? 0) - (spots.get(a.id)?.depth ?? 0));
  const slots = [
    ...BOX_SLOTS.slice(0, effects.positioning.boxRunners),
    ...EDGE_SLOTS.slice(0, effects.positioning.edgeOfBoxRunners),
  ];
  for (const slot of slots) {
    if (runners.length === 0) return;
    const y = CENTER.y + slot.lateral;
    // Slot diisi pelari terdekat agar jalur lari tidak saling menyilang.
    const gapTo = (p: PlayerSimState) => Math.abs((spots.get(p.id)?.y ?? p.pos.y) - y);
    runners.sort((a, b) => gapTo(a) - gapTo(b));
    const runner = runners.shift();
    if (runner) spots.set(runner.id, { depth: slot.depth, y });
  }
}

function shapeDefence(
  players: PlayerSimState[],
  spots: Map<string, Spot>,
  effects: ResolvedInstructionEffects,
  ballDepth: number
): void {
  const { positioning, movement } = effects;
  const depths = players.map((p) => spots.get(p.id)?.depth ?? 0);
  const average = depths.reduce((sum, depth) => sum + depth, 0) / Math.max(1, depths.length);
  for (const player of players) {
    const spot = spots.get(player.id);
    if (!spot) continue;
    const shift =
      player.role === "FW" ? positioning.engagementShift
      : player.role === "MF" ? positioning.lineShift + positioning.blockShift
      : positioning.lineShift;
    spots.set(player.id, { depth: average + (spot.depth - average) * positioning.compactnessScale + shift, y: spot.y });
  }

  if (!movement.offsideTrap || ballDepth < TRAP_MIN_BALL_DEPTH) return;
  const backLine = players.filter((p) => p.role === "DF" && spots.has(p.id));
  const trapDepth = Math.max(...backLine.map((p) => spots.get(p.id)?.depth ?? 0));
  for (const player of backLine) {
    const spot = spots.get(player.id);
    if (spot) spots.set(player.id, { depth: Math.min(trapDepth, ballDepth - 2), y: spot.y });
  }
}

/** Fungsi murni: mengembalikan salinan target yang sudah disesuaikan instruksi tiap tim. */
export function applyInstructionShape(input: InstructionShapeInput): Map<string, Vec2> {
  const { state, targets, effects, possession, lockedIds, offsideLimit } = input;
  if (possession === null) return targets;
  const result = new Map(targets);
  const carrier = state.players.find((p) => p.id === state.ball.ownerId);

  for (const team of [0, 1] as TeamIndex[]) {
    const isAttacking = team === possession;
    const ballDepth = toDepth(state.ball.pos.x, team);
    const players = state.players.filter((p) => p.teamIndex === team && p.role !== "GK" && !lockedIds.has(p.id));
    const spots = new Map<string, Spot>();
    for (const player of players) {
      const target = targets.get(player.id);
      if (target) spots.set(player.id, { depth: toDepth(target.x, team), y: target.y });
    }

    if (isAttacking) {
      for (const player of players) {
        const spot = spots.get(player.id);
        if (spot) spots.set(player.id, shapeAttacker(player, spot, effects[team], ballDepth, state.elapsedSeconds));
      }
      if (carrier && ballDepth >= FINAL_THIRD_DEPTH) fillBox(players, spots, effects[team]);
      else if (carrier) moveSupport(players, spots, carrier, effects[team].positioning.supportDistance);
      // Dijalankan terakhir agar lari bek sayap tidak ditimpa gerakan dukungan.
      for (const player of carrier ? players : []) {
        if (player.role !== "DF" || !isWide(player)) continue;
        const run = flankRunSpot(effects[team].movement.flankRun, player.basePos.y, state.ball.pos.y, ballDepth);
        if (run) spots.set(player.id, run);
      }
    } else {
      shapeDefence(players, spots, effects[team], ballDepth);
    }

    const maxDepth = isAttacking ? offsideLimit : 100;
    for (const [id, spot] of spots) {
      result.set(id, {
        x: toDepth(clamp(spot.depth, 8, maxDepth), team),
        y: clamp(spot.y, 3, PITCH_WIDTH - 3),
      });
    }
  }
  return result;
}
