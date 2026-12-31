import * as THREE from "three";

export interface Kit {
  add: (geometry: THREE.BufferGeometry, color: string, x?: number, y?: number, z?: number) => THREE.Mesh;
  box: (width: number, height: number, depth: number, color: string, x: number, y: number, z: number) => THREE.Mesh;
  pitch: (x: number, z: number, width: number, depth: number) => void;
  building: (x: number, z: number, width: number, height: number, depth: number, wall: string, roof: string) => void;
  door: (x: number, z: number) => void;
}

// Kaca, atap, dan logam dibuat lebih halus daripada beton dan rumput.
const SURFACES: Record<string, THREE.MeshStandardMaterialParameters> = {
  "#9fd0e6": { roughness: 0.15, metalness: 0.5 },
  "#aab3bd": { roughness: 0.35, metalness: 0.7 },
  "#f2f3ef": { roughness: 0.45 },
  "#283352": { roughness: 0.55 },
  "#474c57": { roughness: 0.75 },
};

export function createKit(scene: THREE.Scene) {
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const paint = (color: string) => {
    let material = materials.get(color);
    if (!material) {
      material = new THREE.MeshStandardMaterial({ color, ...(SURFACES[color] ?? { roughness: 0.9 }), side: THREE.DoubleSide });
      materials.set(color, material);
    }
    return material;
  };
  const add: Kit["add"] = (geometry, color, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, paint(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  const geometries = new Map<string, THREE.BoxGeometry>();
  const box: Kit["box"] = (width, height, depth, color, x, y, z) => {
    const key = `${width}:${height}:${depth}`;
    let geometry = geometries.get(key);
    if (!geometry) {
      geometry = new THREE.BoxGeometry(width, height, depth);
      geometries.set(key, geometry);
    }
    return add(geometry, color, x, y, z);
  };
  const pitch: Kit["pitch"] = (x, z, width, depth) => {
    for (let i = 0; i < 8; i++) box(width / 8, 0.1, depth, i % 2 ? "#3c7a36" : "#4a8c40", x - width / 2 + (width / 8) * (i + 0.5), 0.08, z);
    for (const side of [-1, 0, 1]) box(0.07, 0.02, depth, "#e8eee8", x + (side * width) / 2, 0.14, z);
    for (const side of [-1, 1]) box(width, 0.02, 0.07, "#e8eee8", x, 0.14, z + (side * depth) / 2);
  };
  const building: Kit["building"] = (x, z, width, height, depth, wall, roof) => {
    box(width + 1.4, 0.1, depth + 1.4, "#8b8d90", x, 0.05, z);
    box(width, height, depth, wall, x, height / 2, z);
    box(width + 0.3, 0.22, depth + 0.3, roof, x, height + 0.11, z);
    box(width * 0.4, 0.4, depth * 0.4, "#9aa0a8", x - width * 0.15, height + 0.4, z);
    for (let y = 0.55; y < height - 0.3; y += 0.8) {
      for (let column = 0.6; column < width; column += 0.9) box(0.5, 0.4, 0.05, "#9fd0e6", x - width / 2 + column, y, z + depth / 2 + 0.03);
    }
  };
  const door: Kit["door"] = (x, z) => {
    box(0.8, 0.9, 0.08, "#2a2f3d", x, 0.45, z);
    box(1.4, 0.1, 0.6, "#2fd3ac", x, 1, z + 0.25);
  };
  return { paint, kit: { add, box, pitch, building, door } satisfies Kit };
}
