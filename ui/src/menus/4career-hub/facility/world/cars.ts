import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Titik tumpu y = 0 di bawah ban; panjang mobil searah sumbu X (+X = depan).
export interface CarPlacement { x: number; z: number; y: number; turn: number; color: string }

export const CAR_COLORS = [
  "#e4e5e3", "#e4e5e3", "#a9adb1", "#a9adb1", "#5d6268", "#5d6268",
  "#17191c", "#17191c", "#1f2f4a", "#6e2226",
];
export const CAR_NAME = "parking-car";

type Point = [x: number, y: number];
const WHEEL_R = 0.082;
const WHEEL_X = 0.31;

interface Shape { top: Point[]; cabin: Point[]; roof: [number, number] }
const SHAPES: Shape[] = [
  {
    top: [[-0.49, 0.19], [-0.465, 0.245], [-0.3, 0.258], [0.18, 0.246], [0.36, 0.218], [0.465, 0.188], [0.49, 0.14]],
    cabin: [[-0.31, 0.25], [-0.17, 0.362], [-0.08, 0.378], [0.04, 0.366], [0.2, 0.245]],
    roof: [-0.17, 0.045],
  },
  {
    top: [[-0.48, 0.2], [-0.46, 0.285], [-0.2, 0.278], [0.18, 0.262], [0.38, 0.23], [0.46, 0.2], [0.48, 0.15]],
    cabin: [[-0.455, 0.27], [-0.39, 0.405], [-0.15, 0.425], [0.04, 0.405], [0.21, 0.258]],
    roof: [-0.39, 0.045],
  },
];

function sample(points: Point[], x: number) {
  const found = points.findIndex((point) => point[0] >= x);
  const i = found === -1 ? points.length - 1 : Math.max(1, found);
  const [x0, y0] = points[i - 1];
  const [x1, y1] = points[i];
  return THREE.MathUtils.lerp(y0, y1, THREE.MathUtils.clamp((x - x0) / (x1 - x0), 0, 1));
}

function loft(
  x0: number,
  x1: number,
  steps: number,
  section: (x: number) => [y0: number, y1: number, w0: number, w1: number],
) {
  const ring = 24;
  const vertices: number[] = [];
  const index: number[] = [];
  const round = (value: number) => Math.sign(value) * Math.abs(value) ** 0.45;
  for (let i = 0; i <= steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps;
    const [y0, y1, w0, w1] = section(x);
    for (let j = 0; j < ring; j++) {
      const angle = (j / ring) * Math.PI * 2;
      const up = (round(Math.sin(angle)) + 1) / 2;
      vertices.push(x, THREE.MathUtils.lerp(y0, y1, up), round(Math.cos(angle)) * THREE.MathUtils.lerp(w0, w1, up));
    }
  }
  const at = (i: number, j: number) => i * ring + (j % ring);
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < ring; j++) {
      index.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1));
    }
  }
  for (const [i, x, flip] of [[0, x0, false], [steps, x1, true]] as const) {
    const base = vertices.length / 3;
    const [y0, y1] = section(x);
    for (let j = 0; j < ring; j++) vertices.push(...vertices.slice(at(i, j) * 3, at(i, j) * 3 + 3));
    vertices.push(x, (y0 + y1) / 2, 0);
    for (let j = 0; j < ring; j++) {
      const a = base + j;
      const b = base + ((j + 1) % ring);
      index.push(base + ring, flip ? b : a, flip ? a : b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const box = (width: number, height: number, depth: number, x: number, y: number, z: number) =>
  new THREE.BoxGeometry(width, height, depth).translate(x, y, z);

function strut(from: THREE.Vector3, to: THREE.Vector3, thickness: number) {
  const direction = to.clone().sub(from);
  const geometry = new THREE.BoxGeometry(thickness, direction.length(), thickness);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
  const middle = from.clone().add(to).multiplyScalar(0.5);
  return geometry.translate(middle.x, middle.y, middle.z);
}

function merge(parts: THREE.BufferGeometry[]) {
  const flat = parts.map((part) => {
    const geometry = part.index ? part.toNonIndexed() : part.clone();
    geometry.deleteAttribute("uv");
    part.dispose();
    return geometry;
  });
  const merged = mergeGeometries(flat);
  flat.forEach((geometry) => geometry.dispose());
  if (!merged) throw new Error("Unable to merge car geometries with mismatched attributes.");
  return merged;
}

function carParts({ top, cabin, roof }: Shape) {
  const rear = top[0][0];
  const front = top[top.length - 1][0];
  const halfWidth = (x: number) => 0.232 - 0.05 * Math.max(0, (Math.abs(x) - 0.33) / 0.16) ** 2;
  const bottom = (x: number) => {
    const distance = Math.abs(Math.abs(x) - WHEEL_X);
    const arch = WHEEL_R + 0.018;
    return distance < arch ? Math.max(0.058, WHEEL_R + Math.sqrt(arch * arch - distance * distance)) : 0.058;
  };
  const body = loft(rear, front, 72, (x) => [bottom(x), sample(top, x), halfWidth(x), halfWidth(x) * 0.93]);
  const cabinWidth = (y: number) => 0.208 - (y - 0.24) * 0.3;
  const cabinStart = cabin[0][0];
  const cabinEnd = cabin[cabin.length - 1][0];
  const glass = loft(cabinStart, cabinEnd, 24, (x) => [0.225, sample(cabin, x), 0.208, cabinWidth(sample(cabin, x))]);
  const roofPanel = loft(roof[0], roof[1], 10, (x) => {
    const y = sample(cabin, x);
    const width = cabinWidth(y) + 0.003;
    return [y - 0.008, y + 0.008, width, width * 0.94];
  });

  const paint = [body, roofPanel];
  const dark: THREE.BufferGeometry[] = [box(0.72, 0.07, 0.3, 0, 0.11, 0)];
  const metal: THREE.BufferGeometry[] = [];
  const corner = (x: number, y: number, side: number) => new THREE.Vector3(x, y, side * (cabinWidth(y) + 0.002));
  for (const side of [-1, 1]) {
    for (const [a, b] of [[cabinEnd, roof[1]], [cabinStart, roof[0]], [-0.08, -0.08]]) {
      paint.push(strut(corner(a, a === b ? 0.245 : sample(cabin, a), side), corner(b, sample(cabin, b), side), 0.016));
    }
    paint.push(box(0.035, 0.028, 0.055, 0.17, 0.262, side * 0.245));
    dark.push(box(0.36, 0.022, 0.01, 0, 0.067, side * 0.229));
    metal.push(box(0.035, 0.008, 0.008, -0.03, 0.215, side * 0.231));
    metal.push(box(0.035, 0.008, 0.008, -0.17, 0.215, side * 0.231));
    for (const x of [-WHEEL_X, WHEEL_X]) {
      const z = side * 0.196;
      dark.push(new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.068, 24).rotateX(Math.PI / 2).translate(x, WHEEL_R, z));
      const face = z + side * 0.036;
      metal.push(new THREE.TorusGeometry(0.048, 0.007, 6, 24).translate(x, WHEEL_R, face));
      metal.push(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 10).rotateX(Math.PI / 2).translate(x, WHEEL_R, face));
      for (let k = 0; k < 5; k++) {
        metal.push(box(0.011, 0.046, 0.005, 0, 0.026, 0).rotateZ((k / 5) * Math.PI * 2).translate(x, WHEEL_R, face));
      }
    }
  }
  dark.push(box(0.012, 0.045, 0.2, front + 0.002, 0.112, 0));
  dark.push(box(0.012, 0.028, 0.32, front - 0.002, 0.074, 0), box(0.012, 0.035, 0.32, rear + 0.002, 0.085, 0));
  metal.push(box(0.008, 0.026, 0.085, front + 0.009, 0.082, 0), box(0.008, 0.026, 0.085, rear - 0.006, 0.13, 0));

  const lamp = (x: number, z: number, y: number, hex: string) => {
    const geometry = box(0.014, 0.022, 0.072, x, y, z).toNonIndexed();
    const color = new THREE.Color(hex);
    const colors = Array.from({ length: geometry.attributes.position.count }, () => color.toArray()).flat();
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    return geometry;
  };
  const lamps = [-1, 1].flatMap((side) => [
    lamp(front - 0.002, side * 0.13, 0.142, "#eef3f6"),
    lamp(rear + 0.002, side * 0.135, sample(top, rear) - 0.022, "#8c1418"),
  ]);
  return { paint: merge(paint), glass: merge([glass]), dark: merge(dark), metal: merge(metal), lamps: merge(lamps) };
}

function shadowMap() {
  const width = 64;
  const height = 32;
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const x = Math.abs((i % width) / (width - 1) - 0.5) * 2;
    const y = Math.abs(Math.floor(i / width) / (height - 1) - 0.5) * 2;
    const value = (1 - THREE.MathUtils.smoothstep(Math.hypot(Math.max(x - 0.6, 0), Math.max(y - 0.4, 0)), 0, 0.5)) * 255;
    data.set([value, value, value, 255], i * 4);
  }
  const map = new THREE.DataTexture(data, width, height);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function addCars(scene: THREE.Scene, cars: CarPlacement[]) {
  const materials = {
    paint: new THREE.MeshPhysicalMaterial({ roughness: 0.38, metalness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
    glass: new THREE.MeshStandardMaterial({ color: "#1a222b", roughness: 0.08, metalness: 0.7 }),
    dark: new THREE.MeshStandardMaterial({ color: "#101113", roughness: 0.85 }),
    metal: new THREE.MeshStandardMaterial({ color: "#c3c7cb", roughness: 0.3, metalness: 0.85 }),
    lamps: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.2 }),
  };
  const shadow = new THREE.MeshBasicMaterial({
    color: "#000000", alphaMap: shadowMap(), transparent: true, opacity: 0.5, depthWrite: false,
  });
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  SHAPES.forEach((shape, type) => {
    const list = cars.filter((_, index) => (index % 5 < 3 ? 0 : 1) === type);
    if (!list.length) return;
    const instanced = (geometry: THREE.BufferGeometry, material: THREE.Material, casts: boolean, painted = false) => {
      const mesh = new THREE.InstancedMesh(geometry, material, list.length);
      list.forEach((car, index) => {
        dummy.position.set(car.x, car.y, car.z);
        dummy.rotation.y = car.turn;
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
        if (painted) mesh.setColorAt(index, color.set(car.color));
      });
      mesh.castShadow = mesh.receiveShadow = casts;
      mesh.name = CAR_NAME;
      mesh.userData.total = list.length;
      mesh.count = Math.round(list.length * 0.7);
      scene.add(mesh);
    };
    const parts = carParts(shape);
    for (const key of ["paint", "glass", "dark", "metal", "lamps"] as const) {
      instanced(parts[key], materials[key], key !== "lamps", key === "paint");
    }
    instanced(new THREE.PlaneGeometry(1.15, 0.64).rotateX(-Math.PI / 2).translate(0, -0.008, 0), shadow, false);
  });
}

export function setParkingOccupancy(scene: THREE.Scene, occupancy: number) {
  scene.traverse((object) => {
    if (object instanceof THREE.InstancedMesh && object.name === CAR_NAME) {
      object.count = Math.round(object.userData.total * THREE.MathUtils.clamp(occupancy, 0, 1));
    }
  });
}
