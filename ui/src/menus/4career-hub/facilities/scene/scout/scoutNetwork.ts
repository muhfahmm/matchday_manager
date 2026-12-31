import * as THREE from "three";
import type { Kit } from "../world/kit";

// Ubah ke false jika lapangan menabrak objek lain di depan gedung
const SHOW_PITCH = true;

const WALL = "#e4e7ea", TRIM = "#1f3a5f", DARK = "#2b313c", METAL = "#aab3bd";
const WHITE = "#f5f7f8", BLACK = "#1b1e24", GLASS = "#5b93b5", ACCENT = "#e8902c";
const GRASS = "#3f8f46", GRASS_ALT = "#48a150", LIGHT = "#fff2bd";

type Point = [number, number, number];

export function addScoutNetwork({ add, box, building, door }: Kit): void {
  const up = new THREE.Vector3(0, 1, 0);

  const strut = (a: Point, b: Point, r: number, color: string) => {
    const from = new THREE.Vector3(...a);
    const dir = new THREE.Vector3(...b).sub(from);
    const mid = from.clone().addScaledVector(dir, 0.5);
    const m = add(new THREE.CylinderGeometry(r, r, dir.length(), 8), color, mid.x, mid.y, mid.z);
    m.quaternion.setFromUnitVectors(up, dir.normalize());
  };

  const ball = (x: number, y: number, z: number, r: number) => {
    add(new THREE.SphereGeometry(r, 16, 12), WHITE, x, y, z);
    for (const n of [[0, 1, 0], [0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, 0, -1]]) {
      const cap = add(new THREE.SphereGeometry(r * 1.02, 5, 2, 0, Math.PI * 2, 0, 0.38), BLACK, x, y, z);
      cap.quaternion.setFromUnitVectors(up, new THREE.Vector3(...n));
    }
  };

  // Papan bertulisan (teks digambar di canvas)
  const sign = (text: string, w: number, h: number, x: number, y: number, z: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = Math.round((512 * h) / w);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = TRIM;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = WHITE;
    ctx.font = `bold ${Math.round(canvas.height * 0.5)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width - 24);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const m = add(new THREE.PlaneGeometry(w, h), WHITE, x, y, z);
    m.material = new THREE.MeshBasicMaterial({ map });
  };

  // ---------- Gedung ----------
  building(14.5, -10, 5, 2.2, 3.4, WALL, DARK);
  door(14.5, -8.28);
  box(5.2, 0.22, 3.6, DARK, 14.5, 0.11, -10);
  box(1.5, 0.12, 0.5, METAL, 14.5, 0.06, -7.98);
  for (const x of [12.03, 16.97])
    for (const z of [-11.67, -8.33]) box(0.18, 2.2, 0.18, TRIM, x, 1.1, z);
  box(5.05, 0.14, 0.05, ACCENT, 14.5, 2.03, -8.27);
  box(1.6, 0.1, 0.55, TRIM, 14.5, 1.82, -8.05);
  box(0.45, 0.06, 0.08, LIGHT, 14.5, 1.74, -7.92);

  // Jendela kaca lebar di ruang analisis
  for (const x of [13.05, 15.95]) {
    box(1.34, 0.96, 0.08, DARK, x, 1.25, -8.29);
    box(1.22, 0.84, 0.04, GLASS, x, 1.25, -8.24);
    for (const dx of [-0.2, 0.2]) box(0.04, 0.84, 0.03, METAL, x + dx, 1.25, -8.21);
    box(1.44, 0.08, 0.18, METAL, x, 0.74, -8.23);
  }
  box(0.08, 0.7, 2, DARK, 17.01, 1.3, -10);
  box(0.04, 0.58, 1.86, GLASS, 17.06, 1.3, -10);

  // ---------- Atap: papan nama dan kubah bermotif bola ----------
  for (const x of [12.6, 14.6]) box(0.08, 0.4, 0.08, METAL, x, 2.55, -8.38);
  box(2.7, 0.56, 0.08, DARK, 13.6, 2.93, -8.36);
  sign("AKADEMI SCOUT MUDA", 2.6, 0.46, 13.6, 2.93, -8.31);

  add(new THREE.CylinderGeometry(1.26, 1.3, 0.3, 32), TRIM, 15.4, 2.55, -10);
  add(new THREE.SphereGeometry(1.2, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), WHITE, 15.4, 2.7, -10);
  const patches: Point[] = [[0, 1, 0]];
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    patches.push([Math.sin(a) * 0.89, 0.45, Math.cos(a) * 0.89]);
  }
  for (const n of patches) {
    const cap = add(new THREE.SphereGeometry(1.21, 5, 3, 0, Math.PI * 2, 0, 0.27), BLACK, 15.4, 2.7, -10);
    cap.quaternion.setFromUnitVectors(up, new THREE.Vector3(...n).normalize());
  }

  // ---------- Dek pengamatan: pagar dan kamera tripod ----------
  for (const x of [12.1, 12.7, 13.3, 13.9]) strut([x, 2.4, -8.7], [x, 3.0, -8.7], 0.025, METAL);
  strut([12.1, 3.0, -8.7], [13.9, 3.0, -8.7], 0.03, METAL);
  for (const [x, z] of [[12.9, -9.6], [13.5, -9.6], [13.2, -9.15]])
    strut([x, 2.4, z], [13.2, 3.35, -9.4], 0.025, DARK);
  box(0.28, 0.22, 0.45, BLACK, 13.2, 3.47, -9.4);
  strut([13.2, 3.47, -9.2], [13.2, 3.47, -8.95], 0.08, DARK);
  add(new THREE.SphereGeometry(0.035, 8, 8), "#e5484d", 13.2, 3.61, -9.5);

  if (!SHOW_PITCH) return;

  // ---------- Lapangan latihan mini ----------
  for (let i = 0; i < 6; i++)
    box(0.85, 0.04, 2.4, i % 2 ? GRASS : GRASS_ALT, 12.375 + i * 0.85, 0.02, -6.4);
  const line = (w: number, d: number, x: number, z: number) => box(w, 0.01, d, WHITE, x, 0.047, z);
  for (const z of [-7.5, -5.3]) line(4.9, 0.04, 14.5, z);
  for (const x of [12.05, 14.5, 16.95]) line(0.04, 2.2, x, -6.4);
  const circle = add(new THREE.RingGeometry(0.43, 0.47, 32), WHITE, 14.5, 0.055, -6.4);
  circle.rotation.x = -Math.PI / 2;

  // Gawang di sisi kanan
  for (const z of [-6.95, -5.85]) {
    strut([16.9, 0, z], [16.9, 0.75, z], 0.03, WHITE);
    strut([16.9, 0.75, z], [17.25, 0, z], 0.015, METAL);
  }
  strut([16.9, 0.75, -6.95], [16.9, 0.75, -5.85], 0.03, WHITE);

  // Pemain muda, bola, dan cone latihan
  const player = (x: number, z: number, jersey: string) => {
    for (const dx of [-0.07, 0.07]) strut([x + dx, 0.04, z], [x + dx, 0.34, z], 0.04, DARK);
    add(new THREE.CylinderGeometry(0.13, 0.11, 0.34, 10), jersey, x, 0.51, z);
    for (const s of [-1, 1]) strut([x + s * 0.12, 0.64, z], [x + s * 0.22, 0.42, z], 0.03, jersey);
    add(new THREE.SphereGeometry(0.11, 12, 10), "#c68a63", x, 0.8, z);
  };
  player(13.2, -6.3, ACCENT);
  player(14.9, -5.8, "#d6434a");
  player(16.3, -6.5, "#2f6fd0");
  ball(13.55, 0.14, -6.25, 0.1);
  for (let i = 0; i < 4; i++)
    add(new THREE.ConeGeometry(0.07, 0.16, 10), ACCENT, 12.4 + i * 0.4, 0.12, -5.65);

  // Lampu sorot
  for (const x of [11.8, 17.45]) {
    strut([x, 0, -5.3], [x, 2.8, -5.3], 0.05, METAL);
    box(0.45, 0.26, 0.12, DARK, x, 2.9, -5.3);
    box(0.37, 0.18, 0.02, LIGHT, x, 2.9, -5.37);
  }
}