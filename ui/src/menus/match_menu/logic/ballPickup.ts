// /match_menu/logic/ballPickup.ts
import type { Vec2 } from "./simTypes";
import { PITCH_LENGTH, PITCH_WIDTH, clamp, distance } from "./simMath";

const BASE_RADIUS = 0.7;
const EASY_RADIUS = 1.2;
const FAST_SHOT_RADIUS = 0.6;
/** Di bawah kecepatan ini (m/s) bola mudah dikuasai siapa pun. */
const SLOW_BALL_SPEED = 6;
const MAX_LEAD_SECONDS = 0.5;
const CHASE_SPEED = 8;

export function controlRadius(ballSpeed: number, isReceiver: boolean, isFastShot: boolean): number {
  if (isFastShot) return FAST_SHOT_RADIUS;
  return isReceiver || ballSpeed < SLOW_BALL_SPEED ? EASY_RADIUS : BASE_RADIUS;
}

/** Antisipasi mengecil saat penerima mendekat, sehingga akhirnya ia menuju bola itu sendiri. */
export function receiverTarget(ball: Vec2, velocity: Vec2, receiver: Vec2): Vec2 {
  const lead = Math.min(MAX_LEAD_SECONDS, distance(receiver, ball) / CHASE_SPEED);
  return {
    x: clamp(ball.x + velocity.x * lead, 1, PITCH_LENGTH - 1),
    y: clamp(ball.y + velocity.y * lead, 1, PITCH_WIDTH - 1),
  };
}
