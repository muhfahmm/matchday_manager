import * as THREE from "three";
import type { Kit } from "../world/kit";

const NAVY = "#283352", WHITE = "#f5f7f8", METAL = "#aab3bd", DARK = "#2b313c";
const GLASS = "#5b93b5", TOWER = "#9fd0e6", RED = "#b8433a", GOLD = "#e3b23c";
const LIGHT = "#fff2bd", GREEN = "#3f8f46", PAVE = "#c4bcb0", WOOD = "#9a6b43";

type Point = [number, number, number];

export function addClubHouse({ add, box, building, door }: Kit): void {
  const up = new THREE.Vector3(0, 1, 0);

  const strut = (a: Point, b: Point, r: number, color: string) => {
    const from = new THREE.Vector3(...a);
    const dir = new THREE.Vector3(...b).sub(from);
    const mid = from.clone().addScaledVector(dir, 0.5);
    const m = add(new THREE.CylinderGeometry(r, r, dir.length(), 8), color, mid.x, mid.y, mid.z);
    m.quaternion.setFromUnitVectors(up, dir.normalize());
  };

  const sign = (text: string, w: number, h: number, x: number, y: number, z: number) => {
    box(w + 0.1, h + 0.1, 0.06, GOLD, x, y, z - 0.04);
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = Math.round((512 * h) / w);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = NAVY;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = WHITE;
    ctx.font = `bold ${Math.round(canvas.height * 0.55)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width - 24);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const m = add(new THREE.PlaneGeometry(w, h), WHITE, x, y, z);
    m.material = new THREE.MeshBasicMaterial({ map });
  };

  // Jendela menghadap depan, z = permukaan dinding
  const win = (x: number, y: number, z: number, w: number, h: number) => {
    box(w + 0.12, h + 0.12, 0.06, DARK, x, y, z + 0.02);
    box(w, h, 0.03, GLASS, x, y, z + 0.06);
    box(0.04, h, 0.02, METAL, x, y, z + 0.085);
    box(w + 0.2, 0.07, 0.16, WHITE, x, y - h / 2 - 0.09, z + 0.07);
  };

  // ---------- Volume utama ----------
  building(15, 4.5, 6, 3, 3.6, "#d5d9de", NAVY);
  building(19.5, 7.5, 2.6, 1.8, 2.4, RED, "#3a3f4a");
  door(15, 6.32);
  door(19.5, 8.72);
  box(6.1, 0.2, 3.7, DARK, 15, 0.1, 4.5);
  box(2.7, 0.2, 2.5, DARK, 19.5, 0.1, 7.5);
  for (const x of [12.04, 17.96]) box(0.2, 3, 0.2, NAVY, x, 1.5, 6.28);

  // Jendela, papan nama, kanopi
  for (const x of [13.15, 16.85]) {
    win(x, 1.1, 6.3, 1.6, 0.9);
    win(x, 2.4, 6.3, 1.6, 0.55);
  }
  sign("CLUB HOUSE", 1.8, 0.45, 15, 2.4, 6.37);
  box(2, 0.1, 0.8, NAVY, 15, 1.85, 6.68);
  box(2, 0.08, 0.04, GOLD, 15, 1.82, 7.09);
  for (const x of [14.1, 15.9]) strut([x, 0, 7.0], [x, 1.85, 7.0], 0.035, METAL);

  // ---------- Menara kaca ----------
  box(2.2, 5, 2.2, TOWER, 17, 2.5, 3.6);
  box(2.4, 0.2, 2.4, NAVY, 17, 5.1, 3.6);
  // Kisi rangka kaca pada keempat sisi
  for (const s of [-1, 1]) {
    for (const d of [-1.1, -0.37, 0.37, 1.1]) {
      box(0.05, 5, 0.05, WHITE, 17 + d, 2.5, 3.6 + s * 1.11);
      box(0.05, 5, 0.05, WHITE, 17 + s * 1.11, 2.5, 3.6 + d);
    }
    for (const y of [1.2, 2.4, 3.6, 4.95]) {
      box(2.22, 0.05, 0.05, WHITE, 17, y, 3.6 + s * 1.11);
      box(0.05, 0.05, 2.22, WHITE, 17 + s * 1.11, y, 3.6);
    }
  }

  // Jam menara
  add(new THREE.CircleGeometry(0.48, 32), WHITE, 17, 4.25, 4.75);
  add(new THREE.TorusGeometry(0.48, 0.045, 8, 32), GOLD, 17, 4.25, 4.76);
  strut([17, 4.25, 4.78], [17, 4.6, 4.78], 0.02, DARK);
  strut([17, 4.25, 4.78], [17.24, 4.25, 4.78], 0.028, DARK);

  // Bendera klub
  strut([17, 5.2, 3.6], [17, 6.6, 3.6], 0.035, METAL);
  box(0.9, 0.25, 0.03, NAVY, 17.47, 6.42, 3.6);
  box(0.9, 0.25, 0.03, GOLD, 17.47, 6.17, 3.6);
  add(new THREE.SphereGeometry(0.07, 10, 8), GOLD, 17, 6.64, 3.6);

  // ---------- Teras atap ----------
  for (let x = 12.15; x <= 15.75; x += 0.72) strut([x, 3.15, 6.15], [x, 3.7, 6.15], 0.025, METAL);
  strut([12.15, 3.7, 6.15], [15.75, 3.7, 6.15], 0.035, METAL);
  box(0.8, 0.4, 0.6, METAL, 12.8, 3.4, 3.6);
  box(0.8, 0.4, 0.6, METAL, 14, 3.4, 3.6);

  // ---------- Toko klub ----------
  for (const x of [18.6, 20.4]) win(x, 0.95, 8.7, 0.5, 0.75);
  for (let i = 0; i < 8; i++) {
    const a = add(new THREE.BoxGeometry(0.325, 0.06, 0.55), i % 2 ? WHITE : RED,
      18.3625 + i * 0.325, 1.65, 8.95);
    a.rotation.x = 0.3;
  }
  sign("TOKO KLUB", 1.6, 0.36, 19.5, 2.25, 8.6);

  // ---------- Halaman depan ----------
  box(1.6, 0.04, 2, PAVE, 15, 0.02, 7.3);
  for (const x of [12.9, 16.9]) {
    box(1.2, 0.1, 0.35, WOOD, x, 0.4, 7);
    box(1.2, 0.3, 0.07, WOOD, x, 0.65, 6.83);
    for (const dx of [-0.5, 0.5]) box(0.08, 0.36, 0.3, DARK, x + dx, 0.18, 7);
  }
  for (const x of [14.0, 16.0]) {
    add(new THREE.CylinderGeometry(0.2, 0.15, 0.35, 12), DARK, x, 0.175, 7.55);
    add(new THREE.SphereGeometry(0.26, 12, 10), GREEN, x, 0.55, 7.55);
    add(new THREE.SphereGeometry(0.07, 8, 8), LIGHT, x < 15 ? 14.1 : 15.9, 1.6, 7.06); // lampu di tiang kanopi
  }
}