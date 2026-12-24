import type { SeededRng } from "./rng";
import type { MatchPlayer, PassExecutionEvent, PassReceptionResult, Vec2 } from "./types";

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function resolvePassReception(
  exec: PassExecutionEvent,
  receiver: MatchPlayer | null,
  opponents: MatchPlayer[],
  rng: SeededRng
): PassReceptionResult {
  if (
    exec.actualEndPos.x < 0 ||
    exec.actualEndPos.x > 105 ||
    exec.actualEndPos.y < 0 ||
    exec.actualEndPos.y > 68
  ) {
    return {
      tick: exec.tick,
      outcome: "out_of_bounds",
      ownerId: null,
      team: null,
      ballPos: {
        x: Math.max(0, Math.min(105, exec.actualEndPos.x)),
        y: Math.max(0, Math.min(68, exec.actualEndPos.y)),
      },
      firstTouchQuality: 0,
      passAndMoveFlag: false,
      interceptorId: null,
      deflectorId: null,
    };
  }

  let closestOpp: MatchPlayer | null = null;
  let minOppDist = 999;
  for (const opp of opponents) {
    const d = dist(opp.pos, exec.actualEndPos);
    if (d < minOppDist) {
      minOppDist = d;
      closestOpp = opp;
    }
  }

  if (closestOpp && minOppDist < 2.2) {
    const interceptProb = Math.min(0.85, (closestOpp.attrs.interceptions / 100) * 0.72 + (2.2 - minOppDist) * 0.15);
    const roll = rng.next();
    if (roll < interceptProb * 0.75) {
      return {
        tick: exec.tick,
        outcome: "intercepted",
        ownerId: closestOpp.id,
        team: closestOpp.team,
        ballPos: { ...exec.actualEndPos },
        firstTouchQuality: 0.4,
        passAndMoveFlag: false,
        interceptorId: closestOpp.id,
        deflectorId: null,
      };
    }
    if (roll < interceptProb) {
      return {
        tick: exec.tick,
        outcome: "deflected",
        ownerId: null,
        team: null,
        ballPos: {
          x: exec.actualEndPos.x + rng.range(-4, 4),
          y: exec.actualEndPos.y + rng.range(-4, 4),
        },
        firstTouchQuality: 0.2,
        passAndMoveFlag: false,
        interceptorId: null,
        deflectorId: closestOpp.id,
      };
    }
  }

  if (!receiver) {
    return {
      tick: exec.tick,
      outcome: "deflected",
      ownerId: null,
      team: null,
      ballPos: { ...exec.actualEndPos },
      firstTouchQuality: 0,
      passAndMoveFlag: false,
      interceptorId: null,
      deflectorId: null,
    };
  }

  const touchSkill = receiver.attrs.firstTouch / 100;
  const speedPenalty = Math.max(0, (exec.speed - 18) * 0.02);
  const firstTouchQuality = Math.max(0.05, Math.min(1, touchSkill * 0.85 + rng.range(-0.15, 0.2) - speedPenalty));

  return {
    tick: exec.tick,
    outcome: firstTouchQuality >= 0.42 ? "controlled" : "heavy_touch",
    ownerId: receiver.id,
    team: receiver.team,
    ballPos: { ...exec.actualEndPos },
    firstTouchQuality,
    passAndMoveFlag: exec.kind === "short" || exec.kind === "one_two",
    interceptorId: null,
    deflectorId: null,
  };
}
