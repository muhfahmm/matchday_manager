// /match_menu/logic/tactical_shape.ts
import type { MatchSimState, PlayerSimState, TeamIndex, TeamTactics, Vec2 } from "./simTypes";
import { CENTER, PITCH_LENGTH, PITCH_WIDTH, clamp, distance, toDepth } from "./simMath";

/** Jarak prediksi (detik) untuk membaca arah bola dan arah dribel. */
const READ_AHEAD = 0.6;
/** Lawan sedekat ini (meter) membuat pembawa bola dianggap tertekan. */
const PRESSURE_RADIUS = 9;
const WINGER_LATERAL = 14;
const FULLBACK_LATERAL = 12;
const FLANK_BALL_LATERAL = 18;
const MARKED_OPTIONS = 4;
const LANE_POINT = 0.6;
const LANE_LEASH = 12;
/** Geseran maksimum untuk menutup jalur operan, agar struktur lini tidak rusak. */
const LANE_NUDGE = 4;
const DEFENDER_GAP = 8;
const MIDFIELD_GAP = 10;

type Line = "CB" | "FB" | "CM" | "W" | "FW";

const possessionMemory = new WeakMap<object, TeamIndex>();

const flankOf = (y: number): number => Math.sign(y - CENTER.y) || 1;
const wideness = (y: number): number => Math.abs(y - CENTER.y);
const lerp = (from: Vec2, to: Vec2, t: number): Vec2 => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });

function lineOf(player: PlayerSimState): Line {
  if (player.role === "FW") return "FW";
  if (player.role === "DF") return wideness(player.basePos.y) > FULLBACK_LATERAL ? "FB" : "CB";
  return wideness(player.basePos.y) > WINGER_LATERAL ? "W" : "CM";
}

const byDistanceTo = (point: Vec2) => (a: PlayerSimState, b: PlayerSimState): number =>
  distance(a.pos, point) - distance(b.pos, point);

/** Titik yang dibaca pemain: posisi bola beberapa saat ke depan, bukan posisi sekarang. */
function readBallPoint(state: MatchSimState, carrier: PlayerSimState | undefined): Vec2 {
  const origin = carrier ? carrier.pos : state.ball.pos;
  const velocity = carrier ? carrier.vel : state.ball.vel;
  return {
    x: clamp(origin.x + velocity.x * READ_AHEAD, 1, PITCH_LENGTH - 1),
    y: clamp(origin.y + velocity.y * READ_AHEAD, 1, PITCH_WIDTH - 1),
  };
}

/** Saat operan masih melayang, penguasaan tidak dianggap hilang. */
function readPossession(state: MatchSimState, carrier: PlayerSimState | undefined): TeamIndex | undefined {
  const receiver = state.players.find((p) => p.id === state.passTargetId);
  const team = carrier?.teamIndex ?? receiver?.teamIndex ?? possessionMemory.get(state.memoryKey);
  if (team !== undefined) possessionMemory.set(state.memoryKey, team);
  return team;
}

function shapeAttack(
  state: MatchSimState,
  team: TeamIndex,
  ball: Vec2,
  carrier: PlayerSimState | undefined,
  tactics: TeamTactics,
  maxDepth: number,
  targets: Map<string, Vec2>
): void {
  const ballDepth = toDepth(ball.x, team);
  const ballFlank = flankOf(ball.y);
  const isPressured =
    carrier !== undefined &&
    state.players.some((p) => p.teamIndex !== team && distance(p.pos, carrier.pos) < PRESSURE_RADIUS);
  const mates = state.players.filter((p) => p.teamIndex === team && p.role !== "GK" && p.id !== carrier?.id);

  const place = (player: PlayerSimState, depth: number, y: number) => {
    targets.set(player.id, {
      x: toDepth(clamp(depth + tactics.lineShift, 14, maxDepth), team),
      y: clamp(y, 3, PITCH_WIDTH - 3),
    });
  };

  // Gelandang terdekat menjadi opsi operan pendek; sisanya mengisi half-space di depan bola.
  const centralMids = mates.filter((p) => lineOf(p) === "CM").sort(byDistanceTo(ball));
  const [support, ...runners] = centralMids;
  if (support) {
    const towardInside = wideness(ball.y) > FLANK_BALL_LATERAL ? -ballFlank : flankOf(support.basePos.y);
    place(support, ballDepth - 3, ball.y + towardInside * 10);
  }
  runners
    .sort((a, b) => a.basePos.y - b.basePos.y)
    .forEach((runner, index) => {
      const flank = runners.length === 1 ? flankOf(runner.basePos.y) : index % 2 === 0 ? -1 : 1;
      place(runner, ballDepth + 14, CENTER.y + flank * 11);
    });

  const forwards = mates.filter((p) => lineOf(p) === "FW");
  forwards.forEach((forward, index) => {
    const offset = forwards.length > 1 ? (index % 2 === 0 ? -8 : 8) : -ballFlank * 6;
    place(forward, ballDepth + 18, CENTER.y + offset);
  });

  for (const player of mates) {
    const line = lineOf(player);
    const flank = flankOf(player.basePos.y);
    const isBallSide = flank === ballFlank;
    if (line === "W") {
      // Sayap sisi jauh turun menjadi jalan keluar hanya ketika pembawa bola ditekan.
      if (isPressured && !isBallSide) place(player, ballDepth - 4, CENTER.y + flank * 9);
      else place(player, ballDepth + 18, CENTER.y + flank * 27 * tactics.widthScale);
    } else if (line === "FB") {
      place(player, ballDepth - (isBallSide ? 3 : 10), CENTER.y + flank * 24 * tactics.widthScale);
    } else if (line === "CB") {
      place(player, Math.min(ballDepth - 20, 55), CENTER.y + flank * 9 + (ball.y - CENTER.y) * 0.2);
    }
  }
}

/** Menjaga urutan kiri-kanan dan jarak minimum antar pemain dalam satu lini. */
function spaceOut(line: PlayerSimState[], gap: number, targets: Map<string, Vec2>): void {
  const ordered = [...line].sort((a, b) => a.basePos.y - b.basePos.y);
  const ys = ordered.map((p) => targets.get(p.id)?.y ?? p.basePos.y);
  for (let i = 1; i < ys.length; i += 1) ys[i] = Math.max(ys[i], ys[i - 1] + gap);
  for (let i = ys.length - 1; i >= 0; i -= 1) {
    const ceiling = i === ys.length - 1 ? PITCH_WIDTH - 3 : ys[i + 1] - gap;
    ys[i] = clamp(ys[i], 3, ceiling);
  }
  ordered.forEach((player, i) => {
    const target = targets.get(player.id);
    if (target) targets.set(player.id, { x: target.x, y: ys[i] });
  });
}

function shapeDefence(
  state: MatchSimState,
  team: TeamIndex,
  ball: Vec2,
  tactics: TeamTactics,
  busyIds: Set<string>,
  targets: Map<string, Vec2>
): void {
  const ballDepth = toDepth(ball.x, team);
  const isDeep = ballDepth < 25;
  const defenders = state.players.filter((p) => p.teamIndex === team && p.role !== "GK" && !busyIds.has(p.id));

  // Blok bergerak sebagai satu kesatuan: naik-turun mengikuti bola dan bergeser ke sisi bola.
  for (const player of defenders) {
    const line = lineOf(player);
    const lateral = CENTER.y + (player.basePos.y - CENTER.y) * 0.75 * tactics.widthScale + (ball.y - CENTER.y) * 0.3;
    const ballGap = Math.abs(lateral - ball.y);
    let depth: number;
    if (line === "FW") {
      depth = clamp(ballDepth - 2, 30, 75);
    } else if (line === "CM" || line === "W") {
      // Sayap sedikit lebih tinggi dari gelandang tengah; yang dekat bola melangkah maju.
      const step = (line === "W" ? 3 : 0) + (ballGap < 12 ? 3 : 0);
      depth = clamp(ballDepth - 13, isDeep ? 17 : 24, 66) + step;
    } else {
      // Garis belakang melengkung: bek dekat bola naik, bek jauh turun memberi cover.
      const step = 4 - clamp(ballGap * 0.18, 0, 7);
      depth = clamp(ballDepth - 24, isDeep ? 11 : 16, 50) + step;
    }
    targets.set(player.id, {
      x: toDepth(clamp(depth + tactics.lineShift, 8, 80), team),
      y: clamp(lateral, 3, PITCH_WIDTH - 3),
    });
  }

  // Tutup jalur operan terdekat. Bek tidak ikut agar garis belakang tidak berlubang.
  const options = state.players
    .filter((p) => p.teamIndex !== team && p.role !== "GK" && distance(p.pos, ball) > 4)
    .sort(byDistanceTo(ball))
    .slice(0, MARKED_OPTIONS);
  const free = new Set(defenders.filter((p) => p.role !== "DF").map((p) => p.id));

  for (const option of options) {
    const lanePoint = lerp(ball, option.pos, LANE_POINT);
    let closestId: string | undefined;
    let closestGap = LANE_LEASH;
    for (const id of free) {
      const shaped = targets.get(id);
      if (!shaped) continue;
      const gap = distance(shaped, lanePoint);
      if (gap <= closestGap) {
        closestId = id;
        closestGap = gap;
      }
    }
    if (closestId === undefined) continue;
    free.delete(closestId);
    const shaped = targets.get(closestId);
    if (shaped) targets.set(closestId, lerp(shaped, lanePoint, Math.min(1, LANE_NUDGE / Math.max(0.1, closestGap))));
  }

  spaceOut(defenders.filter((p) => p.role === "DF"), DEFENDER_GAP, targets);
  spaceOut(defenders.filter((p) => p.role === "MF"), MIDFIELD_GAP, targets);
}

/**
 * Menimpa target pemain tanpa bola sesuai pola menyerang dan bertahan.
 * Pembawa bola, penerima operan, presser, dan kiper tetap memakai target dari mesin lama.
 */
export function applyTacticalShape(
  state: MatchSimState,
  baseTargets: Map<string, Vec2>,
  tactics: [TeamTactics, TeamTactics],
  pressersByTeam: [string[], string[]],
  offsideDepth: (state: MatchSimState, team: TeamIndex) => number
): Map<string, Vec2> {
  const carrier = state.players.find((p) => p.id === state.ball.ownerId);
  const attacking = readPossession(state, carrier);
  // Build-up kiper sudah memiliki bentuk khusus di buildTargets.
  if (attacking === undefined || carrier?.role === "GK") return baseTargets;

  const defending: TeamIndex = attacking === 0 ? 1 : 0;
  const ball = readBallPoint(state, carrier);
  const targets = new Map(baseTargets);
  const chasers = carrier ? [] : [...pressersByTeam[0], ...pressersByTeam[1]];
  const receiverId = carrier ? null : state.passTargetId;

  const attackTargets = new Map<string, Vec2>();
  shapeAttack(state, attacking, ball, carrier, tactics[attacking], offsideDepth(state, attacking) - 0.5, attackTargets);
  for (const [id, target] of attackTargets) {
    if (id !== receiverId && !chasers.includes(id)) targets.set(id, target);
  }

  // Hanya presser pertama yang keluar dari lini; presser tambahan menumpuk di jalur yang sama.
  const busyIds = new Set([...pressersByTeam[defending].slice(0, 1), ...chasers]);
  if (receiverId) busyIds.add(receiverId);
  shapeDefence(state, defending, ball, tactics[defending], busyIds, targets);
  return targets;
}