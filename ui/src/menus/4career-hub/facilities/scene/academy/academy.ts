import * as THREE from "three";
import type { Kit } from "../world/kit";

const WALL = "#d8c8ad";
const WALL_CENTER = "#e6dac3";
const TRIM = "#f2f3ef";
const GLASS = "#9fd0e6";
const ROOF = "#8a4436";
const ROOF_DARK = "#6e3329";
const STONE = "#8b8d90";
const PATH = "#cfc7b6";
const TEAL = "#2fd3ac";
const DARK = "#2a2f3d";
const METAL = "#aab3bd";
const HEDGE = "#3f7a38";
const WOOD = "#8a5a3b";
const ORANGE = "#ff914d";
const SKIN = "#c98e66";

export function addAcademy({ add, pitch }: Kit): void {
  // Semua bentuk digabung per warna agar detail bertambah tanpa membebani render.
  const buckets = new Map<string, { position: number[]; normal: number[] }>();
  const put = (color: string, source: THREE.BufferGeometry, x: number, y: number, z: number, turn = 0) => {
    const geometry = source.index ? source.toNonIndexed() : source;
    geometry.rotateY(turn);
    geometry.translate(x, y, z);
    let bucket = buckets.get(color);
    if (!bucket) buckets.set(color, (bucket = { position: [], normal: [] }));
    bucket.position.push(...(geometry.getAttribute("position").array as Float32Array));
    bucket.normal.push(...(geometry.getAttribute("normal").array as Float32Array));
    geometry.dispose();
    if (geometry !== source) source.dispose();
  };
  const block = (color: string, w: number, h: number, d: number, x: number, y: number, z: number, turn = 0) =>
    put(color, new THREE.BoxGeometry(w, h, d), x, y, z, turn);
  const pole = (color: string, radius: number, height: number, x: number, y: number, z: number) =>
    put(color, new THREE.CylinderGeometry(radius, radius, height, 8), x, y, z);
  const ball = (color: string, radius: number, x: number, y: number, z: number) =>
    put(color, new THREE.IcosahedronGeometry(radius, 1), x, y, z);

  // Atap pelana: dinding segitiga, dua bidang miring, rusuk genteng, dan bubungan.
  const roof = (x: number, y: number, z: number, length: number, span: number, rise: number, turn: number, wall: string) => {
    const shape = new THREE.Shape([
      new THREE.Vector2(-span / 2 + 0.12, 0),
      new THREE.Vector2(span / 2 - 0.12, 0),
      new THREE.Vector2(0, rise - 0.08),
    ]);
    const gable = new THREE.ExtrudeGeometry(shape, { depth: length - 0.3, bevelEnabled: false });
    gable.translate(0, 0, -(length - 0.3) / 2);
    gable.rotateY(Math.PI / 2);
    put(wall, gable, x, y, z, turn);
    const angle = Math.atan2(rise, span / 2);
    const slope = Math.hypot(rise, span / 2) + 0.12;
    for (const side of [-1, 1]) {
      const slab = (color: string, w: number, thick: number, offsetX: number, lift: number) => {
        const geometry = new THREE.BoxGeometry(w, thick, slope);
        geometry.translate(offsetX, lift, 0);
        geometry.rotateX(side * angle);
        geometry.translate(0, rise / 2, (side * span) / 4);
        put(color, geometry, x, y, z, turn);
      };
      slab(ROOF, length, 0.09, 0, 0);
      for (let u = -length / 2 + 0.12; u < length / 2; u += 0.3) slab(ROOF_DARK, 0.05, 0.03, u, 0.06);
    }
    block(ROOF_DARK, length + 0.06, 0.1, 0.14, x, y + rise + 0.05, z, turn);
  };

  // Jendela berbingkai dengan ambang dan kisi pada salah satu dari empat sisi gedung.
  const facade = (cx: number, cz: number, width: number, depth: number, floors: number[], skipDoor = false) => {
    for (const turn of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const sideways = Math.abs(Math.sin(turn)) > 0.5;
      const length = sideways ? depth : width;
      const out = (sideways ? width : depth) / 2;
      const count = Math.floor(length / 0.62);
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      floors.forEach((y, floor) => {
        if (skipDoor && turn === 0 && floor === 0) return;
        for (let i = 0; i < count; i++) {
          const u = (i + 0.5 - count / 2) * (length / count);
          const part = (color: string, w: number, h: number, d: number, dy: number, n: number) =>
            block(color, w, h, d, cx + u * cos + (out + n) * sin, y + dy, cz - u * sin + (out + n) * cos, turn);
          part(TRIM, 0.4, 0.52, 0.04, 0, 0.02);
          part(GLASS, 0.32, 0.44, 0.04, 0, 0.04);
          part(TRIM, 0.03, 0.44, 0.02, 0, 0.07);
          part(TRIM, 0.32, 0.03, 0.02, 0.06, 0.07);
          part(STONE, 0.46, 0.05, 0.1, -0.29, 0.05);
        }
      });
    }
  };

  // Pelataran berpaving dan jalan setapak menuju lapangan.
  block(STONE, 8.8, 0.08, 4.3, -14, 0.04, -11.9);
  block(PATH, 1.5, 0.02, 4.1, -14, 0.09, -11.8);
  block(PATH, 8.2, 0.02, 0.45, -14, 0.095, -10.15);

  // Gedung utama: paviliun tengah tiga lantai diapit dua sayap dua lantai.
  const body = (cx: number, cz: number, w: number, h: number, d: number, wall: string, bands: number[]) => {
    block(wall, w, h, d, cx, h / 2, cz);
    block(STONE, w + 0.14, 0.26, d + 0.14, cx, 0.13, cz);
    for (const y of bands) block(TRIM, w + 0.1, 0.08, d + 0.1, cx, y, cz);
    block(TRIM, w + 0.22, 0.14, d + 0.22, cx, h + 0.05, cz);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) block(TRIM, 0.14, h, 0.14, cx + (sx * w) / 2, h / 2, cz + (sz * d) / 2);
    }
  };
  body(-14, -12.1, 2.4, 3, 3.2, WALL_CENTER, [1.1, 2.02]);
  facade(-14, -12.1, 2.4, 3.2, [0.65, 1.56, 2.5], true);
  roof(-14, 3.1, -12.1, 3.5, 2.75, 0.85, Math.PI / 2, WALL_CENTER);
  for (const side of [-1, 1]) {
    const x = -14 + side * 2.25;
    body(x, -12.25, 2.1, 2.3, 2.7, WALL, [1.18]);
    facade(x, -12.25, 2.1, 2.7, [0.68, 1.68]);
    roof(x + side * 0.05, 2.4, -12.25, 2.3, 3, 0.75, 0, WALL);
    // Cerobong dan unit ventilasi.
    block(ROOF_DARK, 0.26, 0.7, 0.26, x + side * 0.5, 3.05, -12.7);
    block(STONE, 0.34, 0.08, 0.34, x + side * 0.5, 3.42, -12.7);
    block(TEAL, 0.1, 1.5, 0.04, -14 + side * 1.07, 2.1, -10.46);
  }
  // Jam pada dinding pelana depan.
  const face = (color: string, radius: number, depth: number, z: number) => {
    const disc = new THREE.CylinderGeometry(radius, radius, depth, 20);
    disc.rotateX(Math.PI / 2);
    put(color, disc, -14, 3.43, z);
  };
  face(DARK, 0.29, 0.04, -10.49);
  face(TRIM, 0.24, 0.04, -10.47);
  block(DARK, 0.03, 0.17, 0.02, -14, 3.5, -10.44);
  block(DARK, 0.13, 0.03, 0.02, -13.95, 3.43, -10.44);

  // Pintu masuk: anak tangga, pilar, kanopi, dan pintu kaca ganda.
  for (let i = 0; i < 3; i++) block(PATH, 1.9 - i * 0.16, 0.06, 0.55 - i * 0.14, -14, 0.12 + i * 0.06, -10.22 - i * 0.07);
  block(DARK, 1.02, 0.86, 0.05, -14, 0.7, -10.48);
  for (const side of [-1, 1]) {
    block(GLASS, 0.42, 0.76, 0.04, -14 + side * 0.23, 0.68, -10.45);
    block(METAL, 0.03, 0.2, 0.03, -14 + side * 0.06, 0.66, -10.41);
    for (const x of [0.62, 0.88]) pole(TRIM, 0.05, 1, -14 + side * x, 0.72, -10.14);
  }
  block(TEAL, 2.1, 0.12, 0.72, -14, 1.28, -10.2);
  block(TRIM, 2.16, 0.04, 0.78, -14, 1.36, -10.2);

  // Taman depan: pagar tanaman, semak, bangku, tiang bendera, dan lampu.
  for (const side of [-1, 1]) {
    block(HEDGE, 1.7, 0.22, 0.2, -14 + side * 2.25, 0.2, -10.68);
    for (const x of [1.3, 3.25]) ball(HEDGE, 0.2, -14 + side * x, 0.28, -10.5);
    const bench = -14 + side * 2.2;
    block(WOOD, 0.8, 0.06, 0.22, bench, 0.28, -10.28);
    block(WOOD, 0.8, 0.18, 0.04, bench, 0.42, -10.39);
    for (const leg of [-0.32, 0.32]) block(DARK, 0.05, 0.18, 0.2, bench + leg, 0.18, -10.28);
    const flag = -14 + side * 3.9;
    pole(METAL, 0.03, 2.3, flag, 1.2, -10.2);
    ball(TRIM, 0.06, flag, 2.38, -10.2);
    block(TEAL, 0.6, 0.36, 0.03, flag - side * 0.32, 2.12, -10.2);
    pole(DARK, 0.03, 0.8, -14 + side * 1.35, 0.45, -9.95);
    ball(TRIM, 0.09, -14 + side * 1.35, 0.9, -9.95);
  }

  // Lapangan latihan lengkap: gawang, lingkaran tengah, pagar, lampu, pemain, dan kerucut.
  pitch(-14, -8.4, 4.6, 2.4);
  const circle = new THREE.TorusGeometry(0.42, 0.022, 4, 28);
  circle.rotateX(Math.PI / 2);
  put(TRIM, circle, -14, 0.155, -8.4);
  for (const side of [-1, 1]) {
    const goal = -14 + side * 2.22;
    for (const dz of [-0.38, 0.38]) pole(TRIM, 0.025, 0.46, goal, 0.36, -8.4 + dz);
    block(TRIM, 0.05, 0.05, 0.8, goal, 0.6, -8.4);
    for (const dz of [-1.38, 1.38]) {
      pole(METAL, 0.035, 1.8, -14 + side * 2.55, 0.9, -8.4 + dz);
      block(TRIM, 0.3, 0.16, 0.1, -14 + side * 2.55, 1.85, -8.4 + dz);
    }
  }
  for (let x = -16.3; x <= -11.69; x += 0.46) pole(METAL, 0.018, 0.34, x, 0.2, -6.95);
  for (const y of [0.22, 0.36]) block(METAL, 4.62, 0.025, 0.025, -13.99, y, -6.95);
  const players: [number, number, string][] = [
    [-15.4, -8.9, TEAL], [-14.7, -7.9, TEAL], [-14.2, -8.6, TEAL], [-13.2, -8, ORANGE], [-12.7, -9, ORANGE], [-12.2, -8.3, ORANGE],
  ];
  for (const [x, z, shirt] of players) {
    for (const dx of [-0.04, 0.04]) pole(DARK, 0.025, 0.18, x + dx, 0.22, z);
    put(shirt, new THREE.CapsuleGeometry(0.075, 0.12, 3, 8), x, 0.43, z);
    ball(SKIN, 0.065, x, 0.64, z);
  }
  ball(TRIM, 0.055, -14, 0.18, -8.4);
  for (let i = 0; i < 6; i++) put(ORANGE, new THREE.ConeGeometry(0.07, 0.17, 8), -15.9 + i * 0.3, 0.22, -7.5);

  buckets.forEach(({ position, normal }, color) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
    add(geometry, color);
  });
}