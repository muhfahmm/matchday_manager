import * as THREE from "three";
import type { Kit } from "../world/kit";

const WALL = "#d9d2c0";
const TRIM = "#f2f3ef";
const GLASS = "#9fd0e6";
const ROOF = "#b5562f";
const ROOF_DARK = "#8c3f22";
const STONE = "#8b8d90";
const PATH = "#cfc7b6";
const DARK = "#2a2f3d";
const METAL = "#aab3bd";
const ORANGE = "#ff7a2f";
const TEAL = "#2fd3ac";
const HEDGE = "#3f7a38";
const SKIN = "#c98e66";
const SOLAR = "#283352";

export function addTrainingCenter({ add, pitch }: Kit): void {
  // Bentuk digabung per warna agar detail bertambah tanpa membebani render.
  const buckets = new Map<string, { position: number[]; normal: number[] }>();
  const put = (color: string, source: THREE.BufferGeometry, x: number, y: number, z: number) => {
    const geometry = source.index ? source.toNonIndexed() : source;
    geometry.translate(x, y, z);
    let bucket = buckets.get(color);
    if (!bucket) buckets.set(color, (bucket = { position: [], normal: [] }));
    bucket.position.push(...(geometry.getAttribute("position").array as Float32Array));
    bucket.normal.push(...(geometry.getAttribute("normal").array as Float32Array));
    geometry.dispose();
    if (geometry !== source) source.dispose();
  };
  const block = (color: string, w: number, h: number, d: number, x: number, y: number, z: number) =>
    put(color, new THREE.BoxGeometry(w, h, d), x, y, z);
  const pole = (color: string, radius: number, height: number, x: number, y: number, z: number) =>
    put(color, new THREE.CylinderGeometry(radius, radius, height, 8), x, y, z);
  const ball = (color: string, radius: number, x: number, y: number, z: number) =>
    put(color, new THREE.IcosahedronGeometry(radius, 1), x, y, z);
  const ring = (color: string, radius: number, x: number, y: number, z: number) => {
    const geometry = new THREE.TorusGeometry(radius, 0.025, 4, 32);
    geometry.rotateX(Math.PI / 2);
    put(color, geometry, x, y, z);
  };
  const player = (x: number, z: number, shirt: string) => {
    for (const dx of [-0.045, 0.045]) pole(DARK, 0.028, 0.2, x + dx, 0.25, z);
    put(shirt, new THREE.CapsuleGeometry(0.085, 0.13, 3, 8), x, 0.48, z);
    ball(SKIN, 0.07, x, 0.71, z);
  };

  // ---------- Pelataran ----------
  block(STONE, 8.4, 0.08, 4.2, -14.4, 0.04, 0.6);
  block(PATH, 1.2, 0.02, 1.6, -15, 0.09, 2.4);

  // ---------- Aula latihan beratap lengkung ----------
  const hall = { x: -15, z: 0.5, w: 4.5, h: 1.6, d: 2.5 };
  block(WALL, hall.w, hall.h, hall.d, hall.x, hall.h / 2, hall.z);
  block(STONE, hall.w + 0.12, 0.24, hall.d + 0.12, hall.x, 0.12, hall.z);
  block(TRIM, hall.w + 0.24, 0.14, hall.d + 0.24, hall.x, hall.h + 0.05, hall.z);
  const radius = hall.d / 2 + 0.05;
  const squash = 0.92;
  const vault = new THREE.CylinderGeometry(radius, radius, hall.w + 0.1, 28, 1, true, 0, Math.PI);
  vault.rotateZ(Math.PI / 2);
  vault.scale(1, squash, 1);
  put(ROOF, vault, hall.x, hall.h + 0.1, hall.z);
  for (let i = 0; i <= 8; i++) {
    const rib = new THREE.TorusGeometry(radius + 0.015, i % 8 === 0 ? 0.075 : 0.03, 6, 28, Math.PI);
    rib.rotateY(Math.PI / 2);
    rib.scale(1, squash, 1);
    put(i % 8 === 0 ? TRIM : ROOF_DARK, rib, hall.x - hall.w / 2 + (hall.w / 8) * i, hall.h + 0.1, hall.z);
  }
  // Jendela setengah lingkaran di kedua ujung atap.
  for (const side of [-1, 1]) {
    const end = hall.x + (side * hall.w) / 2;
    for (const [color, size, out] of [[WALL, radius, 0.02], [GLASS, radius * 0.74, 0.04]] as const) {
      const disc = new THREE.CircleGeometry(size, 24, 0, Math.PI);
      disc.rotateY((side * Math.PI) / 2);
      disc.scale(1, squash, 1);
      put(color, disc, end + side * out, hall.h + 0.1, hall.z);
    }
    for (const dz of [-0.45, 0, 0.45]) block(TRIM, 0.03, dz ? 0.7 : 0.86, 0.035, end + side * 0.06, hall.h + (dz ? 0.45 : 0.53), hall.z + dz);
  }
  // Dinding kaca depan dan belakang.
  for (const face of [-1, 1]) {
    const z = hall.z + face * (hall.d / 2 + 0.02);
    for (let i = 0; i < 6; i++) {
      const x = hall.x - hall.w / 2 + 0.4 + i * 0.74;
      if (face === 1 && (i === 2 || i === 3)) continue;
      block(TRIM, 0.56, 1, 0.04, x, 0.84, z);
      block(GLASS, 0.48, 0.92, 0.04, x, 0.84, z + face * 0.02);
      block(TRIM, 0.03, 0.92, 0.02, x, 0.84, z + face * 0.05);
      block(ORANGE, 0.1, hall.h, 0.08, x + 0.37, hall.h / 2, z);
    }
  }
  // Pintu masuk.
  const front = hall.z + hall.d / 2;
  block(DARK, 1.1, 0.98, 0.05, -15, 0.55, front + 0.03);
  for (const side of [-1, 1]) {
    block(GLASS, 0.46, 0.88, 0.04, -15 + side * 0.25, 0.54, front + 0.06);
    pole(TRIM, 0.05, 1.15, -15 + side * 0.82, 0.62, front + 0.5);
  }
  block(TEAL, 1.9, 0.12, 0.66, -15, 1.25, front + 0.3);
  block(TRIM, 1.96, 0.04, 0.72, -15, 1.33, front + 0.3);

  // ---------- Gedung kebugaran dengan panel surya ----------
  block(TRIM, 2.1, 1.5, 2.3, -11.55, 0.75, 0.45);
  block(DARK, 2.24, 0.14, 2.44, -11.55, 1.56, 0.45);
  for (let i = 0; i < 5; i++) {
    const x = -12.35 + i * 0.4;
    block(GLASS, 0.34, 1.1, 0.04, x, 0.74, 1.62);
    block(METAL, 0.03, 1.14, 0.06, x + 0.2, 0.74, 1.63);
  }
  for (let i = 0; i < 4; i++) block(GLASS, 0.04, 0.6, 0.36, -10.49, 0.85, -0.3 + i * 0.5);
  for (const z of [-0.25, 0.4, 1.05]) {
    const panel = new THREE.BoxGeometry(1.6, 0.05, 0.45);
    panel.rotateX(0.3);
    put(SOLAR, panel, -11.55, 1.78, z);
    block(METAL, 1.5, 0.12, 0.05, -11.55, 1.69, z - 0.14);
  }

  // Semak di depan gedung.
  for (const x of [-17.1, -16.7, -16.3, -13.7, -13.3, -12.9]) ball(HEDGE, 0.2, x, 0.24, 2.15);

  // ---------- Lapangan utama ----------
  pitch(-16, 7, 6, 7.5);
  ring(TRIM, 0.95, -16, 0.155, 7);
  ball(TRIM, 0.06, -16, 0.19, 7);
  for (const side of [-1, 1]) {
    const line = -16 + side * 3;
    // Kotak penalti, gawang, dan jaring.
    for (const [depth, width] of [[1.1, 3.6], [0.45, 1.9]]) {
      block(TRIM, 0.05, 0.02, width, line - side * depth, 0.145, 7);
      for (const dz of [-width / 2, width / 2]) block(TRIM, depth, 0.02, 0.05, line - (side * depth) / 2, 0.145, 7 + dz);
    }
    for (const dz of [-0.75, 0.75]) {
      pole(TRIM, 0.035, 0.75, line, 0.5, 7 + dz);
      pole(METAL, 0.015, 0.55, line + side * 0.3, 0.4, 7 + dz);
      block(TRIM, 0.32, 0.03, 0.03, line + side * 0.15, 0.86, 7 + dz);
    }
    block(TRIM, 0.06, 0.06, 1.56, line, 0.88, 7);
    for (let dz = -0.6; dz <= 0.61; dz += 0.2) block(METAL, 0.012, 0.6, 0.012, line + side * 0.3, 0.42, 7 + dz);
    // Lampu sorot dan bendera sudut.
    for (const z of [3.1, 10.9]) {
      pole(METAL, 0.05, 3.6, line + side * 0.1, 1, z);
      block(DARK, 0.56, 0.3, 0.14, line + side * 0.1, 2.86, z);
      for (const dx of [-0.17, 0, 0.17]) block(TRIM, 0.12, 0.2, 0.17, line + side * 0.1 + dx, 2.86, z);
      pole(TRIM, 0.015, 0.45, line, 0.36, z < 7 ? 3.3 : 10.7);
      block(ORANGE, 0.18, 0.11, 0.015, line - side * 0.09, 0.53, z < 7 ? 3.3 : 10.7);
    }
  }
  // Pagar belakang gawang.
  for (const x of [-19.25, -12.8]) {
    for (let z = 3.6; z <= 10.45; z += 0.57) pole(METAL, 0.018, 0.5, x, 0.3, z);
    for (const y of [0.34, 0.54]) block(METAL, 0.025, 0.025, 6.85, x, y, 7.02);
  }
  // Bangku cadangan beratap.
  for (const x of [-17.6, -14.4]) {
    block(DARK, 1.5, 0.06, 0.28, x, 0.28, 2.85);
    block(GLASS, 1.6, 0.55, 0.05, x, 0.5, 2.65);
    block(ORANGE, 1.7, 0.06, 0.55, x, 0.82, 2.82);
    for (const dx of [-0.5, 0, 0.5]) player(x + dx, 2.88, TEAL);
  }

  // Sesi latihan: pemain, bola, boneka tembok, gawang lari, dan tangga kelincahan.
  const squad: [number, number, string][] = [
    [-17.8, 5, ORANGE], [-16.9, 8.2, ORANGE], [-15.6, 5.6, ORANGE], [-15, 8.8, TEAL], [-17.3, 9.6, TEAL], [-14.6, 6.4, TEAL], [-18.6, 7, TRIM],
  ];
  for (const [x, z, shirt] of squad) {
    player(x, z, shirt);
    ball(TRIM, 0.07, x + 0.22, 0.2, z + 0.12);
  }
  for (let i = 0; i < 4; i++) {
    const z = 5.9 + i * 0.28;
    put(SOLAR, new THREE.CapsuleGeometry(0.09, 0.32, 3, 8), -14.1, 0.45, z);
    ball(SOLAR, 0.08, -14.1, 0.8, z);
  }
  for (let i = 0; i < 4; i++) {
    const x = -17.6 + i * 0.45;
    for (const dz of [-0.18, 0.18]) pole(ORANGE, 0.018, 0.22, x, 0.25, 4.1 + dz);
    block(ORANGE, 0.03, 0.03, 0.4, x, 0.36, 4.1);
  }
  for (const dz of [-0.17, 0.17]) block(ORANGE, 2.1, 0.015, 0.035, -15.6, 0.15, 10.1 + dz);
  for (let i = 0; i <= 7; i++) block(ORANGE, 0.035, 0.015, 0.34, -16.65 + i * 0.3, 0.15, 10.1);
  for (let i = 0; i < 8; i++) put(ORANGE, new THREE.ConeGeometry(0.18, 0.45, 8), -18 + i * 0.55, 0.3, 11.5);

  // ---------- Kolam pemulihan ----------
  block(PATH, 2.3, 0.1, 2.3, -11.3, 0.05, 3.9);
  block(TRIM, 1.8, 0.14, 1.7, -11.3, 0.1, 3.9);
  block(GLASS, 1.6, 0.04, 1.5, -11.3, 0.18, 3.9);
  for (const dx of [-0.27, 0.27]) block(METAL, 0.025, 0.025, 1.5, -11.3 + dx, 0.22, 3.9);
  for (const dz of [-0.15, 0.15]) pole(METAL, 0.02, 0.35, -10.52, 0.32, 3.9 + dz);

  // ---------- Lintasan lari cepat ----------
  block(ROOF, 2.1, 0.06, 5.6, -11.3, 0.06, 8.3);
  for (let i = 0; i <= 3; i++) block(TRIM, 0.04, 0.012, 5.4, -12.25 + i * 0.633, 0.096, 8.3);
  for (const z of [5.8, 10.8]) block(TRIM, 1.94, 0.012, 0.06, -11.3, 0.098, z);
  player(-11.93, 6.4, TEAL);
  player(-11.3, 7.5, ORANGE);
  player(-10.67, 6.9, TRIM);

  buckets.forEach(({ position, normal }, color) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
    add(geometry, color);
  });
}