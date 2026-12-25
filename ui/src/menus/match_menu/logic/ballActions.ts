// /match_menu/logic/ballActions.ts
import type { MatchEventType, MatchSimState, PlayerSimState, TeamTactics, Vec2 } from "./simTypes";
import type { ResolvedInstructionEffects } from "./team_instructions";
import {
    CENTER, PITCH_LENGTH, PITCH_WIDTH,
    attackDirection, clamp, distance, distanceToSegment, goalCenter, nextRandom, toDepth,
} from "./simMath";
import { isCounterAttack, notifyPass, offsideDepth, secondsSinceGain } from "./teamShape";
import { MAX_SHOT_DISTANCE } from "./goal_chances/shotDecision";
import {
    createPassingMetrics,
    runPassingTick,
    type MatchPlayer as PassingPlayer,
    type TeamTactics as PassingTactics,
} from "./passing_logic";
import { judgeHandball, judgeTackle } from "./rules_logic/fouls";
import { resolveOffside, snapshotOffside } from "./rules_logic/offside";
import { handleBoundary } from "./rules_logic/rulesEngine";
import { cornerTarget, penaltySpot, startRestart } from "./rules_logic/restarts";
import { resolveCornerFlight, startCornerFlight } from "./rules_logic/cornerFlight";
import { penaltyConversionChance } from "./rules_logic/shootout";
import { blockDeflection, isClearanceAllowed } from "./ballSafety";
import { endGoalKickFlight, goalKickPhase, pickAerialWinner, planGoalKick, startGoalKickFlight } from "./goalKick";

const PASS_SPEED = 20;
const SHOT_SPEED = 28;
const BALL_FRICTION = 0.6;
const CONTROL_RADIUS = 0.7;
// Bola baru ditendang belum bisa dikuasai, agar tidak dipotong lawan yang menempel
const LAUNCH_SECONDS = 0.25;
const KICKER_LOCK_SECONDS = 0.6;
const TACKLE_RADIUS = 1.6;
const TACKLE_CHANCE_PER_SECOND = 1.2;
const SAVE_CHANCE = 0.3;
const PARRY_CHANCE = 0.5;
const DEFLECTION_CHANCE = 0.5;
const CLOSE_SHOT_RATE = 16;
const LONG_SHOT_RATE = 9;
const KEEPER_REACH = 2.8;

function emit(state: MatchSimState, type: MatchEventType, player: PlayerSimState): void {
    state.events.push({ type, teamIndex: player.teamIndex, playerId: player.id, at: { ...state.ball.pos } });
}

function takeControl(state: MatchSimState, player: PlayerSimState, holdSeconds: number): void {
    endGoalKickFlight(state.memoryKey);
    state.ball = { pos: { ...player.pos }, vel: { x: 0, y: 0 }, ownerId: player.id };
    state.holdSeconds = player.role === "GK" ? Math.max(holdSeconds, 1.8) : holdSeconds;
    state.lastTouchTeam = player.teamIndex;
    state.passTargetId = null;
}

function kick(state: MatchSimState, kicker: PlayerSimState, target: Vec2, speed: number, error: number): void {
    endGoalKickFlight(state.memoryKey);
    const aimX = target.x + (nextRandom(state) - 0.5) * error;
    const aimY = target.y + (nextRandom(state) - 0.5) * error;
    const length = Math.max(0.1, Math.hypot(aimX - kicker.pos.x, aimY - kicker.pos.y));
    state.ball = {
        pos: { ...kicker.pos },
        vel: { x: ((aimX - kicker.pos.x) / length) * speed, y: ((aimY - kicker.pos.y) / length) * speed },
        ownerId: null,
    };
    state.passTargetId = null;
    state.kickerId = kicker.id;
    state.lastTouchTeam = kicker.teamIndex;
    state.kickerLockSeconds = KICKER_LOCK_SECONDS;
}

/** Nilai operan: ruang penerima, keamanan jalur, dan kemajuan ke depan. */
function findPassTarget(state: MatchSimState, carrier: PlayerSimState): { player: PlayerSimState; score: number } | null {
    const opponents = state.players.filter((p) => p.teamIndex !== carrier.teamIndex);
    // Toleransi acak: pengumpan kadang salah membaca garis offside
    const offsideLimit = offsideDepth(state, carrier.teamIndex) + nextRandom(state) * 4;
    let best: { player: PlayerSimState; score: number } | null = null;
    for (const mate of state.players) {
        if (mate.teamIndex !== carrier.teamIndex || mate.id === carrier.id) continue;
        const length = distance(carrier.pos, mate.pos);
        if (length < 5 || length > 40 || toDepth(mate.pos.x, carrier.teamIndex) > offsideLimit) continue;
        const space = Math.min(...opponents.map((o) => distance(o.pos, mate.pos)));
        const lane = Math.min(...opponents.map((o) => distanceToSegment(o.pos, carrier.pos, mate.pos)));
        const progress = (mate.pos.x - carrier.pos.x) * attackDirection(carrier.teamIndex);
        const score = Math.min(space, 10) + Math.min(lane, 6) * 1.5 + progress * 0.8 - length * 0.1;
        if (!best || score > best.score) best = { player: mate, score };
    }
    return best;
}

function attemptTackle(state: MatchSimState, carrier: PlayerSimState, dt: number, hold: number): boolean {
    // Sentuhan pertama dilindungi agar penguasaan tidak bolak-balik setiap tick
    if (state.holdSeconds > Math.max(0, hold - 0.3)) return false;
    const tackler = state.players.find(
        (p) => p.teamIndex !== carrier.teamIndex && distance(p.pos, carrier.pos) < TACKLE_RADIUS
    );
    if (!tackler || nextRandom(state) >= TACKLE_CHANCE_PER_SECOND * dt) return false;
    if (judgeTackle(state, tackler, carrier)) return true;
    takeControl(state, tackler, 0.6);
    emit(state, "tackle", tackler);
    return true;
}

const DEFAULT_PASSING_TACTICS: PassingTactics = {
    directness: "mixed",
    tempo: "standard",
    focusArea: "middle",
    workBallIntoBox: false,
    playOutFromDefence: true,
    moreRiskyPasses: false,
    takeFewerRisks: false,
    offsideEnabled: true,
};

const PASSING_METRICS = createPassingMetrics();
const HOLD_SHAPE_SECONDS = 4;
const carrierHoldSince = new WeakMap<object, { id: string; since: number }>();

function toPassingPlayer(p: PlayerSimState, offsideLineX: number, opponents: PlayerSimState[]): PassingPlayer {
    const minOppDist = opponents.length > 0
        ? Math.min(...opponents.map((o) => distance(p.pos, o.pos)))
        : 20;
    const pressure = clamp(1 - minOppDist / 7, 0, 1);
    return {
        id: p.id,
        team: p.teamIndex === 0 ? "home" : "away",
        number: Number(p.id.split("-")[1]) || 1,
        isGk: p.role === "GK",
        pos: p.pos,
        vel: p.vel,
        facingDeg: 0,
        stamina: 90,
        pressure,
        offsideLineX,
        attrs: {
            passing: 75,
            vision: 75,
            technique: 75,
            composure: 75,
            firstTouch: 75,
            anticipation: 75,
            interceptions: 72,
            weakFoot: 70,
        },
        preferredFoot: "R",
    };
}

export function actWithBall(
    state: MatchSimState,
    carrier: PlayerSimState,
    dt: number,
    tactics: TeamTactics,
    inst?: ResolvedInstructionEffects
): void {
    state.ball.pos = {
        x: clamp(carrier.pos.x + attackDirection(carrier.teamIndex) * 0.8, 0, PITCH_LENGTH),
        y: carrier.pos.y,
    };
    if (attemptTackle(state, carrier, dt, tactics.holdSeconds) || state.holdSeconds > 0) return;

    const goal = goalCenter(carrier.teamIndex);
    const range = distance(carrier.pos, goal);
    const angleDeg = Math.abs(Math.atan2(carrier.pos.y - goal.y, Math.abs(goal.x - carrier.pos.x))) * (180 / Math.PI);
    const blockersCount = state.players.filter(
        (p) => p.teamIndex !== carrier.teamIndex && p.role !== "GK" && distanceToSegment(p.pos, carrier.pos, goal) < 2.4
    ).length;
    const isPressed = state.players.some(
        (p) => p.teamIndex !== carrier.teamIndex && distance(p.pos, carrier.pos) < 4
    );
    // Hard shot gate: wajib di final third, batas jarak absolut (28m di flank, <=35m di tengah), tolak sudut sempit & koridor tertutup
    const inFinalThird = toDepth(carrier.pos.x, carrier.teamIndex) >= 68;
    const onFlank = Math.abs(carrier.pos.y - CENTER.y) > 20;
    const maxDistBonus = inst?.decision.maxShotDistBonus ?? 0;
    const maxShotDist = (onFlank ? 28 : Math.min(tactics.shootingRange, MAX_SHOT_DISTANCE)) + maxDistBonus;
    const tightAngle = angleDeg > 62 && range > 10;
    const heavilyBlocked = blockersCount >= 2 || (blockersCount >= 1 && range > 18);
    const isolatedLongShot = range > 28 && isPressed;
    const canShoot = inFinalThird && range <= maxShotDist && !tightAngle && !heavilyBlocked && !isolatedLongShot;
    const isOutsideBox = toDepth(carrier.pos.x, carrier.teamIndex) < 88.5 || Math.abs(carrier.pos.y - CENTER.y) > 20.16;
    const xgMult =
        (isOutsideBox ? inst?.decision.outsideBoxMinXgMultiplier : inst?.decision.minXgMultiplier) ?? 1;
    const shotRate = canShoot
        ? ((range < 16 ? CLOSE_SHOT_RATE : LONG_SHOT_RATE) * (blockersCount > 0 ? 0.35 : 1)) / xgMult
        : 0;
    if (shotRate > 0 && nextRandom(state) < dt * shotRate) {
        const corner = { x: goal.x, y: CENTER.y + (nextRandom(state) - 0.5) * 7 };
        kick(state, carrier, corner, SHOT_SPEED, tactics.passError + range * 0.08);
        emit(state, "shot", carrier);
        return;
    }

    const nearTouchline = Math.min(carrier.pos.y, PITCH_WIDTH - carrier.pos.y) < 10;
    const pressersNearby = state.players.filter(
        (p) => p.teamIndex !== carrier.teamIndex && distance(p.pos, carrier.pos) < 6
    ).length;
    const touchlineTrap = nearTouchline && pressersNearby >= 2;

    const tracked = carrierHoldSince.get(state.memoryKey);
    if (!tracked || tracked.id !== carrier.id) {
        carrierHoldSince.set(state.memoryKey, { id: carrier.id, since: state.elapsedSeconds });
    }
    const heldFor = state.elapsedSeconds - (carrierHoldSince.get(state.memoryKey)?.since ?? state.elapsedSeconds);
    const forcePass = heldFor >= (touchlineTrap ? 1.0 : isPressed ? 1.4 : 2.2);

    // Carry-to-pass timer: evaluasi operan lebih cepat agar tidak terjebak di touchline
    if (!forcePass && nextRandom(state) >= dt * (touchlineTrap ? 3.5 : isPressed ? 3 : 1.6)) return;

    const lineX = offsideDepth(state, carrier.teamIndex);
    const rawOpps = state.players.filter((p) => p.teamIndex !== carrier.teamIndex);
    const rawMates = state.players.filter((p) => p.teamIndex === carrier.teamIndex && p.id !== carrier.id);
    const passer = toPassingPlayer(carrier, lineX, rawOpps);
    const mates = rawMates.map((p) => toPassingPlayer(p, lineX, rawOpps));
    const opps = rawOpps.map((p) => toPassingPlayer(p, lineX, rawMates));

    if (mates.length === 0) return;
    const counterActive = isCounterAttack(state, carrier.teamIndex);
    const basePassing: PassingTactics = inst
        ? {
              ...inst.decision.passingTactics,
              focusWeight: inst.decision.focusWeight,
              crossBias: inst.decision.crossBias,
              cutbackBias: inst.decision.cutbackBias,
          }
        : DEFAULT_PASSING_TACTICS;
    const isHoldingShape =
        inst?.movement.transitionWin === "Hold Shape" &&
        secondsSinceGain(state, carrier.teamIndex) < HOLD_SHAPE_SECONDS;
    const passingTactics: PassingTactics = counterActive
        ? { ...basePassing, directness: "direct", tempo: "high", moreRiskyPasses: true }
        : isHoldingShape
          ? { ...basePassing, directness: "short", tempo: "low", moreRiskyPasses: false, takeFewerRisks: true }
          : basePassing;

    const { chosen, execution } = runPassingTick({
        matchSeed: state.randomSeed,
        tick: Math.round(state.elapsedSeconds * 10),
        passer,
        teammates: mates,
        opponents: opps,
        tactics: passingTactics,
        metrics: PASSING_METRICS,
    });
    // Tahan bola bila operan terlalu berisiko, atau sapuan muncul di luar area bertahan.
    const isRiskyPass = chosen.kind !== "clearance" && chosen.interceptRisk > 0.72;
    const isWastefulClearance =
        chosen.kind === "clearance" && !isClearanceAllowed(toDepth(carrier.pos.x, carrier.teamIndex));
    if (isRiskyPass || isWastefulClearance) {
        carrierHoldSince.set(state.memoryKey, { id: carrier.id, since: state.elapsedSeconds - 0.8 });
        return;
    }
    snapshotOffside(state, carrier);
    notifyPass(state, carrier.id);
    kick(state, carrier, execution.actualEndPos, execution.speed, 0.5);
    state.passTargetId = execution.receiverId;
    emit(state, "pass", carrier);
}

/** Kiper hanya punya satu kesempatan menepis tiap tembakan. */
function attemptSave(state: MatchSimState, previous: Vec2): boolean {
    if (Math.hypot(state.ball.vel.x, state.ball.vel.y) < 18) return false;
    const kickerTeam = state.players.find((p) => p.id === state.kickerId)?.teamIndex;
    const keeper = state.players.find(
        (p) => p.role === "GK" && p.teamIndex !== kickerTeam &&
            distanceToSegment(p.pos, previous, state.ball.pos) < KEEPER_REACH &&
            toDepth(state.ball.pos.x, p.teamIndex) < 17
    );
    if (!keeper) return false;
    if (nextRandom(state) >= SAVE_CHANCE) {
        state.kickerLockSeconds = 2;
        return false;
    }
    state.rules.pendingOffside = null;
    emit(state, "save", keeper);
    if (kickerTeam !== undefined && nextRandom(state) < PARRY_CHANCE) {
        const y = state.ball.pos.y < CENTER.y ? 0 : PITCH_WIDTH;
        startRestart(state, "CornerKick", kickerTeam, { x: toDepth(0, keeper.teamIndex), y });
        return true;
    }
    takeControl(state, keeper, 1.5);
    return true;
}

export function moveLooseBall(state: MatchSimState, dt: number, tactics: [TeamTactics, TeamTactics]): void {
    const previous = state.ball.pos;
    const decay = Math.max(0, 1 - BALL_FRICTION * dt);
    state.ball = {
        ...state.ball,
        pos: { x: previous.x + state.ball.vel.x * dt, y: previous.y + state.ball.vel.y * dt },
        vel: { x: state.ball.vel.x * decay, y: state.ball.vel.y * decay },
    };
    const lastTeam = state.lastTouchTeam;
    if (attemptSave(state, previous) || handleBoundary(state)) return;
    const flight = goalKickPhase(state.memoryKey, state.elapsedSeconds);
    if (flight === "airborne") return;
    if (flight === "landing") {
        endGoalKickFlight(state.memoryKey);
        const winner = pickAerialWinner(state.players, state.ball.pos, () => nextRandom(state));
        // Tanpa peserta duel, bola diteruskan sebagai bola liar.
        if (winner) {
            takeControl(state, winner, tactics[winner.teamIndex].holdSeconds);
            if (winner.teamIndex !== lastTeam) emit(state, "interception", winner);
            return;
        }
    }
    if (resolveCornerFlight(state, { kick, takeControl, emit })) return;
    if (state.kickerLockSeconds > KICKER_LOCK_SECONDS - LAUNCH_SECONDS) return;

    const isFastShot = Math.hypot(state.ball.vel.x, state.ball.vel.y) > 22;
    const receiver = state.players
        .filter((p) => !(p.id === state.kickerId && state.kickerLockSeconds > 0) && !(isFastShot && p.role === "GK"))
        .map((p) => ({ player: p, gap: distanceToSegment(p.pos, previous, state.ball.pos) }))
        .filter((entry) => entry.gap < (isFastShot ? 0.6 : CONTROL_RADIUS))
        .sort((a, b) => a.gap - b.gap)[0]?.player;
    if (!receiver) return;
    if (isFastShot && receiver.teamIndex !== lastTeam && judgeHandball(state, receiver)) return;
    // Hanya tembakan keras yang memantul; bola biasa dikuasai bek lewat alur di bawah.
    const isShotSpeed = Math.hypot(state.ball.vel.x, state.ball.vel.y) >= 18;
    const isBlock =
        isShotSpeed && receiver.teamIndex !== lastTeam && receiver.role !== "GK" &&
        toDepth(receiver.pos.x, receiver.teamIndex) < 25;
    if (isBlock && nextRandom(state) < DEFLECTION_CHANCE) {
        // Sentuhan terakhir berpindah, catatan offside tetap berlaku
        state.ball.vel = blockDeflection(attackDirection(receiver.teamIndex), nextRandom(state), nextRandom(state));
        state.lastTouchTeam = receiver.teamIndex;
        state.kickerId = receiver.id;
        state.kickerLockSeconds = KICKER_LOCK_SECONDS;
        state.passTargetId = null;
        return;
    }
    if (resolveOffside(state, receiver)) return;
    takeControl(state, receiver, tactics[receiver.teamIndex].holdSeconds);
    if (receiver.teamIndex !== lastTeam) emit(state, "interception", receiver);
}

/** Mengeksekusi bola mati setelah jeda penempatan selesai. */
export function takeRestart(
    state: MatchSimState,
    tactics: [TeamTactics, TeamTactics],
    inst?: [ResolvedInstructionEffects, ResolvedInstructionEffects]
): void {
    const restart = state.rules.restart;
    if (!restart) return;
    state.rules.restart = null;
    state.rules.phase = "Playing";
    const taker =
        state.players.find((p) => p.id === restart.takerId) ??
        state.players.find((p) => p.teamIndex === restart.teamIndex);
    if (!taker) return;
    const team = restart.teamIndex;

    if (restart.kind === "Penalty") {
        const keeper = state.players.find((p) => p.teamIndex !== team && p.role === "GK");
        const fallback = { composure: 10, penaltyTaking: 10, gkDiving: 10, fatigue: 0 };
        const scored = nextRandom(state) < penaltyConversionChance(
            state.rules.attributes[taker.id] ?? fallback,
            (keeper && state.rules.attributes[keeper.id]) || fallback
        );
        emit(state, "shot", taker);
        if (scored || !keeper) {
            kick(state, taker, { x: penaltySpot(team).x + attackDirection(team) * 14, y: CENTER.y + 2 }, SHOT_SPEED, 0);
            state.ball.pos = { x: goalCenter(team).x, y: CENTER.y + 2 };
            handleBoundary(state);
        } else {
            takeControl(state, keeper, 1.5);
            emit(state, "save", keeper);
        }
        return;
    }
    takeControl(state, taker, 0);
    if (restart.kind === "CornerKick" && restart.routine) {
        const target = cornerTarget(team, restart.routine, restart.spot);
        const speed =
            restart.routine === "Short"
                ? clamp(distance(taker.pos, target) * BALL_FRICTION + 9, 10, PASS_SPEED)
                : startCornerFlight(state, team, restart.routine, restart.spot, target, BALL_FRICTION);
        kick(state, taker, target, speed, restart.routine === "Short" ? 4 : 2);
        emit(state, "pass", taker);
        return;
    }
    const goal = goalCenter(team);
    if (restart.kind === "FreeKick" && distance(taker.pos, goal) < 28) {
        kick(state, taker, { x: goal.x, y: CENTER.y + (nextRandom(state) - 0.5) * 7 }, SHOT_SPEED, 4);
        emit(state, "shot", taker);
        return;
    }
    if (restart.kind === "GoalKick") {
        const style = inst?.[team].decision.passingTactics ?? DEFAULT_PASSING_TACTICS;
        const plan = planGoalKick(taker, state.players, style);
        if (!plan) {
            state.holdSeconds = tactics[team].holdSeconds;
            return;
        }
        kick(state, taker, plan.receiver.pos, plan.speed, plan.error);
        state.passTargetId = plan.receiver.id;
        if (plan.airSeconds > 0) {
            startGoalKickFlight(state.memoryKey, state.elapsedSeconds + plan.airSeconds);
        }
        emit(state, "pass", taker);
        return;
    }
    const option = findPassTarget(state, taker);
    if (!option) {
        state.holdSeconds = tactics[team].holdSeconds;
        return;
    }
    const speed = clamp(distance(taker.pos, option.player.pos) * BALL_FRICTION + 8, 9, PASS_SPEED);
    // Tidak ada offside langsung dari lemparan ke dalam, tendangan gawang, atau sepak pojok
    if (restart.kind !== "ThrowIn") snapshotOffside(state, taker);
    kick(state, taker, option.player.pos, speed, tactics[team].passError);
    state.passTargetId = option.player.id;
    emit(state, "pass", taker);
}
