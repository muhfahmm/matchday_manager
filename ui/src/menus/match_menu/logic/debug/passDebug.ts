import type { MatchSimState, PlayerSimState, Vec2 } from "../simTypes";
import { clamp, distance } from "../simMath";
import { isCounterAttack, offsideDepth } from "../teamShape";
import { generatePassCandidates } from "../passing_logic/candidates";
import { scorePassCandidates } from "../passing_logic/scoring";
import type {
  MatchPlayer as PassingPlayer,
  PassKind,
  TeamTactics as PassingTactics,
} from "../passing_logic";

export interface PassDebugLine {
  passerId: string;
  receiverId: string | null;
  from: Vec2;
  to: Vec2;
  kind: PassKind;
  score: number;
  interceptRisk: number;
  isChosen: boolean;
  isOffside: boolean;
  color: string;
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

function toPassingPlayer(p: PlayerSimState, offsideLineX: number, opponents: PlayerSimState[]): PassingPlayer {
  const minOppDist =
    opponents.length > 0 ? Math.min(...opponents.map((o) => distance(p.pos, o.pos))) : 20;
  const pressure = clamp(1 - minOppDist / 7, 0, 1);
  return {
    id: p.id,
    team: p.teamIndex === 0 ? "home" : "away",
    number: Number(p.id.split("-")[1]) || 1,
    pos: { ...p.pos },
    vel: { ...p.vel },
    isGk: p.role === "GK",
    facingDeg: Math.hypot(p.vel.x, p.vel.y) > 0.1
      ? (Math.atan2(p.vel.y, p.vel.x) * 180) / Math.PI
      : p.teamIndex === 0 ? 0 : 180,
    offsideLineX,
    preferredFoot: "R",
    stamina: 85,
    pressure,
    attrs: {
      passing: 75,
      vision: 75,
      technique: 75,
      weakFoot: 70,
      composure: 75,
      firstTouch: 75,
      anticipation: 75,
      interceptions: 75,
    },
  };
}

function lineColor(isChosen: boolean, isOffside: boolean, interceptRisk: number, kind: PassKind): string {
  if (isChosen) return "#22c55e"; // hijau: opsi utama yang dipilih AI
  if (isOffside || kind === "clearance") return "#ef4444"; // merah: offside / clearance
  if (interceptRisk > 0.6) return "#f97316"; // oranye: risiko intersepsi tinggi
  return "#eab308"; // kuning: opsi alternatif
}

/**
 * Menghasilkan daftar garis debug opsi umpan untuk pemain yang sedang membawa bola.
 * Mengembalikan array kosong jika bola sedang lepas (tidak ada ownerId).
 */
export function getCarrierPassDebugLines(
  state: MatchSimState,
  tacticsOverride?: Partial<PassingTactics>
): PassDebugLine[] {
  const ownerId = state.ball.ownerId;
  if (!ownerId) return [];

  const carrier = state.players.find((p) => p.id === ownerId);
  if (!carrier) return [];

  const rawOpps = state.players.filter((p) => p.teamIndex !== carrier.teamIndex);
  const rawMates = state.players.filter((p) => p.teamIndex === carrier.teamIndex && p.id !== carrier.id);
  if (rawMates.length === 0) return [];

  const lineX = offsideDepth(state, carrier.teamIndex);
  const passer = toPassingPlayer(carrier, lineX, rawOpps);
  const mates = rawMates.map((p) => toPassingPlayer(p, lineX, rawOpps));
  const opps = rawOpps.map((p) => toPassingPlayer(p, lineX, rawMates));

  const counterActive = isCounterAttack(state, carrier.teamIndex);
  const baseTactics: PassingTactics = { ...DEFAULT_PASSING_TACTICS, ...tacticsOverride };
  const passingTactics: PassingTactics = counterActive
    ? { ...baseTactics, directness: "direct", tempo: "high", moreRiskyPasses: true }
    : baseTactics;

  const candidates = generatePassCandidates(passer, mates, opps, passingTactics);
  const scored = scorePassCandidates(passer, candidates, passingTactics);
  const chosenId = scored[0]?.id ?? null;

  return scored.map((c) => {
    const isChosen = c.id === chosenId;
    return {
      passerId: c.passerId,
      receiverId: c.receiverId,
      from: { ...carrier.pos },
      to: { ...c.targetPos },
      kind: c.kind,
      score: c.score,
      interceptRisk: c.interceptRisk,
      isChosen,
      isOffside: c.isOffsideSnapshot,
      color: lineColor(isChosen, c.isOffsideSnapshot, c.interceptRisk, c.kind),
    };
  });
}
