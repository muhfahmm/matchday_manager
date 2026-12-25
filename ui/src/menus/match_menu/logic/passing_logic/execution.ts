import type { SeededRng } from "./rng";
import type { MatchPlayer, PassExecutionEvent, ScoredPassCandidate, TeamTactics } from "./types";

/** Harus sama dengan BALL_FRICTION di ballActions.ts. */
const BALL_FRICTION = 0.6;
/** Kecepatan minimum saat bola tiba di sasaran (m/s). */
const MIN_ARRIVAL_SPEED = 6;
/** Sebaran maksimum umpan pendek agar tetap mengarah ke kaki rekan. */
const SHORT_MAX_SPREAD = 1.1;

export function executePass(
  tick: number,
  passer: MatchPlayer,
  chosen: ScoredPassCandidate,
  tactics: TeamTactics,
  rng: SeededRng
): PassExecutionEvent {
  const fatigueDispersion = ((100 - passer.stamina) / 100) * 2.2;
  const skillAccuracy = 1 - passer.attrs.passing / 140;
  const pressureSpread = 1 + passer.pressure * 0.7;
  const distScale = Math.max(0.35, Math.min(1.2, chosen.distance / 25));

  // Pengaruh tempo pada akurasi diterapkan di ballActions lewat passErrorScale.
  const rawSpread = (0.45 + skillAccuracy * 3.1 + fatigueDispersion) * pressureSpread * distScale;
  const kind: string = chosen.kind;
  const spreadMeters =
    kind === "short" || kind === "backpass" ? Math.min(rawSpread, SHORT_MAX_SPREAD) : rawSpread;
  const rawEndX = chosen.targetPos.x + rng.normalApprox() * spreadMeters * 0.65;
  const rawEndY = chosen.targetPos.y + rng.normalApprox() * spreadMeters;
  // Jaga sasaran umpan tetap di dalam garis tepi agar rekan di pinggir lapangan bisa mengontrol bola.
  const actualEndPos =
    kind === "clearance"
      ? { x: rawEndX, y: rawEndY }
      : {
          x: Math.max(1.5, Math.min(103.5, rawEndX)),
          y: Math.max(1.5, Math.min(66.5, rawEndY)),
        };

  const zPeak =
    chosen.kind === "switch" || chosen.kind === "long" || chosen.kind === "long_through"
      ? rng.range(5.5, 10.5)
      : chosen.kind === "cross"
      ? rng.range(2.8, 6.0)
      : chosen.kind === "clearance"
      ? rng.range(5.0, 10.0)
      : rng.range(0.1, 0.8);

  const curve =
    chosen.kind === "switch" || chosen.kind === "cross" || chosen.kind === "long_through"
      ? rng.range(-0.65, 0.65) * (passer.attrs.technique / 100)
      : rng.range(-0.15, 0.15);

  const distSpeed = chosen.distance * 0.55 + 9;
  const baseSpeed =
    chosen.kind === "switch" || chosen.kind === "clearance" || chosen.kind === "long"
      ? Math.max(19, Math.min(26, distSpeed + rng.range(-1.5, 1.5)))
      : chosen.kind === "through_ball" || chosen.kind === "long_through"
      ? Math.max(16, Math.min(24, distSpeed + rng.range(-1.5, 1.5)))
      : chosen.kind === "short_through"
      ? Math.max(13, Math.min(19, distSpeed + rng.range(-1, 1)))
      : Math.max(10, Math.min(17, distSpeed + rng.range(-1, 1)));
  // Batas atas per jenis tidak boleh membuat bola berhenti sebelum sampai.
  const speed = Math.max(baseSpeed, BALL_FRICTION * chosen.distance + MIN_ARRIVAL_SPEED);

  const offsideTriggered = Boolean(tactics.offsideEnabled && chosen.isOffsideSnapshot && chosen.receiverId);

  return {
    tick,
    passerId: passer.id,
    receiverId: chosen.receiverId,
    kind: chosen.kind,
    startPos: { ...passer.pos },
    aimPos: { ...chosen.targetPos },
    actualEndPos,
    speed,
    zPeak,
    curve,
    offsideTriggered,
    offsidePlayerId: offsideTriggered ? chosen.receiverId : null,
    isThroughBall:
      chosen.kind === "through_ball" ||
      chosen.kind === "short_through" ||
      chosen.kind === "long_through",
  };
}