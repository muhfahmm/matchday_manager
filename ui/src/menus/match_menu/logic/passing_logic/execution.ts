import type { SeededRng } from "./rng";
import type { MatchPlayer, PassExecutionEvent, ScoredPassCandidate, TeamTactics } from "./types";

export function executePass(
  tick: number,
  passer: MatchPlayer,
  chosen: ScoredPassCandidate,
  tactics: TeamTactics,
  rng: SeededRng
): PassExecutionEvent {
  const fatigueDispersion = ((100 - passer.stamina) / 100) * 2.2;
  const skillAccuracy = 1 - passer.attrs.passing / 140;
  const tempoSpread = tactics.tempo === "high" ? 1.35 : tactics.tempo === "low" ? 0.8 : 1.0;
  const pressureSpread = 1 + passer.pressure * 0.7;

  const spreadMeters = (0.45 + skillAccuracy * 3.1 + fatigueDispersion) * tempoSpread * pressureSpread;
  const actualEndPos = {
    x: chosen.targetPos.x + rng.normalApprox() * spreadMeters * 0.65,
    y: chosen.targetPos.y + rng.normalApprox() * spreadMeters,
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

  const speed =
    chosen.kind === "switch" || chosen.kind === "clearance" || chosen.kind === "long"
      ? rng.range(21, 28)
      : chosen.kind === "through_ball" || chosen.kind === "long_through"
      ? rng.range(19, 26)
      : chosen.kind === "short_through"
      ? rng.range(15, 21)
      : rng.range(12, 19);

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
