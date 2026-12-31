import * as THREE from "three";
import type { Kit } from "./kit";

export function addParking({ box }: Kit): void {
  for (const [x, z] of [[15, 9.8], [-1.5, 10.2]]) {
    box(7, 0.06, 3, "#565a63", x, 0.07, z);
    for (let i = 0; i < 9; i++) {
      box(0.05, 0.02, 1.3, "#f4f6f2", x - 3.2 + i * 0.8, 0.11, z - 0.7);
      if (i % 3 !== 2 && i < 8) box(0.45, 0.3, 0.85, ["#d14b3f", "#e9edf2", "#3d5aa8"][i % 3], x - 2.8 + i * 0.8, 0.26, z - 0.7);
    }
  }
}

// Kelompok pinus di perbukitan agar siluet hutan tidak seragam.
export function addPines(scene: THREE.Scene, terrainHeight: (x: number, z: number) => number): void {
  const pines = new THREE.InstancedMesh(new THREE.ConeGeometry(0.55, 2, 7), new THREE.MeshStandardMaterial({ color: "#2f5136", roughness: 0.9 }), 240);
  const placement = new THREE.Object3D();
  const centers = [[-36, -8], [-33, 12], [-28, 28], [-4, 29], [20, 30], [35, 15], [38, -6], [-42, 24]];
  for (let i = 0; i < 240; i++) {
    const [centerX, centerZ] = centers[i % centers.length];
    const step = Math.floor(i / centers.length);
    const x = centerX + Math.cos(step * 2.4) * Math.sqrt(step) * 0.95;
    const z = centerZ + Math.sin(step * 2.4) * Math.sqrt(step) * 0.95;
    const size = 0.6 + ((i * 37) % 11) / 14;
    placement.position.set(x, terrainHeight(x, z) + size, z);
    placement.scale.setScalar(size);
    placement.updateMatrix();
    pines.setMatrixAt(i, placement.matrix);
  }
  pines.castShadow = true;
  scene.add(pines);
}
