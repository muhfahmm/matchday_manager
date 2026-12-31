import * as THREE from "three";
import { addAcademy } from "./academy/academy";
import { addClubHouse } from "./club/clubHouse";
import { addScoutNetwork } from "./scout/scoutNetwork";
import { DEFAULT_ROOF_STYLE, type RoofStyleId } from "./stadium/roofModel";
import { MAX_LEVEL, STAND_NAMES } from "./stadium/stadiumModel";
import { addStadium } from "./stadium/stadiumExterior";
import { addTrainingCenter } from "./training_center/trainingCenter";
import { createKit } from "./world/kit";
import { addParking, addPines, PARKING_LOTS } from "./world/scenery";
import { createTrees, type TreePlacement } from "./world/trees";
import { addApartments, APARTMENT_FOOTPRINT, APARTMENT_SITES } from "./world/apartments";

const WATER_LEVEL = -0.45;
const canalX = (z: number) => -23 + 3 * Math.sin(z * 0.13);
const coastZ = (x: number) => -19 + 2.6 * Math.sin(x * 0.16) + 1.3 * Math.sin(x * 0.47);
const ROADS = [
  [[-40, -5], [42, -5]],
  [[-40, 13], [42, 13]],
  [[-8, -15], [-8, 34]],
  [[9, -15], [9, 34]],
];

interface BuildWorldOptions {
  stadiumLevels?: number[];
  roofStyle?: RoofStyleId;
  includeStadium?: boolean;
}

function terrainHeight(x: number, z: number): number {
  const inlandDistance = Math.min(z - coastZ(x), Math.abs(x - canalX(z)) - 1.3);
  if (inlandDistance < 0) return Math.max(-1.6, inlandDistance * 1.2);
  const outside = Math.max(Math.abs(x) - 27, z - 23, 0);
  const ridge = 2.6 + 1.6 * Math.sin(x * 0.21) * Math.cos(z * 0.17) + 0.7 * Math.sin((x + z) * 0.53);
  return Math.min(outside / 9, 1) * ridge * Math.min(inlandDistance / 3, 1);
}

// Angka acak berbasis seed agar tata letak sama di setiap muat ulang.
function createRandom(seed: number): () => number {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

export function buildWorld(scene: THREE.Scene, options: BuildWorldOptions = {}): (seconds: number) => void {
  const {
    stadiumLevels = STAND_NAMES.map(() => MAX_LEVEL),
    roofStyle = DEFAULT_ROOF_STYLE,
    includeStadium = true,
  } = options;
  const { paint, kit } = createKit(scene);
  addTerrain(scene);
  const water = addWater(scene);

  const roadPoints: THREE.Vector3[] = [];
  for (const road of ROADS) {
    const curve = new THREE.CatmullRomCurve3(road.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    roadPoints.push(...curve.getSpacedPoints(90));
    kit.add(new THREE.TubeGeometry(curve, 120, 1.25, 8), "#a3a39a", 0, 0.01).scale.y = 0.035;
    kit.add(new THREE.TubeGeometry(curve, 120, 0.85, 8), "#474c57", 0, 0.03).scale.y = 0.08;
    kit.add(new THREE.TubeGeometry(curve, 120, 0.06, 6), "#d8d5c4", 0, 0.11).scale.y = 0.2;
  }

  if (includeStadium) addStadium(scene, stadiumLevels, roofStyle);
  addTrainingCenter(kit);
  addAcademy(kit);
  addClubHouse(kit);
  addScoutNetwork(kit);
  addParking(scene, kit);
  addApartments(scene, terrainHeight);
  addTrees(scene, roadPoints);
  addPines(scene, terrainHeight);

  const boatDefinitions: [number, number, string][] = [
    [-12, -28, "#c6453b"], [6, -32, "#f1f1ee"], [22, -26, "#f1f1ee"], [-28, -34, "#f1f1ee"],
  ];
  const boats = boatDefinitions.map(([x, z, color]) => {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.8, 4, 10), paint(color));
    hull.rotation.z = Math.PI / 2;
    const sail = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.6, 3), paint("#fbfaf5"));
    sail.position.y = 1.5;
    boat.add(hull, sail);
    boat.position.set(x, WATER_LEVEL + 0.2, z);
    scene.add(boat);
    return boat;
  });

  return (seconds: number) => {
    water(seconds);
    boats.forEach((boat, index) => {
      boat.position.y = WATER_LEVEL + 0.2 + Math.sin(seconds * 1.3 + index) * 0.08;
      boat.rotation.x = Math.sin(seconds + index) * 0.05;
    });
  };
}

function addTerrain(scene: THREE.Scene) {
  const geometry = new THREE.PlaneGeometry(150, 110, 220, 170);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, 10);
  const position = geometry.attributes.position;
  const colors = [];
  const color = new THREE.Color();
  const random = createRandom(7);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const height = terrainHeight(x, z);
    position.setY(i, height);
    const shoreDistance = z - coastZ(x);
    if (height < -0.02 || shoreDistance < 0.9) color.set("#c2ad7c");
    else if (shoreDistance < 1.8) color.set("#8f9150");
    else if (height > 2.4) color.set("#7d7a4c");
    else color.set(Math.sin(x * 0.4) * Math.sin(z * 0.33) > 0.2 ? "#6f8b3a" : "#5c7d35");
    color.multiplyScalar(0.92 + random() * 0.16);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const terrain = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  terrain.receiveShadow = true;
  scene.add(terrain);
}

function addWater(scene: THREE.Scene): (seconds: number) => void {
  const geometry = new THREE.PlaneGeometry(320, 260, 120, 100);
  geometry.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.35, flatShading: true }));
  water.position.set(0, WATER_LEVEL, -30);
  scene.add(water);
  const position = geometry.attributes.position;
  const colors = [];
  const color = new THREE.Color();
  const deep = new THREE.Color("#163a63");
  for (let i = 0; i < position.count; i++) {
    const offshore = coastZ(position.getX(i)) - (position.getZ(i) - 30);
    color.set("#4fa3a5").lerp(deep, THREE.MathUtils.clamp(offshore / 14, 0, 1));
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return (seconds) => {
    for (let i = 0; i < position.count; i++) {
      position.setY(i, Math.sin(position.getX(i) * 0.8 + seconds) * 0.05 + Math.cos(position.getZ(i) * 0.9 + seconds * 1.2) * 0.05);
    }
    position.needsUpdate = true;
  };
}

function addTrees(scene: THREE.Scene, roadPoints: THREE.Vector3[]) {
  const random = createRandom(42);
  const total = 520;
  const placements: TreePlacement[] = [];
  for (let attempt = 0; attempt < 9000 && placements.length < total; attempt++) {
    const x = random() * 100 - 50;
    const z = random() * 68 - 22;
    const height = terrainHeight(x, z);
    const isReserved = Math.abs(x) < 23 && z > -15 && z < 12 && !(x > -7 && x < 8 && z > 8);
    const isOnRoad = roadPoints.some((point) => Math.hypot(point.x - x, point.z - z) < 1.6);
    const isNearParking = PARKING_LOTS.some(([parkingX, parkingZ]) =>
      Math.abs(x - parkingX) < 6.5 && Math.abs(z - parkingZ) < 4.5);
    const isNearApartment = APARTMENT_SITES.some((site) =>
      Math.abs(x - site.x) < APARTMENT_FOOTPRINT.width / 2 + 2.8
      && Math.abs(z - site.z) < APARTMENT_FOOTPRINT.depth / 2 + 2.8);
    if (height < 0 || isReserved || isOnRoad || isNearParking || isNearApartment) continue;
    const size = 0.55 + random() * 0.7;
    placements.push({
      position: new THREE.Vector3(x, height - 0.08, z),
      size,
      turn: random() * Math.PI * 2,
    });
  }
  scene.add(createTrees("broadleaf", placements));
}

export function disposeWorld(scene: THREE.Scene) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      geometries.add(object.geometry);
      if (Array.isArray(object.material)) object.material.forEach((material) => materials.add(material));
      else materials.add(object.material);
      if (object instanceof THREE.InstancedMesh) object.dispose();
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}
