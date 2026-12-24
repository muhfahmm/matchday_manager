/** Dua lapis: xG dasar (geometri) lalu modifier (eksekusi dan kiper). */
import { clamp } from "../simMath";
import type { PlayerRuleAttributes } from "../rules_logic/ruleTypes";
import type { ShotContext } from "./shotContext";
import type { ShotType } from "./shotTypes";
import { XG_RANGE } from "./xgTable";

/** Jarak (m) saat kualitas peluang penuh dan saat habis. */
const DISTANCE_SPAN: Partial<Record<ShotType, readonly [number, number]>> = {
  outsideBox: [16, 32], directFreeKick: [18, 30], chip: [16, 35], oneOnOne: [8, 25], volley: [10, 25],
};

export function baseXg(context: ShotContext): number {
  const [min, max] = XG_RANGE[context.type];
  const [near, far] = DISTANCE_SPAN[context.type] ?? [5, 18];
  const closeness = clamp((far - context.distance) / (far - near), 0, 1);
  const openness = clamp(context.angle / 0.7, 0, 1);
  const crowd = context.blockers.length * 0.25 + context.pressure * 0.12;
  const quality = clamp(closeness * 0.6 + openness * 0.4 - crowd, 0, 1);
  return min + (max - min) * quality;
}

/** Atribut skala 1..20; nilai 10 bersifat netral. */
export function xgModifier(
  type: ShotType, shooter: PlayerRuleAttributes | undefined, keeper: PlayerRuleAttributes | undefined
): number {
  const rate = (value: number | undefined) => ((value ?? 10) - 10) / 10;
  const special: Partial<Record<ShotType, number | undefined>> = {
    header: shooter?.heading, outsideBox: shooter?.longShots, directFreeKick: shooter?.freeKick,
    volley: shooter?.technique, chip: shooter?.technique, rebound: shooter?.anticipation,
  };
  const skill = (rate(special[type] ?? shooter?.finishing) + rate(shooter?.composure)) / 2;
  const goalkeeping = rate(keeper?.gkDiving);
  const tired = shooter?.fatigue ?? 0;
  return clamp(1 + skill * 0.3 - goalkeeping * 0.25 - tired * 0.2, 0.6, 1.4);
}

export function shotXg(
  context: ShotContext, shooter?: PlayerRuleAttributes, keeper?: PlayerRuleAttributes
): number {
  return clamp(baseXg(context) * xgModifier(context.type, shooter, keeper), 0.005, 0.85);
}
