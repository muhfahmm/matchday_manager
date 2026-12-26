// /match_menu/logic/teamShape.ts
import type { MatchSimState, PlayerSimState, TeamIndex, TeamTactics, Vec2 } from "./simTypes";
import type { ResolvedInstructionEffects } from "./team_instructions";
import { applyTacticalShape } from "./tactical_shape";
import { applyCounterRuns, limitCounterPressers } from "./transitionShape";
import { receiverTarget } from "./ballPickup";
import { flightLanding, goalKickPhase } from "./goalKick";
import { isKeeperHoldingBall } from "./ballActions";
import { applyKeeperDive } from "./penaltyKick";
import { drainStamina, staminaOf, staminaSpeedFactor } from "./stamina";
import { deriveFitProfile } from "./fitProfile";

const DEEP_COUNTER = { ballDepth: 72, opponentsAhead: 6 };
const NORMAL_COUNTER = { ballDepth: 62, opponentsAhead: 4 };

// Detik sejak tim merebut bola.
export function secondsSinceGain(state: MatchSimState, team: TeamIndex): number {
  const ctx = ctxOf(state);
  return ctx.elapsed - ctx.lostAt[team === 0 ? 1 : 0];
}
import { applyInstructionShape } from "./instructionShape";
import { applyCornerTargets } from "./rules_logic/cornerFlight";
import { CENTER, PITCH_LENGTH, PITCH_WIDTH, attackDirection, clamp, distance, goalCenter, toDepth } from "./simMath";

const TEAMMATE_SPACING = 3.5;
const OPPONENT_SPACING = 2.2;
const RUN_SPEED = 6.5;
const SPRINT_SPEED = 8;
const ARRIVE_RADIUS = 3;
/** Batas perubahan kecepatan (m/s²). Mengerem lebih kuat daripada berakselerasi. */
const ACCELERATION = 4.5;
const DECELERATION = 7;
/** Penerima operan sudah siap menyambut bola, jadi lebih sigap berbalik. */
const RECEIVER_AGILITY = 2;
/** Lawan sedekat ini di depan pembawa bola (di paruh sendiri) membuatnya melindungi bola. */
const SHIELD_DISTANCE = 4;
/** Tambahan pengurasan stamina saat menjalankan instruksi berintensitas tinggi. */
const COUNTER_PRESS_DRAIN = 1.5;
const COUNTER_ATTACK_DRAIN = 1.35;

/** Durasi (detik) satu rencana off-ball run dipertahankan sebelum boleh direncanakan ulang. */
const PLAN_HOLD = 1.0;
/** Jendela waktu (detik) setelah operan, selama pengirim boleh melakukan third-man run. */
const PASS_WINDOW = 2.0;
/** Fase kickoff: tanpa run, tanpa pressing, dan tidak ada pemain yang melewati garis tengah. */
const KICKOFF_HOLD = 2.5;
/** Setelah kickoff, intensitas pressing naik bertahap selama durasi ini (grace period). */
const PRESS_RAMP = 1.5;
/** Histeresis pressing: pemuncak baru hanya menggantikan presser lama jika jauh lebih dekat. */
const HANDOFF_MARGIN = 3;
/** Histeresis zona blok, dinyatakan sebagai fraksi dari CENTER.x. */
const LOW_BLOCK_ENTER = 0.6;
const LOW_BLOCK_EXIT = 0.66;
/** Kecepatan penghalusan target per detik. Makin besar makin responsif, makin kecil makin stabil. */
const TARGET_SMOOTHING = 5;

type Duty = "GK" | "CB" | "BPCB" | "FB" | "IFB" | "DM" | "CM" | "MEZ" | "W" | "FW" | "FALSE9" | "TM";
type RunKind = "OVERLAP" | "UNDERLAP" | "DECOY" | "THIRD_MAN" | "BLIND_SIDE" | "SUPPORT";
type Block = "mid" | "low";
interface Offset { dd: number; dy: number }
interface Intent extends Offset { kind: RunKind }
interface TeamCtx { block: Block; pressers: string[]; committed: number }
interface Ctx {
  elapsed: number;
  kickoffUntil: number;
  ownerTeam: TeamIndex | null;
  counterTeam: TeamIndex | null;
  counterUntil: number;
  nextPlanAt: number;
  intents: Map<string, Intent>;
  teams: [TeamCtx, TeamCtx];
  passFrom: string | null;
  passAt: number;
  smoothed: Map<string, Vec2>;
  lostAt: [number, number];
  lastPossession: TeamIndex | null;
}

/** Bentuk tiap peran saat tim menyerang: offset kedalaman dan lebar lateral. */
const DUTY_SHAPE: Record<Duty, { depth: number; width: number }> = {
  GK: { depth: 0, width: 0 },
  CB: { depth: 0, width: 0.6 },
  BPCB: { depth: 6, width: 0.5 },   // bek tengah yang melangkah ke lini tengah
  FB: { depth: 0, width: 1.0 },     // bek sayap yang melebar
  IFB: { depth: -3, width: 0.35 },  // bek sayap yang masuk ke dalam (inverted)
  DM: { depth: -3, width: 0.4 },
  CM: { depth: 0, width: 0.7 },
  MEZ: { depth: 4, width: 0.5 },    // mezzala di half-space
  W: { depth: 2, width: 1.1 },
  FW: { depth: 0, width: 0.5 },
  FALSE9: { depth: -10, width: 0.3 }, // penyerang yang turun menjadi penghubung
  TM: { depth: 0, width: 0.3 },       // target man yang menahan bola di area depan
};

/** Offset run relatif terhadap pembawa bola, sehingga run ikut bergerak bersama bola. */
const RUN_OFFSET: Record<RunKind, (side: number, index: number) => Offset> = {
  OVERLAP: (s) => ({ dd: 12, dy: s * 16 }),        // overlap di luar sayap
  UNDERLAP: (s) => ({ dd: 11, dy: -s * 12 }),      // underlap di half-space terbuka
  DECOY: (s) => ({ dd: 16, dy: -s * 4 }),          // umpan palsu untuk menarik bek tengah
  THIRD_MAN: (s) => ({ dd: 13, dy: -s * 10 }),     // third-man run setelah operan
  BLIND_SIDE: (s) => ({ dd: 16, dy: -s * 18 }),    // drift ke tiang jauh
  SUPPORT: (_s, i) => ({ dd: 7, dy: (i === 0 ? -1 : 1) * 11 }), // segitiga dukungan
};

const contexts = new WeakMap<object, Ctx>();

function ctxOf(state: MatchSimState): Ctx {
  let ctx = contexts.get(state.memoryKey);
  if (!ctx) {
    ctx = {
      elapsed: 0,
      kickoffUntil: 0,
      ownerTeam: null,
      counterTeam: null,
      counterUntil: 0,
      nextPlanAt: 0,
      intents: new Map(),
      teams: [{ block: "mid", pressers: [], committed: 1 }, { block: "mid", pressers: [], committed: 1 }],
      passFrom: null,
      passAt: -Infinity,
      smoothed: new Map(),
      lostAt: [-Infinity, -Infinity],
      lastPossession: null,
    };
    contexts.set(state.memoryKey, ctx);
  }
  // Waktu diambil dari state agar tick yang dieksekusi ulang tidak memajukan jam dua kali.
  ctx.elapsed = state.elapsedSeconds;
  return ctx;
}

const sideOf = (y: number): number => Math.sign(y - CENTER.y) || 1;
const lateralWidth = (y: number): number => Math.abs(y - CENTER.y);
const lerpV = (a: Vec2, b: Vec2, t: number): Vec2 => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

// ---------- API publik untuk event dari mesin pertandingan ----------

/** Panggil saat kickoff awal, setelah gol, atau dimulainya babak kedua. */
export function beginKickoff(state: MatchSimState): void {
  const ctx = ctxOf(state);
  ctx.kickoffUntil = ctx.elapsed + KICKOFF_HOLD;
  ctx.intents.clear();
  // Pemain baru dipindahkan ke posisi kickoff, jadi target halus yang lama dibuang.
  ctx.smoothed.clear();
}

/** Panggil saat operan dieksekusi, agar pengirim bisa melakukan third-man run. */
export function notifyPass(state: MatchSimState, passerId: string): void {
  const ctx = ctxOf(state);
  ctx.passFrom = passerId;
  ctx.passAt = ctx.elapsed;
}

/** Cek apakah tim sedang dalam fase serangan balik (counter-attack). */
export function isCounterAttack(state: MatchSimState, team: TeamIndex): boolean {
  const ctx = ctxOf(state);
  return ctx.counterTeam === team && ctx.elapsed < ctx.counterUntil;
}

/** Kedalaman bek terakhir kedua lawan (atau posisi bola) = batas offside penyerang. */
export function offsideDepth(state: MatchSimState, attackingTeam: TeamIndex): number {
  const depths = state.players
    .filter((p) => p.teamIndex !== attackingTeam)
    .map((p) => toDepth(p.pos.x, attackingTeam))
    .sort((a, b) => b - a);
  return Math.max(depths[1] ?? PITCH_LENGTH, toDepth(state.ball.pos.x, attackingTeam), PITCH_LENGTH / 2);
}

// ---------- peran (duty) ----------

const BASE_DUTY: Record<string, Duty> = { GK: "GK", CB: "CB", FB: "FB", DM: "DM", CM: "CM", W: "W", FW: "FW" };

function resolveDuties(state: MatchSimState, team: TeamIndex, attacking: boolean, ctx: Ctx): Map<string, Duty> {
  const mine = state.players.filter((p) => p.teamIndex === team);
  const duties = new Map<string, Duty>();
  for (const p of mine) duties.set(p.id, BASE_DUTY[p.role] ?? "CM");

  // Penyerang paling tengah: target man saat bertahan atau saat ada dua penyerang,
  // false 9 saat menyerang dengan hanya satu penyerang.
  const fws = mine.filter((p) => p.role === "FW");
  const centralFw = [...fws].sort((a, b) => lateralWidth(a.basePos.y) - lateralWidth(b.basePos.y))[0];
  if (centralFw) duties.set(centralFw.id, attacking && fws.length === 1 ? "FALSE9" : "TM");

  if (!attacking) return duties;

  // Bek sayap masuk ke dalam kecuali sedang melakukan overlap.
  const isFullback = (p: PlayerSimState) => p.role === "DF" && lateralWidth(p.basePos.y) > 12;
  const isCenterBack = (p: PlayerSimState) => p.role === "DF" && lateralWidth(p.basePos.y) <= 12;
  const isCentralMid = (p: PlayerSimState) => p.role === "MF" && lateralWidth(p.basePos.y) <= 14;

  for (const p of mine.filter(isFullback)) {
    duties.set(p.id, ctx.intents.get(p.id)?.kind === "OVERLAP" ? "FB" : "IFB");
  }

  // Bek tengah terdekat dengan bola menjadi ball-playing CB.
  const cbs = mine.filter(isCenterBack);
  const bp = [...cbs].sort((a, b) => distance(a.pos, state.ball.pos) - distance(b.pos, state.ball.pos))[0];
  if (bp) duties.set(bp.id, "BPCB");

  // Satu gelandang di sisi bola menjadi mezzala.
  const ballSide = sideOf(state.ball.pos.y);
  const mez = mine
    .filter((p) => isCentralMid(p) && sideOf(p.basePos.y) === ballSide)
    .sort((a, b) => lateralWidth(b.basePos.y) - lateralWidth(a.basePos.y))[0];
  if (mez) duties.set(mez.id, "MEZ");

  return duties;
}

// ---------- formasi dan blok ----------

function formationTarget(
  state: MatchSimState,
  player: PlayerSimState,
  tactics: TeamTactics,
  duty: Duty,
  attacking: boolean,
  block: Block
): Vec2 {
  const team = player.teamIndex;
  const ballDepth = toDepth(state.ball.pos.x, team);
  const baseDepth = toDepth(player.basePos.x, team);
  const shape = DUTY_SHAPE[duty];

  // Menyerang: seluruh lini naik ke depan dan memakai offset peran.
  // Bertahan: blok rendah menurunkan garis, blok menengah memakai posisi dasar.
  const isBallSideFb =
    attacking && player.role === "DF" && lateralWidth(player.basePos.y) > 12 && sideOf(player.basePos.y) === sideOf(state.ball.pos.y);
  const fbAttackBoost = isBallSideFb && ballDepth > CENTER.x ? 10 : 0;
  const lineShift = (attacking ? 19 + shape.depth : block === "low" ? -4 : 0) + fbAttackBoost;
  const rawDepth = baseDepth + (ballDepth - CENTER.x) * 0.42 + lineShift + tactics.lineShift;

  // Batas minimum kedalaman per peran agar bek & gelandang tidak menumpuk di kotak penalti
  const minDepth =
    player.role === "DF"
      ? attacking
        ? Math.max(24, ballDepth - 18)
        : block === "low" && ballDepth < 18
        ? 11
        : 16
      : player.role === "MF"
      ? attacking
        ? Math.max(ballDepth > 55 ? ballDepth - 6 : 34, ballDepth - 10)
        : block === "low" && ballDepth < 18
        ? 19
        : 24
      : attacking
      ? Math.max(48, ballDepth > 55 ? ballDepth + 4 : 48)
      : 32;

  // Bertahan dengan blok rendah lebih rapat secara lateral (kompaktness antar lini).
  const width = attacking ? shape.width : (block === "low" ? 0.68 : 0.8) * tactics.widthScale;
  const lateral = CENTER.y + (player.basePos.y - CENTER.y) * width + (state.ball.pos.y - CENTER.y) * 0.3;

  const limit = attacking && player.role === "FW" ? offsideDepth(state, team) - 0.5 : PITCH_LENGTH - 8;
  return { x: toDepth(clamp(rawDepth, minDepth, limit), team), y: clamp(lateral, 2, PITCH_WIDTH - 2) };
}

function goalkeeperTarget(state: MatchSimState, keeper: PlayerSimState): Vec2 {
  const depth = clamp(toDepth(state.ball.pos.x, keeper.teamIndex) * 0.12, 1.5, 12);
  const lateral = CENTER.y + (state.ball.pos.y - CENTER.y) * 0.25;
  return { x: toDepth(depth, keeper.teamIndex), y: lateral };
}

function updateBlocks(state: MatchSimState, ctx: Ctx, owner: PlayerSimState | undefined): void {
  for (const team of [0, 1] as TeamIndex[]) {
    const tc = ctx.teams[team];
    const defending = owner !== undefined && owner.teamIndex !== team;
    if (!defending) {
      tc.block = "mid";
      continue;
    }
    const depth = toDepth(state.ball.pos.x, team);
    if (tc.block === "mid" && depth < CENTER.x * LOW_BLOCK_ENTER) tc.block = "low";
    else if (tc.block === "low" && depth > CENTER.x * LOW_BLOCK_EXIT) tc.block = "mid";
  }
}

// ---------- off-ball runs ----------

function planRuns(
  state: MatchSimState,
  ctx: Ctx,
  owner: PlayerSimState | undefined,
  inst?: [ResolvedInstructionEffects, ResolvedInstructionEffects]
): void {
  if (!owner) {
    ctx.intents.clear();
    return;
  }
  const team = owner.teamIndex;
  const now = ctx.elapsed;

  // Buang rencana yang tidak relevan: pemain itu sendiri kini membawa bola atau berada di tim lain.
  for (const id of [...ctx.intents.keys()]) {
    const p = state.players.find((x) => x.id === id);
    if (!p || p.teamIndex !== team || id === owner.id) ctx.intents.delete(id);
  }

  // Anti-jitter: rencana hanya berubah saat fase berubah (pergantian tim)
  // atau setelah PLAN_HOLD habis. Operan dalam tim yang sama tidak memicu rencana baru.
  const phaseChanged = ctx.ownerTeam !== team;
  ctx.ownerTeam = team;
  if (phaseChanged) {
    const ballDepth = toDepth(state.ball.pos.x, team);
    const oppsBehind = state.players.filter(
      (p) => p.teamIndex !== team && p.role !== "GK" && toDepth(p.pos.x, team) > ballDepth
    ).length;
    const style = inst?.[team].movement.transitionWin ?? "Balanced";
    const limit = style === "Counter-Attack" ? DEEP_COUNTER : NORMAL_COUNTER;
    if (style !== "Hold Shape" && ballDepth < limit.ballDepth && oppsBehind <= limit.opponentsAhead) {
      ctx.counterTeam = team;
      ctx.counterUntil = now + 5.0;
    } else {
      ctx.counterTeam = null;
    }
  }
  if (ctx.counterTeam === team && now >= ctx.counterUntil) {
    ctx.counterTeam = null;
  }
  if (!phaseChanged && now < ctx.nextPlanAt) return;
  ctx.intents.clear();
  ctx.nextPlanAt = now + PLAN_HOLD;

  const side = sideOf(owner.pos.y);
  const mates = state.players.filter((p) => p.teamIndex === team && p.id !== owner.id && p.role !== "GK");
  const used = new Set<string>();
  const byDist = (list: PlayerSimState[]) =>
    [...list].sort((a, b) => distance(a.pos, owner.pos) - distance(b.pos, owner.pos));

  const assign = (kind: RunKind, pool: PlayerSimState[], index = 0) => {
    const pick = pool.find((p) => !used.has(p.id));
    if (!pick) return;
    used.add(pick.id);
    ctx.intents.set(pick.id, { kind, ...RUN_OFFSET[kind](side, index) });
  };

  const isWinger = (p: PlayerSimState) => p.role === "MF" && lateralWidth(p.basePos.y) > 14;
  const isFullback = (p: PlayerSimState) => p.role === "DF" && lateralWidth(p.basePos.y) > 12;
  const isCentralMid = (p: PlayerSimState) => p.role === "MF" && lateralWidth(p.basePos.y) <= 14;

  // Overlap: sayap atau bek sayap di sisi bola, prioritas winger dan yang paling lebar.
  assign(
    "OVERLAP",
    mates
      .filter((p) => (isWinger(p) || isFullback(p)) && sideOf(p.basePos.y) === side)
      .sort((a, b) => (isWinger(a) ? 0 : 1) - (isWinger(b) ? 0 : 1) || lateralWidth(b.basePos.y) - lateralWidth(a.basePos.y))
  );
  // Underlap: winger di sisi berlawanan masuk ke dalam.
  assign("UNDERLAP", mates.filter((p) => isWinger(p) && sideOf(p.basePos.y) !== side));
  // Decoy: penyerang bergerak menarik bek tengah.
  assign("DECOY", byDist(mates.filter((p) => p.role === "FW")));

  // Third-man: pengirim operan terakhir berlari ke ruang di depan penerima.
  const passerActive = now - ctx.passAt < PASS_WINDOW && ctx.passFrom !== null;
  if (passerActive) {
    const passer = mates.find((p) => p.id === ctx.passFrom);
    if (passer) assign("THIRD_MAN", [passer]);
  }

  // Blind-side: gelandang di sisi jauh bergerak ke tiang jauh.
  assign("BLIND_SIDE", byDist(mates.filter((p) => isCentralMid(p) && sideOf(p.basePos.y) !== side)));

  // Sisanya membentuk segitiga dukungan; jika pembawa bola terisolasi (di area lawan atau di flank),
  // gelandang terdekat melakukan transition surge / auto-outlet untuk mencegah build-up menggantung.
  const rest = byDist(mates.filter((p) => !used.has(p.id)));
  const ownerInOppHalf = toDepth(owner.pos.x, team) > CENTER.x;
  const onFlank = lateralWidth(owner.pos.y) > 18;
  if ((ownerInOppHalf || onFlank) && rest[0] && distance(rest[0].pos, owner.pos) > 15) {
    used.add(rest[0].id);
    ctx.intents.set(rest[0].id, {
      kind: "SUPPORT",
      dd: onFlank ? -10 : -4,
      dy: onFlank ? -side * 10 : -8,
    });
    if (rest[1]) {
      used.add(rest[1].id);
      ctx.intents.set(rest[1].id, {
        kind: "SUPPORT",
        dd: onFlank ? 4 : -6,
        dy: onFlank ? -side * 12 : 8,
      });
    }
  } else {
    assign("SUPPORT", rest, 0);
    assign("SUPPORT", rest, 1);
  }
}

// ---------- pressing dengan hand-off ----------

function choosePressers(state: MatchSimState, team: TeamIndex, count: number, ctx: Ctx): string[] {
  const ball = state.ball.pos;
  const outfield = state.players
    .filter((p) => p.teamIndex === team && p.role !== "GK")
    .sort((a, b) => distance(a.pos, ball) - distance(b.pos, ball));
  const nearest = outfield[0];
  const chosen: string[] = [];

  // Presser sebelumnya dipertahankan selama masih cukup dekat (histeresis).
  for (const id of ctx.teams[team].pressers) {
    if (chosen.length >= count || !nearest) break;
    const p = outfield.find((x) => x.id === id);
    if (p && distance(p.pos, ball) <= distance(nearest.pos, ball) + HANDOFF_MARGIN) chosen.push(id);
  }
  for (const p of outfield) {
    if (chosen.length >= count) break;
    if (!chosen.includes(p.id)) chosen.push(p.id);
  }
  ctx.teams[team].pressers = chosen;
  return chosen;
}

function pressProbability(ballDepth: number, presserIndex: number, count: number): number {
  // Persentase pressing vs membayangi (shadowing) berdasarkan zona lapangan & urutan presser
  const zoneBase = ballDepth > 70 ? 0.75 : ballDepth >= 35 ? 0.5 : 0.35;
  const aggressionBoost = count >= 3 ? 0.1 : count <= 1 ? -0.1 : 0;
  if (presserIndex === 0) return clamp(zoneBase + aggressionBoost, 0.2, 0.85);
  return presserIndex === 1 ? 0.25 : 0.15;
}

function addPressing(
  state: MatchSimState,
  team: TeamIndex,
  count: number,
  ctx: Ctx,
  targets: Map<string, Vec2>,
  pressFactor: number,
  isCounterPressing = false
): void {
  const ownGoal = goalCenter(team === 0 ? 1 : 0);
  const ball = state.ball.pos;
  const ballDepth = toDepth(ball.x, team);
  const distToGoal = Math.max(0.1, distance(ball, ownGoal));
  const windowBucket = Math.floor(ctx.elapsed / 1.5);

  let presserIds = choosePressers(state, team, count, ctx);
  if (isCounterPressing) {
    presserIds = limitCounterPressers(presserIds, state.players, ball);
    ctx.teams[team].pressers = presserIds;
  }
  presserIds.forEach((id, index) => {
    const base = targets.get(id);
    if (!base) return;

    // Keputusan deterministik stabil per 1.5 detik: pressing vs membayangi
    const hash = ((windowBucket * 31 + team * 17 + index * 13) % 100) / 100;
    const shouldPress = isCounterPressing || hash < pressProbability(ballDepth, index, count);

    let target: Vec2;
    if (shouldPress) {
      const cover = index * 0.12;
      target = {
        x: ball.x + (ownGoal.x - ball.x) * cover,
        y: ball.y + (ownGoal.y - ball.y) * cover,
      };
    } else {
      // Membayangi (jockey/shadow): jaga jarak 3.2m - 4.5m di sisi gawang sendiri
      const jockeyDist = Math.min(distToGoal * 0.5, 3.2 + index * 1.1);
      target = {
        x: ball.x + ((ownGoal.x - ball.x) / distToGoal) * jockeyDist,
        y: ball.y + ((ownGoal.y - ball.y) / distToGoal) * jockeyDist,
      };
    }
    // Saat grace period, presser tetap di formasi dan belum rush ke bola.
    targets.set(id, lerpV(base, target, pressFactor));
  });
}

/** Bounded lane shading 1-to-1: tiap koridor umpan hanya diklaim 1 pemain, CB dikunci di garis belakang. */
function addPassingLaneShade(
  leash: { mf: number; df: number },
  state: MatchSimState,
  defending: TeamIndex,
  owner: PlayerSimState,
  pressers: string[],
  targets: Map<string, Vec2>,
  pressFactor: number,
  isCounterPressing = false
): void {
  const openMates = state.players
    .filter((p) => p.teamIndex === owner.teamIndex && p.id !== owner.id && p.role !== "GK")
    .sort((a, b) => distance(a.pos, owner.pos) - distance(b.pos, owner.pos))
    .slice(0, 3);
  if (openMates.length === 0) return;

  const shadePoints = openMates.map((m) => lerpV(owner.pos, m.pos, 0.35));
  const claimed = new Set<string>(pressers);

  for (const pt of shadePoints) {
    let best: { p: PlayerSimState; base: Vec2; d: number } | null = null;
    for (const p of state.players) {
      if (p.teamIndex !== defending || p.role === "GK" || claimed.has(p.id)) continue;
      const isCb = p.role === "DF" && lateralWidth(p.basePos.y) <= 12;
      if (isCb) continue; // Role-lock: CB tidak ikut step-out lane shading
      const isFb = p.role === "DF" && lateralWidth(p.basePos.y) > 12;
      if (isFb && sideOf(pt.y) !== sideOf(p.basePos.y)) continue; // FB hanya tutup flank sendiri

      const base = targets.get(p.id);
      if (!base) continue;
      const d = distance(base, pt);
      if (d <= 14 && (!best || d < best.d)) {
        best = { p, base, d };
      }
    }
    if (!best) continue;
    claimed.add(best.p.id);
    const maxLeash = best.p.role === "DF" ? leash.df : leash.mf;
    const step = Math.min(best.d * 0.4, maxLeash);
    const shaded = lerpV(best.base, pt, step / Math.max(0.1, best.d));
    targets.set(best.p.id, lerpV(best.base, shaded, pressFactor));
  }
}

// ---------- target dan pergerakan ----------

function buildTargets(
  state: MatchSimState,
  tactics: [TeamTactics, TeamTactics],
  ctx: Ctx,
  owner: PlayerSimState | undefined,
  kickoff: boolean,
  pressFactor: number,
  inst?: [ResolvedInstructionEffects, ResolvedInstructionEffects]
): Map<string, Vec2> {
  const targets = new Map<string, Vec2>();
  const attackingTeam = owner?.teamIndex ?? null;

  for (const team of [0, 1] as TeamIndex[]) {
    const attacking = attackingTeam === team;
    const duties = resolveDuties(state, team, attacking, ctx);
    for (const player of state.players) {
      if (player.teamIndex !== team) continue;
      if (player.role === "GK") {
        targets.set(player.id, goalkeeperTarget(state, player));
        continue;
      }
      const duty = duties.get(player.id) ?? "CM";
      let t = formationTarget(state, player, tactics[team], duty, attacking, ctx.teams[team].block);
      if (kickoff) {
        // Saat kickoff, semua pemain tetap di setengah lapangan sendiri.
        t = { x: toDepth(Math.min(toDepth(t.x, team), CENTER.x - 4), team), y: t.y };
      }
      targets.set(player.id, t);
    }
  }

  // Saat kiper memegang bola, skip off-ball runs normal agar tim membuka bentuk build-up
  if (owner?.role === "GK") {
    ctx.intents.clear();
    if (!kickoff) {
      const t = owner.teamIndex;
      for (const p of state.players) {
        if (p.teamIndex !== t || p.role === "GK") continue;
        const side = sideOf(p.basePos.y);
        const lat = lateralWidth(p.basePos.y);
        if (p.role === "DF" && lat <= 12) {
          targets.set(p.id, { x: toDepth(16, t), y: clamp(CENTER.y + side * 11, 4, PITCH_WIDTH - 4) });
        } else if (p.role === "DF") {
          targets.set(p.id, { x: toDepth(24, t), y: clamp(CENTER.y + side * 26, 4, PITCH_WIDTH - 4) });
        } else if (p.role === "MF" && lat > 14) {
          targets.set(p.id, { x: toDepth(46, t), y: clamp(CENTER.y + side * 25, 4, PITCH_WIDTH - 4) });
        } else if (p.role === "MF") {
          targets.set(p.id, { x: toDepth(32 + (lat > 6 ? 4 : 0), t), y: clamp(CENTER.y + side * 9, 4, PITCH_WIDTH - 4) });
        } else {
          targets.set(p.id, { x: toDepth(58, t), y: clamp(CENTER.y + side * 6, 4, PITCH_WIDTH - 4) });
        }
      }
      targets.set(owner.id, goalkeeperTarget(state, owner));
      addPressing(state, owner.teamIndex === 0 ? 1 : 0, tactics[owner.teamIndex === 0 ? 1 : 0].pressers, ctx, targets, pressFactor);
      return targets;
    }
  } else if (owner && !kickoff) {
    for (const [id, intent] of ctx.intents) {
      targets.set(id, {
        x: clamp(owner.pos.x + attackDirection(owner.teamIndex) * intent.dd, 3, PITCH_LENGTH - 3),
        y: clamp(owner.pos.y + intent.dy, 2, PITCH_WIDTH - 2),
      });
    }
  }

  // Override GK Distribution: saat kiper pegang bola, buka bentuk build-up (CB split, FB wide, Winger tinggi)
  if (owner?.role === "GK" && !kickoff) {
    const t = owner.teamIndex;
    for (const p of state.players) {
      if (p.teamIndex !== t || p.role === "GK") continue;
      const side = sideOf(p.basePos.y);
      const lat = lateralWidth(p.basePos.y);
      if (p.role === "DF" && lat <= 12) {
        targets.set(p.id, { x: toDepth(16, t), y: clamp(CENTER.y + side * 11, 4, PITCH_WIDTH - 4) });
      } else if (p.role === "DF") {
        targets.set(p.id, { x: toDepth(24, t), y: clamp(CENTER.y + side * 26, 4, PITCH_WIDTH - 4) });
      } else if (p.role === "MF" && lat > 14) {
        targets.set(p.id, { x: toDepth(46, t), y: clamp(CENTER.y + side * 25, 4, PITCH_WIDTH - 4) });
      } else if (p.role === "MF") {
        targets.set(p.id, { x: toDepth(32 + (lat > 6 ? 4 : 0), t), y: clamp(CENTER.y + side * 9, 4, PITCH_WIDTH - 4) });
      } else {
        targets.set(p.id, { x: toDepth(58, t), y: clamp(CENTER.y + side * 6, 4, PITCH_WIDTH - 4) });
      }
    }
    targets.set(owner.id, goalkeeperTarget(state, owner));
    addPressing(state, owner.teamIndex === 0 ? 1 : 0, tactics[owner.teamIndex === 0 ? 1 : 0].pressers, ctx, targets, pressFactor);
    return targets;
  }

  if (!owner) {
    // Loose ball: 1 pemain terdekat tiap tim langsung mengejar bola (bukan shadowing)
    // Saat bola melayang, pengejar dan penerima menuju titik jatuh.
    const landing =
      goalKickPhase(state.memoryKey, state.elapsedSeconds) === "airborne" ? flightLanding(state.memoryKey) : undefined;
    const intercept = landing ?? {
      x: clamp(state.ball.pos.x + state.ball.vel.x * 0.35, 1, PITCH_LENGTH - 1),
      y: clamp(state.ball.pos.y + state.ball.vel.y * 0.35, 1, PITCH_WIDTH - 1),
    };
    for (const team of [0, 1] as TeamIndex[]) {
      // Selama jeda kickoff hanya tim pemilik kickoff yang mengejar bola.
      if (kickoff && team !== state.lastTouchTeam) {
        ctx.teams[team].pressers = [];
        continue;
      }
      const chaserId = choosePressers(state, team, 1, ctx)[0];
      if (chaserId) targets.set(chaserId, intercept);
    }
    if (state.passTargetId) {
      const receiver = state.players.find((p) => p.id === state.passTargetId);
      if (receiver) {
        targets.set(receiver.id, landing ?? receiverTarget(state.ball.pos, state.ball.vel, receiver.pos));
      }
    }
    return targets;
  }

  const defending: TeamIndex = owner.teamIndex === 0 ? 1 : 0;
  const lostFor = ctx.elapsed - ctx.lostAt[defending];
  const isCounterPressing = lostFor < (inst?.[defending].movement.counterPressSeconds ?? 0);
  if (isKeeperHoldingBall(state.memoryKey, owner.id)) {
    // Kiper memegang bola dengan tangan: lawan tidak boleh menekan/pressing kiper
    ctx.teams[defending].pressers = [];
    ctx.teams[defending].committed = 0;
  } else {
    addPressing(state, defending, tactics[defending].pressers + (isCounterPressing ? 1 : 0), ctx, targets, pressFactor, isCounterPressing);
    ctx.teams[defending].committed = isCounterPressing
      ? ctx.teams[defending].pressers.length
      : tactics[defending].pressers >= 3 ? 2 : 1;
    const movement = inst?.[defending].movement;
    const leash = { mf: movement?.maxLeashMf ?? 8, df: movement?.maxLeashDf ?? 4.5 };
    addPassingLaneShade(leash, state, defending, owner, ctx.teams[defending].pressers, targets, pressFactor);
  }

  // Pembawa bola menghindar ke ruang kosong jika ada lawan di depan,
  // atau melakukan shield/hold-up jika terisolasi dan ditekan.
  const nearestOpp = state.players
    .filter((p) => p.teamIndex === defending)
    .sort((a, b) => distance(a.pos, owner.pos) - distance(b.pos, owner.pos))[0];
  const nearestMate = state.players
    .filter((p) => p.teamIndex === owner.teamIndex && p.id !== owner.id && p.role !== "GK")
    .sort((a, b) => distance(a.pos, owner.pos) - distance(b.pos, owner.pos))[0];
  const isIsolated = !nearestMate || distance(nearestMate.pos, owner.pos) > 16;
  const oppDist = nearestOpp ? distance(nearestOpp.pos, owner.pos) : 99;

  const ownerDepth = toDepth(owner.pos.x, owner.teamIndex);
  const isBlockedInOwnHalf =
    nearestOpp !== undefined && oppDist < SHIELD_DISTANCE && ownerDepth < CENTER.x &&
    toDepth(nearestOpp.pos.x, owner.teamIndex) > ownerDepth;

  if (isBlockedInOwnHalf || (isIsolated && oppDist < 3.5)) {
    // Shield & hold-up: tahan posisi sambil membelakangi lawan, tunggu support naik
    targets.set(owner.id, {
      x: clamp(owner.pos.x - attackDirection(owner.teamIndex) * 1.5, 3, PITCH_LENGTH - 3),
      y: owner.pos.y,
    });
  } else {
    let evadeY = 0;
    if (nearestOpp && oppDist < 5) {
      evadeY = owner.pos.y >= nearestOpp.pos.y ? 6 : -6;
    }
    targets.set(owner.id, {
      x: toDepth(PITCH_LENGTH - 6, owner.teamIndex),
      y: clamp(owner.pos.y + (CENTER.y - owner.pos.y) * 0.35 + evadeY, 3, PITCH_WIDTH - 3),
    });
  }
  return targets;
}

function separation(player: PlayerSimState, players: PlayerSimState[]): Vec2 {
  const push = { x: 0, y: 0 };
  const inOwnThird = toDepth(player.pos.x, player.teamIndex) < 28;
  const mateSpacing = inOwnThird ? 6.0 : TEAMMATE_SPACING;
  for (const other of players) {
    const gap = distance(player.pos, other.pos);
    const spacing = other.teamIndex === player.teamIndex ? mateSpacing : OPPONENT_SPACING;
    if (other.id === player.id || gap >= spacing || gap === 0) continue;
    const strength = (spacing - gap) / spacing;
    push.x += ((player.pos.x - other.pos.x) / gap) * strength * 4;
    push.y += ((player.pos.y - other.pos.y) / gap) * strength * 4;
  }
  return push;
}

export function movePlayers(
  state: MatchSimState,
  dt: number,
  tactics: [TeamTactics, TeamTactics],
  inst?: [ResolvedInstructionEffects, ResolvedInstructionEffects]
): void {
  const ctx = ctxOf(state);
  const now = ctx.elapsed;

  const kickoff = now < ctx.kickoffUntil;
  const pressFactor = kickoff ? 0 : clamp((now - ctx.kickoffUntil) / PRESS_RAMP, 0, 1);
  const owner = state.players.find((p) => p.id === state.ball.ownerId);

  updateBlocks(state, ctx, owner);
  if (kickoff) ctx.intents.clear();
  else planRuns(state, ctx, owner, inst);

  if (owner && ctx.lastPossession !== owner.teamIndex) {
    if (ctx.lastPossession !== null) ctx.lostAt[ctx.lastPossession] = now;
    ctx.lastPossession = owner.teamIndex;
  }

  const baseTargets = buildTargets(state, tactics, ctx, owner, kickoff, pressFactor, inst);
  const shaped = kickoff
    ? baseTargets
    : applyTacticalShape(
        state,
        baseTargets,
        tactics,
        [ctx.teams[0].pressers, ctx.teams[1].pressers],
        offsideDepth,
        [0, 1].map((team) => ({
          committed: ctx.teams[team].committed,
          isRegroup: inst?.[team].movement.counterPressSeconds === 0,
        }))
      );
  const lockedIds = new Set<string>(
    ctx.lastPossession === null ? [] : ctx.teams[ctx.lastPossession === 0 ? 1 : 0].pressers
  );
  for (const id of [state.ball.ownerId, state.passTargetId]) if (id) lockedIds.add(id);
  const instructed =
    kickoff || !inst
      ? shaped
      : applyInstructionShape({
          state,
          targets: shaped,
          effects: inst,
          possession: ctx.lastPossession,
          lockedIds,
          offsideLimit: ctx.lastPossession === null ? PITCH_LENGTH : offsideDepth(state, ctx.lastPossession) - 0.5,
        });
  const attacker = ctx.lastPossession;
  const isBreaking =
    !kickoff && attacker !== null && isCounterAttack(state, attacker) &&
    inst?.[attacker].movement.transitionWin === "Counter-Attack";
  const countered = isBreaking
    ? applyCounterRuns(state.players, attacker, state.ball.pos, offsideDepth(state, attacker) - 0.5, lockedIds, instructed)
    : instructed;
  const raw = applyCornerTargets(state, countered);

  // Pengejar bola liar bergerak tegas: tanpa penghalusan, perlambatan, atau dorongan pemisah.
  const seekers = new Set<string>(owner ? [] : ctx.teams.flatMap((team) => team.pressers));
  if (!owner && state.passTargetId) seekers.add(state.passTargetId);

  // Penghalusan target: mencegah target berloncatan karena perubahan kecil antar tick.
  const smoothBlend = Math.min(1, dt * TARGET_SMOOTHING);
  const targets = new Map<string, Vec2>();
  for (const [id, t] of raw) {
    const prev = ctx.smoothed.get(id) ?? t;
    const s = seekers.has(id) ? t : lerpV(prev, t, smoothBlend);
    ctx.smoothed.set(id, s);
    targets.set(id, s);
  }

  // Stamina: gaya bermain, konteks laga (babak kedua/tertinggal), duel fisik, pressing, overlap, dan sweeper-keeper.
  drainStamina(state.memoryKey, now, state.players, (player) => {
    const team = player.teamIndex;
    const movement = inst?.[team].movement;
    let scale = movement?.fatigueDrainScale ?? 1;
    if (state.rules.period >= 2) scale *= 1.18;
    const myScore = team === 0 ? state.homeScore : state.awayScore;
    const oppScore = team === 0 ? state.awayScore : state.homeScore;
    if (myScore < oppScore) scale *= 1.12;

    const depth = toDepth(player.pos.x, team);
    if (player.role === "GK") {
      // Sweeper-keeper keluar jauh dari kotak penalti menguras lebih banyak
      return depth > 16.5 ? scale * 1.5 : scale;
    }

    const isPresser = ctx.teams[team].pressers.includes(player.id);
    const isCounterPressing =
      ctx.lastPossession !== null && ctx.lastPossession !== team &&
      now - ctx.lostAt[team] < (movement?.counterPressSeconds ?? 0) &&
      isPresser;
    if (isCounterPressing) scale *= COUNTER_PRESS_DRAIN;
    else if (isPresser) scale *= 1.15;

    if (ctx.lastPossession === team && isCounterAttack(state, team)) scale *= COUNTER_ATTACK_DRAIN;

    // Duel fisik berulang / dribble progresif di bawah tekanan
    const isCarrier = player.id === state.ball.ownerId;
    const duelRadius = isCarrier ? 4.5 : 2.8;
    const inPhysicalDuel = state.players.some(
      (o) => o.teamIndex !== team && distance(o.pos, player.pos) <= duelRadius
    );
    if (inPhysicalDuel) scale *= 1.25;

    // Bek sayap naik tinggi (overlap/underlap) & penyerang lari decoy di sepertiga akhir
    if (player.role === "DF" && depth > 65) scale *= 1.2;
    if (player.role === "FW" && depth > 75 && Math.hypot(player.vel.x, player.vel.y) > 5) scale *= 1.15;

    return scale;
  });

  const snapshot = state.players;
  state.players = snapshot.map((player) => {
    const target = targets.get(player.id) ?? player.basePos;
    const isSeeker = seekers.has(player.id);
    const fitProfile = deriveFitProfile(player, staminaOf(state.memoryKey, player.id));
    // Pemain out-of-fit lebih menempel ke anchor formasi (tanpa mengganggu pengejar bola)
    const anchoredTarget =
      !isSeeker && fitProfile.roamingScale < 1
        ? lerpV(player.basePos, target, fitProfile.roamingScale)
        : target;
    const gap = distance(player.pos, anchoredTarget);
    const isCarrier = player.id === state.ball.ownerId;
    const sprintMult = inst ? inst[player.teamIndex].movement.sprintBlend : 1;
    const isRecovering = inst && ctx.lastPossession !== null && player.teamIndex !== ctx.lastPossession;
    const recoveryMult = isRecovering ? inst[player.teamIndex].movement.recoveryBlend : 1;
    const freshness = staminaSpeedFactor(staminaOf(state.memoryKey, player.id));
    const oppTeam = player.teamIndex === 0 ? 1 : 0;
    const oppHighLine = (inst?.[oppTeam].positioning.lineShift ?? 0) > 0;
    const isBreakingNow =
      ctx.lastPossession === player.teamIndex &&
      isCounterAttack(state, player.teamIndex) &&
      inst?.[player.teamIndex].movement.transitionWin === "Counter-Attack";
    const counterMatchupMult = isBreakingNow && oppHighLine ? 1.08 : 1;
    const fitFactor = (0.92 + ((player.playstyleFit ?? 50) / 100) * 0.16) * (player.positionFit ?? 1);
    const topSpeed =
      (isCarrier ? RUN_SPEED * 1.3 : gap > 10 ? SPRINT_SPEED : RUN_SPEED) *
      sprintMult *
      recoveryMult *
      freshness *
      counterMatchupMult *
      fitFactor;
    const speed = isSeeker ? topSpeed : topSpeed * Math.min(1, gap / ARRIVE_RADIUS);
    const push = isSeeker ? { x: 0, y: 0 } : separation(player, snapshot);
    const desiredX = gap > 0 ? ((target.x - player.pos.x) / gap) * speed + push.x : push.x;
    const desiredY = gap > 0 ? ((target.y - player.pos.y) / gap) * speed + push.y : push.y;
    // Inersia: perubahan kecepatan dibatasi, sehingga berbalik arah harus mengerem dulu.
    const deltaX = desiredX - player.vel.x;
    const deltaY = desiredY - player.vel.y;
    const delta = Math.hypot(deltaX, deltaY);
    const isBraking = deltaX * player.vel.x + deltaY * player.vel.y < 0;
    const agility = player.id === state.passTargetId ? RECEIVER_AGILITY : 1;
    const maxChange = (isBraking ? DECELERATION : ACCELERATION * freshness) * agility * dt;
    const blend = delta > maxChange ? maxChange / delta : 1;
    const vel = { x: player.vel.x + deltaX * blend, y: player.vel.y + deltaY * blend };
    const pos = {
      x: clamp(player.pos.x + vel.x * dt, 0.5, PITCH_LENGTH - 0.5),
      y: clamp(player.pos.y + vel.y * dt, 0.5, PITCH_WIDTH - 0.5),
    };
    return { ...player, pos, vel };
  });
  // Lompatan kiper saat penalti mengalahkan gerakan posisi biasa
  state.players = applyKeeperDive(state.memoryKey, now, state.players);
}