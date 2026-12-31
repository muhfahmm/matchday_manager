import * as THREE from "three";
import type { Kit } from "./kit";
import { addCars, CAR_COLORS, type CarPlacement } from "./cars";
import { createTrees, type TreePlacement } from "./trees";

export const PARKING_LOTS: [number, number][] = [[15, 9.8], [-1.5, 10.2]];

const PINE_COUNT = 240;
const PINE_CLUSTER_CENTERS: [number, number][] = [[-36, -8], [-33, 12], [-28, 28], [-4, 29], [20, 30], [35, 15], [38, -6], [-42, 24]];

export function addParking(scene: THREE.Scene, { box }: Kit): void {
  const cars: CarPlacement[] = [];
  let index = 0;
  for (const [x, z] of PARKING_LOTS) {
    box(7, 0.06, 3, "#565a63", x, 0.07, z);
    for (let i = 0; i < 9; i++) {
      box(0.05, 0.02, 1.3, "#f4f6f2", x - 3.2 + i * 0.8, 0.11, z - 0.7);
      if (i % 3 !== 2 && i < 8) {
        cars.push({
          x: x - 2.8 + i * 0.8,
          y: 0.11,
          z: z - 0.7,
          turn: Math.PI / 2,
          color: CAR_COLORS[(index * 7) % CAR_COLORS.length],
        });
        index++;
      }
    }
  }
  addCars(scene, cars);
}

// Kelompok pinus di perbukitan agar siluet hutan tidak seragam.
export function addPines(scene: THREE.Scene, terrainHeight: (x: number, z: number) => number): void {
  const placements: TreePlacement[] = [];
  for (let i = 0; i < PINE_COUNT; i++) {
    const [centerX, centerZ] = PINE_CLUSTER_CENTERS[i % PINE_CLUSTER_CENTERS.length];
    const step = Math.floor(i / PINE_CLUSTER_CENTERS.length);
    const x = centerX + Math.cos(step * 2.4) * Math.sqrt(step) * 0.95;
    const z = centerZ + Math.sin(step * 2.4) * Math.sqrt(step) * 0.95;
    const size = 0.6 + ((i * 37) % 11) / 14;
    // Pangkal sedikit dibenamkan agar batang tidak melayang di lereng.
    placements.push({ position: new THREE.Vector3(x, terrainHeight(x, z) - 0.08, z), size, turn: i * 1.7 });
  }
  scene.add(createTrees("pine", placements));
}