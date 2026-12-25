import type { MatchPlayer, PassCandidate, PassKind, TeamTactics, Vec2 } from "./types";
import { clampLeadX, isClearanceAllowed } from "../ballSafety";
import { classifyDelivery } from "../finalThird";

const PITCH_LENGTH = 105;
const PITCH_WIDTH = 68;

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function pointToSegmentDist(p: Vec2, a: Vec2, b: Vec2): number {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-6) return dist(p, a);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / lenSq));
  return dist(p, { x: a.x + abx * t, y: a.y + aby * t });
}

function attackDirection(team: "home" | "away"): 1 | -1 {
  return team === "home" ? 1 : -1;
}

function isInBox(pos: Vec2, team: "home" | "away"): boolean {
  const withinY = pos.y >= 13.84 && pos.y <= 54.16;
  if (team === "home") return pos.x >= 88.5 && withinY;
  return pos.x <= 16.5 && withinY;
}

function isOffsideAt(pos: Vec2, passer: MatchPlayer, opponents: MatchPlayer[]): boolean {
  const dir = attackDirection(passer.team);
  const ownHalf = dir === 1 ? pos.x < PITCH_LENGTH / 2 : pos.x > PITCH_LENGTH / 2;
  if (ownHalf) return false;

  const xs = opponents.map((o) => o.pos.x).sort((a, b) => (dir === 1 ? b - a : a - b));
  const secondLastX = xs[1] ?? passer.offsideLineX;
  return dir === 1 ? pos.x > secondLastX + 0.15 : pos.x < secondLastX - 0.15;
}

function classifyPassKind(
  passer: MatchPlayer,
  targetPos: Vec2,
  receiver: MatchPlayer | null,
  distance: number,
  isThrough: boolean
): PassKind {
  if (!receiver) return "clearance";
  const dir = attackDirection(passer.team);
  const deltaY = Math.abs(targetPos.y - passer.pos.y);
  const forwardGain = (targetPos.x - passer.pos.x) * dir;

  if (isInBox(targetPos, passer.team)) {
    const delivery = classifyDelivery(passer.pos, targetPos, dir);
    if (delivery) return delivery;
  }
  if (isThrough) {
    return distance >= 22 ? "long_through" : "short_through";
  }
  if (distance >= 34 && deltaY >= 24) return "switch";
  if (distance >= 22) return "long";
  if (forwardGain >= 12) return "progressive";
  return "short";
}

function evaluateLane(
  passer: MatchPlayer,
  target: Vec2,
  receiver: MatchPlayer | null,
  opponents: MatchPlayer[]
) {
  let minLaneDist = 999;
  let minTargetDist = 999;
  let occlusion = 0;

  for (const opp of opponents) {
    const laneDist = pointToSegmentDist(opp.pos, passer.pos, target);
    if (laneDist < minLaneDist) minLaneDist = laneDist;
    if (laneDist < 4.5) occlusion += (4.5 - laneDist) / 4.5;

    const targetDist = dist(opp.pos, target);
    if (targetDist < minTargetDist) minTargetDist = targetDist;
  }

  // Cek apakah lawan lebih dekat ke titik target daripada penerima
  const receiverDist = receiver ? dist(receiver.pos, target) : 999;
  const oppCloserPenalty = receiver && minTargetDist + 0.5 < receiverDist ? 0.35 : 0;
  const crowdedTargetPenalty = minTargetDist < 2.2 ? (2.2 - minTargetDist) * 0.18 : 0;

  const clearance = Math.max(0, Math.min(1, 1 - occlusion * 0.42 - crowdedTargetPenalty));
  const interceptRisk = Math.max(
    0,
    Math.min(1, 1 - clearance * 0.85 + oppCloserPenalty)
  );
  return { minDist: Math.min(minLaneDist, minTargetDist), clearance, interceptRisk };
}

function checkWeakFoot(passer: MatchPlayer, target: Vec2): boolean {
  const angle = (Math.atan2(target.y - passer.pos.y, target.x - passer.pos.x) * 180) / Math.PI;
  const isLeftTarget = Math.abs(angle) > 90 ? angle > 0 : angle < 0;
  return (passer.preferredFoot === "R" && isLeftTarget) || (passer.preferredFoot === "L" && !isLeftTarget);
}

export function generatePassCandidates(
  passer: MatchPlayer,
  teammates: MatchPlayer[],
  opponents: MatchPlayer[],
  tactics: TeamTactics
): PassCandidate[] {
  const dir = attackDirection(passer.team);
  const candidates: PassCandidate[] = [];

  for (const mate of teammates) {
    if (mate.id === passer.id) continue;

    const directDistance = dist(passer.pos, mate.pos);
    if (directDistance >= 3 && directDistance <= 40) {
      const lane = evaluateLane(passer, mate.pos, mate, opponents);
      const offside = tactics.offsideEnabled && isOffsideAt(mate.pos, passer, opponents);
      const kind = classifyPassKind(passer, mate.pos, mate, directDistance, false);

      candidates.push({
        id: `${passer.id}->${mate.id}:${kind}`,
        passerId: passer.id,
        receiverId: mate.id,
        kind,
        targetPos: { ...mate.pos },
        distance: directDistance,
        laneClearance: lane.clearance,
        closestDefenderDist: lane.minDist,
        interceptRisk: lane.interceptRisk,
        progressionGain: (mate.pos.x - passer.pos.x) * dir,
        inFinalThird: dir === 1 ? mate.pos.x >= 70 : mate.pos.x <= 35,
        inBox: isInBox(mate.pos, passer.team),
        isOffsideSnapshot: offside,
        usesWeakFoot: checkWeakFoot(passer, mate.pos),
      });
    }

    if (!mate.isGk && mate.vel.x * dir > 1.0) {
      const leadScale = directDistance >= 22 ? 12 : 6.5;
      const leadPos: Vec2 = {
        x: clampLeadX(mate.pos.x + dir * leadScale + mate.vel.x * 0.85, dir),
        y: Math.max(2, Math.min(PITCH_WIDTH - 2, mate.pos.y + mate.vel.y * 0.65)),
      };
      const leadDist = dist(passer.pos, leadPos);
      const forwardGain = (leadPos.x - passer.pos.x) * dir;
      if (forwardGain >= 6 && leadDist <= 42) {
        const lane = evaluateLane(passer, leadPos, mate, opponents);
        const offside = tactics.offsideEnabled && isOffsideAt(leadPos, passer, opponents);
        const throughKind = classifyPassKind(passer, leadPos, mate, leadDist, true);

        candidates.push({
          id: `${passer.id}->${mate.id}:${throughKind}`,
          passerId: passer.id,
          receiverId: mate.id,
          kind: throughKind,
          targetPos: leadPos,
          distance: leadDist,
          laneClearance: lane.clearance,
          closestDefenderDist: lane.minDist,
          interceptRisk: lane.interceptRisk,
          progressionGain: forwardGain,
          inFinalThird: dir === 1 ? leadPos.x >= 70 : leadPos.x <= 35,
          inBox: isInBox(leadPos, passer.team),
          isOffsideSnapshot: offside,
          usesWeakFoot: checkWeakFoot(passer, leadPos),
        });
      }
    }
  }

  const hasSafePass = candidates.some((c) => !c.isOffsideSnapshot && c.interceptRisk < 0.55);
  const passerDepth = dir === 1 ? passer.pos.x : PITCH_LENGTH - passer.pos.x;
  // Daftar kosong tetap diberi clearance agar pemilih operan selalu punya kandidat.
  if ((passer.pressure > 0.8 && !hasSafePass && isClearanceAllowed(passerDepth)) || candidates.length === 0) {
    const clearPos: Vec2 = {
      x: Math.max(4, Math.min(PITCH_LENGTH - 4, passer.pos.x + dir * 28)),
      y: passer.pos.y < PITCH_WIDTH / 2 ? 12 : PITCH_WIDTH - 12,
    };
    candidates.push({
      id: `${passer.id}:clearance`,
      passerId: passer.id,
      receiverId: null,
      kind: "clearance",
      targetPos: clearPos,
      distance: dist(passer.pos, clearPos),
      laneClearance: 0.7,
      closestDefenderDist: 10,
      interceptRisk: 0.45,
      progressionGain: (clearPos.x - passer.pos.x) * dir,
      inFinalThird: false,
      inBox: false,
      isOffsideSnapshot: false,
      usesWeakFoot: checkWeakFoot(passer, clearPos),
    });
  }

  return candidates;
}
