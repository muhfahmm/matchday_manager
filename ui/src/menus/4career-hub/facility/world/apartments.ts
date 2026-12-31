import * as THREE from "three";

export interface ApartmentSite {
  x: number;
  z: number;
  turn: number;
}

export const APARTMENT_FOOTPRINT = { width: 5.4, depth: 3.6 };
export const APARTMENT_SITES: ApartmentSite[] = [
  { x: 24.2, z: -2, turn: 0 },
  { x: 24.2, z: 3.2, turn: 0 },
  { x: 24.2, z: 8.4, turn: 0 },
];

const FLOORS = 5;
const FLOOR_HEIGHT = 1.25;
const BUILDING_HEIGHT = FLOORS * FLOOR_HEIGHT;

type Placement = { x: number; y: number; z: number; turn?: number };

function addInstances(
  parent: THREE.Group,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  placements: Placement[],
) {
  if (!placements.length) {
    geometry.dispose();
    return;
  }
  const mesh = new THREE.InstancedMesh(geometry, material, placements.length);
  const object = new THREE.Object3D();
  placements.forEach(({ x, y, z, turn = 0 }, index) => {
    object.position.set(x, y, z);
    object.rotation.set(0, turn, 0);
    object.updateMatrix();
    mesh.setMatrixAt(index, object.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
}

function addBox(
  parent: THREE.Group,
  material: THREE.Material,
  width: number,
  height: number,
  depth: number,
  x: number,
  y: number,
  z: number,
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
}

function buildApartment(site: ApartmentSite, groundY: number, index: number) {
  const root = new THREE.Group();
  root.position.set(site.x, groundY, site.z);
  root.rotation.y = site.turn;

  const wallColors = ["#d8d2c3", "#c8d5d7", "#dfc5a6"];
  const wall = new THREE.MeshStandardMaterial({ color: wallColors[index % wallColors.length], roughness: 0.82 });
  const concrete = new THREE.MeshStandardMaterial({ color: "#85888a", roughness: 0.92 });
  const trim = new THREE.MeshStandardMaterial({ color: "#f1eee5", roughness: 0.72 });
  const glass = new THREE.MeshStandardMaterial({ color: "#527f91", roughness: 0.22, metalness: 0.32 });
  const balconyMaterial = new THREE.MeshStandardMaterial({
    color: "#b6c8c8",
    roughness: 0.3,
    metalness: 0.2,
    transparent: true,
    opacity: 0.78,
  });
  const dark = new THREE.MeshStandardMaterial({ color: "#303b43", roughness: 0.75 });
  const roofMaterial = new THREE.MeshStandardMaterial({ color: "#4b5056", roughness: 0.82 });
  const width = APARTMENT_FOOTPRINT.width;
  const depth = APARTMENT_FOOTPRINT.depth;

  addBox(root, concrete, width + 0.8, 0.2, depth + 0.8, 0, 0.1, 0);
  addBox(root, wall, width, BUILDING_HEIGHT, depth, 0, BUILDING_HEIGHT / 2, 0);
  addBox(root, roofMaterial, width + 0.22, 0.18, depth + 0.22, 0, BUILDING_HEIGHT + 0.09, 0);

  const bandFront: Placement[] = [];
  const bandSide: Placement[] = [];
  const cornerPosts: Placement[] = [];
  const frontFrames: Placement[] = [];
  const frontPanes: Placement[] = [];
  const sideFrames: Placement[] = [];
  const sidePanes: Placement[] = [];
  const balconyDecks: Placement[] = [];
  const balconyRails: Placement[] = [];

  for (const level of [-1, 1]) {
    for (let floor = 1; floor < FLOORS; floor++) {
      const y = floor * FLOOR_HEIGHT;
      bandFront.push({ x: 0, y, z: level * (depth / 2 + 0.025) });
      bandSide.push({ x: level * (width / 2 + 0.025), y, z: 0 });
    }
  }
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      cornerPosts.push({ x: x * (width / 2 - 0.08), y: BUILDING_HEIGHT / 2, z: z * (depth / 2 - 0.08) });
    }
  }

  const frontColumns = [-1.72, -0.86, 0, 0.86, 1.72];
  const sideColumns = [-0.72, 0.72];
  const frontZ = depth / 2 + 0.045;
  const sideX = width / 2 + 0.045;
  for (let floor = 0; floor < FLOORS; floor++) {
    const y = 0.72 + floor * FLOOR_HEIGHT;
    for (const side of [-1, 1]) {
      for (const x of frontColumns) {
        if (side === 1 && floor === 0 && x === 0) continue;
        frontFrames.push({ x, y, z: side * frontZ });
        frontPanes.push({ x, y, z: side * (frontZ + 0.05) });
      }
      for (const z of sideColumns) {
        sideFrames.push({ x: side * sideX, y, z });
        sidePanes.push({ x: side * (sideX + 0.05), y, z });
      }
    }
    if (floor > 0) {
      for (const x of [-0.86, 0.86]) {
        balconyDecks.push({ x, y: floor * FLOOR_HEIGHT + 0.2, z: depth / 2 + 0.28 });
        balconyRails.push({ x, y: floor * FLOOR_HEIGHT + 0.48, z: depth / 2 + 0.48 });
      }
    }
  }

  addInstances(root, new THREE.BoxGeometry(width + 0.08, 0.07, 0.07), trim, bandFront);
  addInstances(root, new THREE.BoxGeometry(0.07, 0.07, depth + 0.08), trim, bandSide);
  addInstances(root, new THREE.BoxGeometry(0.13, BUILDING_HEIGHT + 0.06, 0.13), trim, cornerPosts);
  addInstances(root, new THREE.BoxGeometry(0.68, 0.86, 0.06), trim, frontFrames);
  addInstances(root, new THREE.BoxGeometry(0.52, 0.7, 0.035), glass, frontPanes);
  addInstances(root, new THREE.BoxGeometry(0.06, 0.86, 0.68), trim, sideFrames);
  addInstances(root, new THREE.BoxGeometry(0.035, 0.7, 0.52), glass, sidePanes);
  addInstances(root, new THREE.BoxGeometry(0.96, 0.1, 0.52), concrete, balconyDecks);
  addInstances(root, new THREE.BoxGeometry(0.9, 0.48, 0.055), balconyMaterial, balconyRails);

  const doorY = 0.92;
  const doorZ = depth / 2 + 0.09;
  addBox(root, dark, 0.86, 1.84, 0.08, 0, doorY, doorZ);
  addBox(root, glass, 0.32, 1.58, 0.035, -0.22, doorY, doorZ + 0.05);
  addBox(root, glass, 0.32, 1.58, 0.035, 0.22, doorY, doorZ + 0.05);
  addBox(root, trim, 1.25, 0.12, 0.62, 0, 1.98, depth / 2 + 0.38);
  addBox(root, dark, width + 0.32, 0.42, depth + 0.32, 0, BUILDING_HEIGHT + 0.39, 0);
  addBox(root, concrete, 1.45, 0.72, 1.2, 0, BUILDING_HEIGHT + 0.96, -0.25);
  addBox(root, roofMaterial, 1.7, 0.12, 1.45, 0, BUILDING_HEIGHT + 1.38, -0.25);

  return root;
}

export function addApartments(
  scene: THREE.Scene,
  terrainHeight: (x: number, z: number) => number,
) {
  const district = new THREE.Group();
  district.name = "apartment-district";
  APARTMENT_SITES.forEach((site, index) => {
    district.add(buildApartment(site, terrainHeight(site.x, site.z), index));
  });
  scene.add(district);
}
