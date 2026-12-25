// /match_menu/logic/finalThird.ts
const PITCH_LENGTH = 105;
const CENTER_Y = 34;

const BYLINE_DEPTH = 92;
const CUTBACK_MIN_WIDTH = 9;
const CROSS_MIN_DEPTH = 70;
const CROSS_MIN_WIDTH = 18;
const DELIVERY_WEIGHT = 0.6;

const FLANK_RUN_MIN_DEPTH = 52;
const FLANK_BALL_WIDTH = 12;
const OVERLAP = { ahead: 9, width: 29 };
const UNDERLAP = { ahead: 7, width: 13 };

interface Point { x: number; y: number }

const depthOf = (x: number, direction: 1 | -1) => (direction === 1 ? x : PITCH_LENGTH - x);

/** Umpan ke kotak penalti: cutback ditarik mundur dari garis akhir, cross dikirim dari sisi lebar. */
export function classifyDelivery(from: Point, to: Point, direction: 1 | -1): "cutback" | "cross" | null {
  const fromDepth = depthOf(from.x, direction);
  const width = Math.abs(from.y - CENTER_Y);
  if (fromDepth >= BYLINE_DEPTH && width > CUTBACK_MIN_WIDTH && depthOf(to.x, direction) < fromDepth) return "cutback";
  if (fromDepth >= CROSS_MIN_DEPTH && width > CROSS_MIN_WIDTH) return "cross";
  return null;
}

export function deliveryBias(kind: string, crossBias = 1, cutbackBias = 1): number {
  if (kind === "cross") return (crossBias - 1) * DELIVERY_WEIGHT;
  if (kind === "cutback") return (cutbackBias - 1) * DELIVERY_WEIGHT;
  return 0;
}

/** Lari bek sayap di sisi bola; null bila situasinya belum memenuhi. Satuan: meter. */
export function flankRunSpot(
  run: "Overlap" | "Underlap",
  fullbackBaseY: number,
  ballY: number,
  ballDepth: number
): { depth: number; y: number } | null {
  const side = Math.sign(fullbackBaseY - CENTER_Y) || 1;
  const isBallWideOnSameSide = (ballY - CENTER_Y) * side > FLANK_BALL_WIDTH;
  if (ballDepth < FLANK_RUN_MIN_DEPTH || !isBallWideOnSameSide) return null;
  const shape = run === "Overlap" ? OVERLAP : UNDERLAP;
  return { depth: ballDepth + shape.ahead, y: CENTER_Y + side * shape.width };
}
