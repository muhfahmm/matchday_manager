// /match_menu/logic/ballActions.ts
import type { MatchEventType, MatchSimState, PlayerSimState, TeamTactics, Vec2 } from "./simTypes";
import type { ResolvedInstructionEffects } from "./team_instructions";
import {
    CENTER, PITCH_LENGTH, PITCH_WIDTH,
    attackDirection, clamp, distance, distanceToSegment, goalCenter, nextRandom, toDepth,
} from "./simMath";
import { beginKickoff, isCounterAttack, notifyPass, offsideDepth, secondsSinceGain } from "./teamShape";
import { MAX_SHOT_DISTANCE } from "./goal_chances/shotDecision";
import {
    createPassingMetrics,
    runPassingTick,
    type MatchPlayer as PassingPlayer,
    type TeamTactics as PassingTactics,
} from "./passing_logic";
import { judgeHandball, judgeTackle } from "./rules_logic/fouls";
import { resolveOffside, snapshotOffside } from "./rules_logic/offside";
import { clearDirectRestart, handleBoundary, markDirectRestart } from "./rules_logic/rulesEngine";
import { cornerTarget, penaltySpot, startRestart } from "./rules_logic/restarts";
import { resolveCornerFlight, startCornerFlight } from "./rules_logic/cornerFlight";
import { blockDeflection, isClearanceAllowed } from "./ballSafety";
import {
    endGoalKickFlight, goalKickPhase, pickAerialWinner, planGoalKick, predictPosition,
    startBallFlight, startGoalKickFlight, travelSeconds,
} from "./goalKick";
import { staminaOf } from "./stamina";
import { deriveFitProfile } from "./fitProfile";
import { activePenalty, applyKeeperDive, endPenalty, planPenalty, startPenalty } from "./penaltyKick";
import { controlRadius } from "./ballPickup";

const PASS_SPEED = 20;
const SHOT_SPEED = 28;
const BALL_FRICTION = 0.6;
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
// Umpan dianggap lambung bila cukup tinggi dan cukup jauh
const LOFT_MIN_PEAK = 2;
const LOFT_MIN_DISTANCE = 18;
const LANDING_MARGIN_SECONDS = 0.2;
// Umpan keras tidak boleh membuat radius kontrol menyusut seperti tembakan
const MAX_PASS_CONTROL_SPEED = 18;

// Menandai bola liar yang berasal dari operan (bukan tembakan/sundulan/pantulan)
const passBalls = new WeakMap<object, boolean>();

function emit(state: MatchSimState, type: MatchEventType, player: PlayerSimState): void {
    state.events.push({ type, teamIndex: player.teamIndex, playerId: player.id, at: { ...state.ball.pos } });
}

const gkHoldingHands = new WeakMap<object, string>();

/** True jika kiper sedang memegang bola dengan tangan (tidak boleh di-press/ditekel lawan). */
export function isKeeperHoldingBall(matchKey: object, ownerId: string | null): boolean {
    return ownerId !== null && gkHoldingHands.get(matchKey) === ownerId;
}

function takeControl(state: MatchSimState, player: PlayerSimState, holdSeconds: number, inHands = false): void {
    endPenalty(state.memoryKey);
    endGoalKickFlight(state.memoryKey);
    clearDirectRestart(state.memoryKey);
    if (player.role === "GK" && inHands) gkHoldingHands.set(state.memoryKey, player.id);
    else gkHoldingHands.delete(state.memoryKey);
    state.ball = { pos: { ...player.pos }, vel: { x: 0, y: 0 }, ownerId: player.id };
    state.holdSeconds = player.role === "GK" ? Math.max(holdSeconds, 1.8) : holdSeconds;
    state.lastTouchTeam = player.teamIndex;
    state.passTargetId = null;
}

function kick(
    state: MatchSimState, kicker: PlayerSimState, target: Vec2, speed: number, error: number, isPass = false
): void {
    endGoalKickFlight(state.memoryKey);
    passBalls.set(state.memoryKey, isPass);
    endPenalty(state.memoryKey);
    gkHoldingHands.delete(state.memoryKey);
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
function findPassTarget(state: MatchSimState, carrier: PlayerSimState, randomize = false): { player: PlayerSimState; score: number } | null {
    const opponents = state.players.filter((p) => p.teamIndex !== carrier.teamIndex);
    // Toleransi acak: pengumpan kadang salah membaca garis offside
    const offsideLimit = offsideDepth(state, carrier.teamIndex) + nextRandom(state) * 4;
    const options: { player: PlayerSimState; score: number }[] = [];
    for (const mate of state.players) {
        if (mate.teamIndex !== carrier.teamIndex || mate.id === carrier.id) continue;
        const length = distance(carrier.pos, mate.pos);
        if (length < 5 || length > 40 || toDepth(mate.pos.x, carrier.teamIndex) > offsideLimit) continue;
        const space = Math.min(...opponents.map((o) => distance(o.pos, mate.pos)));
        const lane = Math.min(...opponents.map((o) => distanceToSegment(o.pos, carrier.pos, mate.pos)));
        const progress = (mate.pos.x - carrier.pos.x) * attackDirection(carrier.teamIndex);
        const score = Math.min(space, 10) + Math.min(lane, 6) * 1.5 + progress * 0.8 - length * 0.1;
        options.push({ player: mate, score });
    }
    if (options.length === 0) return null;
    options.sort((a, b) => b.score - a.score);
    if (!randomize) return options[0];
    const nearTop = options.filter((o) => options[0].score - o.score <= 3).slice(0, 3);
    return nearTop[Math.floor(nextRandom(state) * nearTop.length)] ?? options[0];
}

function attemptTackle(state: MatchSimState, carrier: PlayerSimState, dt: number, hold: number): boolean {
    if (isKeeperHoldingBall(state.memoryKey, carrier.id)) return false;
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

function toPassingPlayer(
    p: PlayerSimState, offsideLineX: number, opponents: PlayerSimState[], stamina: number
): PassingPlayer {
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
        stamina,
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
    if (
        carrier.role === "GK" &&
        (inst?.movement.transitionWin === "Counter-Attack" || inst?.decision.passingTactics.tempo === "high")
    ) {
        state.holdSeconds = Math.min(state.holdSeconds, 0.7);
    }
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
    // Kreativitas: pemain ekspresif lebih lama menggiring, pemain disiplin lebih cepat melepas bola
    const dribble = inst?.decision.dribbleBias ?? 1;
    const tempo = inst?.decision.passingTactics.tempo ?? "standard";
    const tempoRate = tempo === "high" ? 1.3 : tempo === "low" ? 0.75 : 1;
    const forcePass = heldFor >= (touchlineTrap ? 1.0 : ((isPressed ? 1.4 : 2.2) * dribble) / tempoRate);

    // Carry-to-pass timer: evaluasi operan lebih cepat agar tidak terjebak di touchline
    const passRate = touchlineTrap ? 3.5 : ((isPressed ? 3 : 1.6) * tempoRate) / dribble;
    if (!forcePass && nextRandom(state) >= dt * passRate) return;

    const lineX = offsideDepth(state, carrier.teamIndex);
    const rawOpps = state.players.filter((p) => p.teamIndex !== carrier.teamIndex);
    const rawMates = state.players.filter((p) => p.teamIndex === carrier.teamIndex && p.id !== carrier.id);
    const convert = (p: PlayerSimState, others: PlayerSimState[]) =>
        toPassingPlayer(p, lineX, others, staminaOf(state.memoryKey, p.id));
    const passer = convert(carrier, rawOpps);
    const mates = rawMates.map((p) => convert(p, rawOpps));
    const opps = rawOpps.map((p) => convert(p, rawMates));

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
    const carrierFit = deriveFitProfile(carrier, staminaOf(state.memoryKey, carrier.id));
    const passingTactics: PassingTactics = counterActive
        ? { ...basePassing, directness: "direct", tempo: "high", moreRiskyPasses: true }
        : isHoldingShape || carrierFit.safeFallback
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
    // Tahan bola bila operan terlalu berisiko, sapuan di luar area bertahan, atau ruang di depan masih terbuka lebar.
    const dir = attackDirection(carrier.teamIndex);
    const hasOpenSpaceAhead =
        carrier.role !== "GK" &&
        !isPressed &&
        toDepth(carrier.pos.x, carrier.teamIndex) < 88 &&
        !rawOpps.some((o) => {
            const ahead = (o.pos.x - carrier.pos.x) * dir;
            return ahead > -1 && ahead < 11 && Math.abs(o.pos.y - carrier.pos.y) < 7;
        });
    const shouldCarryForward = hasOpenSpaceAhead && chosen.progressionGain <= 4;
    const isRiskyPass = chosen.kind !== "clearance" && chosen.interceptRisk > 0.72;
    const isWastefulClearance =
        chosen.kind === "clearance" && !isClearanceAllowed(toDepth(carrier.pos.x, carrier.teamIndex));
    if (isRiskyPass || isWastefulClearance || shouldCarryForward) {
        carrierHoldSince.set(state.memoryKey, { id: carrier.id, since: state.elapsedSeconds - 0.8 });
        return;
    }
    snapshotOffside(state, carrier);
    notifyPass(state, carrier.id);
    const errorScale = inst?.decision.passErrorScale ?? 1;
    // Serangan balik bermain terburu-buru, minimal seakurat tempo tinggi
    const rawSpread = counterActive ? Math.max(errorScale, 1.12) : errorScale;
    // Umpan pendek tidak diperlebar lagi melewati batas sebaran di executePass
    const kind: string = chosen.kind;
    const spread = kind === "short" || kind === "backpass" ? Math.min(rawSpread, 1) : rawSpread;
    const { aimPos } = execution;
    const target = {
        x: aimPos.x + (execution.actualEndPos.x - aimPos.x) * spread,
        y: aimPos.y + (execution.actualEndPos.y - aimPos.y) * spread,
    };
    const loft = inst?.decision.loftScale ?? 1;
    const peak = execution.zPeak * loft;
    const length = distance(carrier.pos, target);
    const isLofted = peak >= LOFT_MIN_PEAK && length >= LOFT_MIN_DISTANCE;
    // Umpan yang lebih melambung bergerak lebih lambat, jadi lebih lama di udara
    const speed = isLofted
        ? BALL_FRICTION * length + (execution.speed - BALL_FRICTION * length) / Math.sqrt(loft)
        : execution.speed;
    // Sebaran sudah ada di execution.actualEndPos, jadi tidak diacak lagi
    kick(state, carrier, target, speed, 0, true);
    state.passTargetId = execution.receiverId;
    if (isLofted) {
        const airSeconds = travelSeconds(length, speed) - LANDING_MARGIN_SECONDS;
        startBallFlight(state.memoryKey, {
            startedAt: state.elapsedSeconds,
            landsAt: state.elapsedSeconds + airSeconds,
            peak,
            landing: predictPosition(state.ball.pos, state.ball.vel, airSeconds),
        });
    }
    emit(state, "pass", carrier);
}

/** Kiper hanya punya satu kesempatan menepis tiap tembakan. */
function attemptSave(state: MatchSimState, previous: Vec2): boolean {
    if (passBalls.get(state.memoryKey) || Math.hypot(state.ball.vel.x, state.ball.vel.y) < 18) return false;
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
        if (nextRandom(state) < 0.5) {
            // Rebound scramble: bola muntah ke dalam kotak penalti
            const outDir = attackDirection(keeper.teamIndex);
            const speed = 9 + nextRandom(state) * 3;
            state.ball = {
                pos: { ...state.ball.pos },
                vel: { x: outDir * speed, y: (nextRandom(state) - 0.5) * 12 },
                ownerId: null,
            };
            state.lastTouchTeam = keeper.teamIndex;
            state.kickerId = keeper.id;
            state.kickerLockSeconds = KICKER_LOCK_SECONDS;
            state.passTargetId = null;
            return true;
        }
        const y = state.ball.pos.y < CENTER.y ? 0 : PITCH_WIDTH;
        startRestart(state, "CornerKick", kickerTeam, { x: toDepth(0, keeper.teamIndex), y });
        return true;
    }
    takeControl(state, keeper, 1.5, true);
    return true;
}

/** Penalti: tunggu bola fisik mencapai kiper atau garis gawang; pemain lain tidak bisa memotong. */
function resolvePenaltyFlight(state: MatchSimState): void {
    const penalty = activePenalty(state.memoryKey);
    if (!penalty) return;
    const { plan, team, keeperId } = penalty;
    const goalX = goalCenter(team).x;
    const planeX = plan.outcome === "saved" ? plan.divePos.x : goalX;
    const direction = attackDirection(team);
    const arrived = (state.ball.pos.x - planeX) * direction >= 0;
    state.players = applyKeeperDive(state.memoryKey, state.elapsedSeconds, state.players, arrived);
    if (!arrived) return;
    endPenalty(state.memoryKey);

    // Kunci bola di titik potong agar langkah tick yang besar tidak menggeser hasil di dekat tiang
    const spot = penaltySpot(team);
    const ratio = (planeX - spot.x) / (goalX - spot.x);
    state.ball.pos = { x: planeX, y: spot.y + (plan.target.y - spot.y) * ratio };

    const keeper = state.players.find((p) => p.id === keeperId);
    if (plan.outcome === "saved" && keeper) {
        state.rules.pendingOffside = null;
        emit(state, "save", keeper);
        if (nextRandom(state) < PARRY_CHANCE) {
            const y = state.ball.pos.y < CENTER.y ? 0 : PITCH_WIDTH;
            startRestart(state, "CornerKick", team, { x: toDepth(0, keeper.teamIndex), y });
        } else {
            takeControl(state, keeper, 1.5);
        }
        return;
    }
    // Sedikit melewati garis agar mesin aturan menilai gol atau bola keluar
    state.ball.pos.x = goalX + direction * 0.1;
    handleBoundary(state);
}

export function moveLooseBall(state: MatchSimState, dt: number, tactics: [TeamTactics, TeamTactics]): void {
    const previous = state.ball.pos;
    const decay = Math.max(0, 1 - BALL_FRICTION * dt);
    state.ball = {
        ...state.ball,
        pos: { x: previous.x + state.ball.vel.x * dt, y: previous.y + state.ball.vel.y * dt },
        vel: { x: state.ball.vel.x * decay, y: state.ball.vel.y * decay },
    };
    if (activePenalty(state.memoryKey)) {
        resolvePenaltyFlight(state);
        return;
    }
    const lastTeam = state.lastTouchTeam;
    if (attemptSave(state, previous)) return;
    // Jika bola menyentuh garis samping tepat di dekat penerima yang dituju, biarkan penerima mengontrolnya.
    if (
        state.passTargetId &&
        state.ball.pos.x > 0 &&
        state.ball.pos.x < PITCH_LENGTH &&
        (state.ball.pos.y <= 0 || state.ball.pos.y >= PITCH_WIDTH)
    ) {
        const intended = state.players.find((p) => p.id === state.passTargetId);
        if (intended && distanceToSegment(intended.pos, previous, state.ball.pos) < 1.5) {
            if (!resolveOffside(state, intended)) {
                takeControl(state, intended, tactics[intended.teamIndex].holdSeconds);
            }
            return;
        }
    }
    if (handleBoundary(state)) {
        endGoalKickFlight(state.memoryKey);
        return;
    }
    const flight = goalKickPhase(state.memoryKey, state.elapsedSeconds);
    if (flight === "airborne") return;
    if (flight === "landing") {
        endGoalKickFlight(state.memoryKey);
        const winner = pickAerialWinner(state.players, state.ball.pos, () => nextRandom(state));
        // Tanpa peserta duel, bola diteruskan sebagai bola liar.
        if (winner) {
            // Offside tetap berlaku untuk umpan lambung open play
            if (resolveOffside(state, winner)) return;
            takeControl(state, winner, tactics[winner.teamIndex].holdSeconds);
            if (winner.teamIndex !== lastTeam) emit(state, "interception", winner);
            return;
        }
    }
    if (resolveCornerFlight(state, { kick, takeControl, emit })) return;
    if (state.kickerLockSeconds > KICKER_LOCK_SECONDS - LAUNCH_SECONDS) return;

    const ballSpeed = Math.hypot(state.ball.vel.x, state.ball.vel.y);
    const isPass = passBalls.get(state.memoryKey) === true;
    const isFastShot = !isPass && ballSpeed > 22;
    const controlSpeed = isPass ? Math.min(ballSpeed, MAX_PASS_CONTROL_SPEED) : ballSpeed;
    const receiver = state.players
        .filter((p) => !(p.id === state.kickerId && state.kickerLockSeconds > 0) && !(isFastShot && p.role === "GK"))
        .map((p) => ({ player: p, gap: distanceToSegment(p.pos, previous, state.ball.pos) }))
        .filter((entry) => entry.gap < controlRadius(controlSpeed, entry.player.id === state.passTargetId, isFastShot))
        .sort((a, b) => a.gap - b.gap)[0]?.player;
    if (!receiver) return;
    if (isFastShot && receiver.teamIndex !== lastTeam && judgeHandball(state, receiver)) return;
    // Hanya tembakan keras yang memantul; bola biasa dikuasai bek lewat alur di bawah.
    const isShotSpeed = !isPass && ballSpeed >= 18;
    const isBlock =
        isShotSpeed && receiver.teamIndex !== lastTeam && receiver.role !== "GK" &&
        toDepth(receiver.pos.x, receiver.teamIndex) < 25;
    if (isBlock && nextRandom(state) < DEFLECTION_CHANCE) {
        // Sentuhan terakhir berpindah, catatan offside tetap berlaku
        passBalls.set(state.memoryKey, false);
        state.ball.vel = blockDeflection(attackDirection(receiver.teamIndex), nextRandom(state), nextRandom(state));
        state.lastTouchTeam = receiver.teamIndex;
        state.kickerId = receiver.id;
        state.kickerLockSeconds = KICKER_LOCK_SECONDS;
        state.passTargetId = null;
        return;
    }
    if (resolveOffside(state, receiver)) return;
    const inOwnBox =
        receiver.role === "GK" &&
        receiver.teamIndex !== lastTeam &&
        toDepth(receiver.pos.x, receiver.teamIndex) <= 16.5 &&
        Math.abs(receiver.pos.y - CENTER.y) <= 20.16;
    takeControl(state, receiver, tactics[receiver.teamIndex].holdSeconds, inOwnBox);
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
    // Jeda tanpa pressing dimulai saat bola kickoff benar-benar ditendang
    if (restart.kind === "KickOff") beginKickoff(state);

    if (restart.kind === "Penalty") {
        const keeper = state.players.find((p) => p.teamIndex !== team && p.role === "GK");
        const fallback = { composure: 10, penaltyTaking: 10, gkDiving: 10, fatigue: 0 };
        const plan = planPenalty(
            team,
            state.rules.attributes[taker.id] ?? fallback,
            (keeper && state.rules.attributes[keeper.id]) || fallback,
            staminaOf(state.memoryKey, taker.id),
            () => nextRandom(state)
        );
        const spot = penaltySpot(team);
        // Kesalahan sudah ada di plan.target, jadi tendangan tidak diberi acak tambahan
        kick(state, { ...taker, pos: spot }, plan.target, SHOT_SPEED, 0);
        emit(state, "shot", taker);
        if (keeper) {
            startPenalty(state.memoryKey, {
                plan,
                team,
                keeperId: keeper.id,
                startedAt: state.elapsedSeconds,
                diveSeconds: travelSeconds(distance(spot, plan.divePos), SHOT_SPEED),
            });
            state.players = applyKeeperDive(state.memoryKey, state.elapsedSeconds, state.players);
        }
        return;
    }
    takeControl(state, taker, 0);
    if (restart.kind === "CornerKick" && restart.routine) {
        if (restart.routine === "Short") {
            const shortTarget = findPassTarget(state, taker);
            const dest = shortTarget ? shortTarget.player.pos : cornerTarget(team, "Short", restart.spot);
            const speed = clamp(distance(taker.pos, dest) * BALL_FRICTION + 9, 10, PASS_SPEED);
            kick(state, taker, dest, speed, 0.8);
            state.passTargetId = shortTarget?.player.id ?? null;
            emit(state, "pass", taker);
            return;
        }
        const target = cornerTarget(team, restart.routine, restart.spot);
        const speed = startCornerFlight(state, team, restart.routine, restart.spot, target, BALL_FRICTION);
        kick(state, taker, target, speed, 1);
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
        kick(state, taker, plan.receiver.pos, plan.speed, plan.error, true);
        state.passTargetId = plan.receiver.id;
        if (plan.airSeconds > 0) {
            startGoalKickFlight(
                state.memoryKey,
                state.elapsedSeconds,
                state.elapsedSeconds + plan.airSeconds,
                predictPosition(state.ball.pos, state.ball.vel, plan.airSeconds)
            );
        }
        emit(state, "pass", taker);
        return;
    }
    const option = findPassTarget(state, taker, restart.kind === "KickOff");
    if (!option) {
        state.holdSeconds = tactics[team].holdSeconds;
        return;
    }
    const speed = clamp(distance(taker.pos, option.player.pos) * BALL_FRICTION + 8, 9, PASS_SPEED);
    // Tidak ada offside langsung dari lemparan ke dalam, tendangan gawang, atau sepak pojok
    if (restart.kind !== "ThrowIn" && restart.kind !== "DroppedBall") snapshotOffside(state, taker);
    const targetPos =
        restart.kind === "ThrowIn"
            ? { x: option.player.pos.x, y: clamp(option.player.pos.y, 2, PITCH_WIDTH - 2) }
            : option.player.pos;
    kick(state, taker, targetPos, speed, Math.min(1.0, tactics[team].passError * 0.3), true);
    if (restart.kind === "ThrowIn" || restart.kind === "IndirectFreeKick") {
        markDirectRestart(state.memoryKey, restart.kind);
    }
    state.passTargetId = option.player.id;
    emit(state, "pass", taker);
}