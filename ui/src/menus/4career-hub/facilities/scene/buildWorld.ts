import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { addAcademy } from "./academy/academy";
import { addClubHouse } from "./club/clubHouse";
import { addScoutNetwork } from "./scout/scoutNetwork";
import { DEFAULT_ROOF_STYLE, type RoofStyleId } from "./stadium/roofModel";
import { MAX_LEVEL, STAND_NAMES } from "./stadium/stadiumModel";
import { addStadium } from "./stadium/stadiumExterior";
import { addTrainingCenter } from "./training_center/trainingCenter";
import { createKit } from "./world/kit";
import { addParking, addPines } from "./world/scenery";
import { ZONES } from "./Zones";
import { addApartments, setApartmentDensity, type ApartmentDensity, type Footprint } from "./apartement/apartment";
import { createSurfaces, SURFACE_PRESETS, type SurfacePreset } from "./surfaces";

const WATER_LEVEL = -0.45;
// Jarak minimum vegetasi (unit dunia); radius tajuk terbesar sekitar 1
const CLEARANCE = { road: 2.7, building: 1.3, shore: 2.2 };
const canalX = (z: number) => -23 + 3 * Math.sin(z * 0.13);
const coastZ = (x: number) => -19 + 2.6 * Math.sin(x * 0.16) + 1.3 * Math.sin(x * 0.47);
// Grid ortogonal: setiap jalan adalah satu segmen lurus sejajar sumbu X atau Z.
// Jalan tengah bergeser di x = 9 (dua pertigaan) agar tidak menabrak lapangan scout.
const ROADS = [
  [[-40, -5.5], [9, -5.5]],
  [[9, -2.8], [42, -2.8]],
  [[-40, 14], [42, 14]],
  [[-8, -15], [-8, 34]],
  [[9, -15], [9, 34]],
];

type Surfaces = ReturnType<typeof createSurfaces>;
interface SurfaceState {
  surfaces: Surfaces;
  grass: THREE.InstancedMesh;
  grassMax: number;
  ripple: { value: number };
}

// Ganti tampilan saat berjalan, tanpa membangun ulang dunia
export function setSurfacePreset(scene: THREE.Scene, preset: SurfacePreset) {
  const state = scene.userData.surface as SurfaceState | undefined;
  if (!state) return;
  const { detail, grass, ripple } = SURFACE_PRESETS[preset];
  state.surfaces.uniforms.surfaceDetail.value = detail;
  state.grass.count = Math.floor(state.grassMax * grass);
  state.ripple.value = ripple;
}

interface BuildWorldOptions {
  surfacePreset?: SurfacePreset;
  includeApartments?: boolean;
  apartmentDensity?: ApartmentDensity;
  stadiumLevels?: number[];
  roofStyle?: RoofStyleId;
  includeStadium?: boolean;
  includeWater?: boolean;       // false = dataran tanpa laut, kanal, dan perahu
  includeMountains?: boolean;   // false = tanpa perbukitan
  treeDensity?: number;         // 0–1.5
  includeLegacyPines?: boolean; // true = panggil addPines lama (kerucut)
}

type HeightFn = (x: number, z: number) => number;
type Random = () => number;

// Angka acak berbasis seed agar tata letak sama di setiap muat ulang.
function createRandom(seed: number): Random {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

function noise(x: number, z: number): number {
  const hash = (a: number, b: number) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = THREE.MathUtils.smoothstep(x - ix, 0, 1);
  const fz = THREE.MathUtils.smoothstep(z - iz, 0, 1);
  return THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(hash(ix, iz), hash(ix + 1, iz), fx),
    THREE.MathUtils.lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), fx),
    fz,
  );
}

function createRoadData() {
  const curves = ROADS.map(([[ax, az], [bx, bz]]) =>
    new THREE.LineCurve3(new THREE.Vector3(ax, 0, az), new THREE.Vector3(bx, 0, bz)));
  const samples = curves.map((c) => c.getSpacedPoints(400));
  const coarse = curves.flatMap((c) => c.getSpacedPoints(120));
  const distance = (x: number, z: number) => {
    let best = Infinity;
    for (const p of coarse) best = Math.min(best, (p.x - x) ** 2 + (p.z - z) ** 2);
    return Math.sqrt(best);
  };
  return { curves, samples, distance };
}
type Roads = ReturnType<typeof createRoadData>;

export function buildWorld(scene: THREE.Scene, options: BuildWorldOptions = {}): (seconds: number) => void {
  const {
    stadiumLevels = STAND_NAMES.map(() => MAX_LEVEL),
    roofStyle = DEFAULT_ROOF_STYLE,
    includeStadium = true,
    includeWater = true,
    includeMountains = true,
    treeDensity = 1,
    includeLegacyPines = false,
    surfacePreset = "natural",
    includeApartments = true,
    apartmentDensity = "full",
  } = options;

  const roads = createRoadData();
  // Jarak ke darat: negatif berarti berada di air
  const shoreDistance = (x: number, z: number) =>
    includeWater ? Math.min(z - coastZ(x), Math.abs(x - canalX(z)) - 1.3) : 100;
  const terrainHeight: HeightFn = (x, z) => {
    const inland = shoreDistance(x, z);
    if (inland < 0) return Math.max(-1.8, inland * 0.9);
    const outside = includeMountains ? Math.max(Math.abs(x) - 27, z - 23, 0) : 0;
    if (!outside) return 0;
    const ridge = 2.6 + 1.6 * Math.sin(x * 0.21) * Math.cos(z * 0.17) + 0.7 * Math.sin((x + z) * 0.53);
    // Koridor jalan diratakan agar aspal tidak tertembus atau terlipat
    const corridor = THREE.MathUtils.smoothstep(roads.distance(x, z), 2.2, 7);
    return Math.min(outside / 9, 1) * ridge * Math.min(inland / 3, 1) * corridor;
  };

  const { paint, kit } = createKit(scene);
  const surfaces = createSurfaces();
  const ripple = { value: 1 };
  const terrain = addTerrain(scene, terrainHeight, shoreDistance, roads, surfaces);
  addRoads(scene, roads, terrainHeight, surfaces);
  const firstFacility = scene.children.length;
  if (includeStadium) addStadium(scene, stadiumLevels, roofStyle);
  addTrainingCenter(kit);
  addAcademy(kit);
  addClubHouse(kit);
  addScoutNetwork(kit);
  addParking(kit);
  const facilities = scene.children.slice(firstFacility);
  addFacilityContacts(scene, facilities, surfaces);
  const apartments = includeApartments
    ? addApartments(scene, { roads: ROADS, terrainHeight, shoreDistance, obstacles: facilities, sightlines: ZONES })
    : [];
  levelApartmentGround(terrain, apartments);
  scene.userData.apartments = apartments;
  const grass = addNature(scene, roads, terrainHeight, shoreDistance, THREE.MathUtils.clamp(treeDensity, 0, 1.5), surfaces, apartments, buildingZones(scene, facilities));
  scene.userData.surface = { surfaces, grass, grassMax: grass.count, ripple } satisfies SurfaceState;
  setSurfacePreset(scene, surfacePreset);
  setApartmentDensity(scene, apartmentDensity);
  if (includeLegacyPines) addPines(scene, terrainHeight);

  if (!includeWater) return () => {};
  const water = addWater(scene, ripple);
  const boats = addBoats(scene, paint);
  const update = (seconds: number) => {
    water(seconds);
    boats(seconds);
  };
  update(0);
  return update;
}

function addFacilityContacts(scene: THREE.Scene, roots: THREE.Object3D[], surfaces: Surfaces) {
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3(), size = new THREE.Vector3(), center = new THREE.Vector3();
  roots.forEach((root) => root.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || object instanceof THREE.InstancedMesh) return;
    box.setFromObject(object).getSize(size);
    box.getCenter(center);
    // Hanya benda yang berdiri di tanah; pelat datar dan bidang raksasa dilewati
    if (box.min.y > 0.45 || size.y < 0.5 || Math.max(size.x, size.z) > 14) return;
    surfaces.addContact(center.x, center.z, size.x / 2, size.z / 2);
  }));
}

// Tapak semua mesh fasilitas (termasuk parkir), dibaca dari geometri asli
function buildingZones(scene: THREE.Scene, roots: THREE.Object3D[]) {
  scene.updateMatrixWorld(true);
  const zones: THREE.Box2[] = [];
  const box = new THREE.Box3();
  roots.forEach((root) => root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    box.setFromObject(object);
    if (box.max.x - box.min.x > 30 || box.max.z - box.min.z > 30) return;
    zones.push(new THREE.Box2(new THREE.Vector2(box.min.x, box.min.z), new THREE.Vector2(box.max.x, box.max.z)));
  }));
  return zones;
}

function addTerrain(scene: THREE.Scene, height: HeightFn, shoreDistance: HeightFn, roads: Roads, surfaces: Surfaces) {
  const geometry = new THREE.PlaneGeometry(150, 110, 300, 220);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, 10);
  const position = geometry.attributes.position;
  const colors: number[] = [];
  const surf: number[] = [];
  const color = new THREE.Color();
  const mix = new THREE.Color();
  const blend = (hex: string, t: number) => color.lerp(mix.set(hex), THREE.MathUtils.clamp(t, 0, 1));
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i);
    const y = height(x, z);
    position.setY(i, y);
    const shore = shoreDistance(x, z) + (noise(x * 0.7, z * 0.7) - 0.5) * 0.5;
    color.set("#5b7740");
    blend("#728a4e", (noise(x * 0.12, z * 0.12) - 0.35) * 2);
    blend("#44662f", (noise(x * 0.35 + 9, z * 0.35) - 0.5) * 1.8);
    blend("#6f7442", (y - 2.4) / 2.5);
    blend("#cdb88a", (1.7 - shore) / 1.2); // pasir kering
    blend("#8f7c58", (0.1 - shore) / 0.7); // pasir basah
    color.multiplyScalar(0.96 + noise(x * 2.3, z * 2.3) * 0.08);
    colors.push(color.r, color.g, color.b);
    // x = lembap dekat air, y = tanah padat di tepi jalan
    surf.push(
      THREE.MathUtils.clamp((1.4 - shore) / 1.4, 0, 1),
      1 - THREE.MathUtils.smoothstep(roads.distance(x, z), 1.5, 3),
    );
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("surf", new THREE.Float32BufferAttribute(surf, 2));
  geometry.computeVertexNormals();
  const terrain = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  surfaces.apply(terrain.material, "ground");
  terrain.receiveShadow = true;
  scene.add(terrain);
  return terrain;
}

function levelApartmentGround(
  terrain: THREE.Mesh,
  apartments: { x: number; z: number; halfW: number; halfD: number; base: number }[],
) {
  if (!apartments.length) return;
  const position = terrain.geometry.attributes.position;
  const blendWidth = 1;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    for (const parcel of apartments) {
      const dx = Math.abs(x - parcel.x) - parcel.halfW;
      const dz = Math.abs(z - parcel.z) - parcel.halfD;
      if (dx <= 0 && dz <= 0) {
        position.setY(i, parcel.base);
        break;
      }
      const distance = Math.hypot(Math.max(dx, 0), Math.max(dz, 0));
      if (distance < blendWidth) {
        const weight = 1 - THREE.MathUtils.smoothstep(distance, 0, blendWidth);
        position.setY(i, THREE.MathUtils.lerp(position.getY(i), parcel.base, weight));
      }
    }
  }
  position.needsUpdate = true;
  terrain.geometry.computeVertexNormals();
}

const waveHeight = (x: number, z: number, t: number) =>
  Math.sin(x * 0.5 + t) * 0.04 + Math.sin(x * 0.23 + z * 0.41 + t * 1.3) * 0.035;

const waterVertex = `
  uniform float time;
  varying vec3 vWorld;
  #include <fog_pars_vertex>
  void main() {
    vec3 p = position;
    p.y += sin(p.x * 0.5 + time) * 0.04 + sin(p.x * 0.23 + p.z * 0.41 + time * 1.3) * 0.035;
    vec4 world = modelMatrix * vec4(p, 1.0);
    vWorld = world.xyz;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const waterFragment = `
  uniform float time;
  uniform float ripple;
  uniform vec3 sunDirection;
  varying vec3 vWorld;
  #include <fog_pars_fragment>
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
  }
  void main() {
    vec2 p = vWorld.xz;
    float shore = min(p.y - (-19.0 + 2.6 * sin(p.x * 0.16) + 1.3 * sin(p.x * 0.47)),
                      abs(p.x - (-23.0 + 3.0 * sin(p.y * 0.13))) - 1.3);
    float depth = -shore - 0.5;
    if (depth < -0.3 && abs(p.x) < 74.0 && p.y < 64.0) discard;

    // Gelombang multi-oktaf; sudut tak selaras + distorsi noise mencegah pola grid
    vec2 q = p + 1.8 * vec2(noise(p * 0.23), noise(p * 0.23 + 17.0));
    vec2 slope = vec2(0.0);
    float frequency = 0.7, angle = 0.4, pixel = length(fwidth(p));
    for (int i = 0; i < 7; i++) {
      vec2 d = vec2(cos(angle), sin(angle));
      float fade = 1.0 - smoothstep(0.5, 2.0, pixel * frequency);
      slope += d * cos(dot(d, q) * frequency + time * sqrt(frequency) * 1.4) * 0.026 * ripple * fade;
      frequency *= 1.43;
      angle += 2.4;
    }
    vec3 normal = normalize(vec3(-slope.x, 1.0, -slope.y));
    vec3 view = normalize(cameraPosition - vWorld);
    float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(normal, view), 0.0), 5.0);

    vec3 color = mix(vec3(0.085, 0.22, 0.19), vec3(0.025, 0.12, 0.18), smoothstep(0.0, 4.0, depth));
    color = mix(color, vec3(0.006, 0.05, 0.14), smoothstep(3.0, 18.0, depth));
    color *= 0.8 + 0.35 * max(dot(normal, sunDirection), 0.0);
    vec3 bounce = reflect(-view, normal);
    float cloud = smoothstep(0.45, 0.8, noise(bounce.xz / (abs(bounce.y) + 0.25) * 1.8 + time * 0.01));
    vec3 sky = mix(vec3(0.485, 0.597, 0.716), vec3(0.16, 0.29, 0.5), clamp(bounce.y * 1.6, 0.0, 1.0));
    color = mix(color, mix(sky, vec3(0.75), cloud * 0.5), min(fresnel + 0.04, 0.75));
    float glint = pow(max(dot(normal, normalize(sunDirection + view)), 0.0), 40.0);
    color += vec3(1.0, 0.82, 0.58) * glint * 0.1;

    float foam = (1.0 - smoothstep(0.0, 0.55, depth + 0.12 * sin(time * 0.9 + p.x * 0.4)))
               * smoothstep(0.45, 0.85, noise(p * 3.0 + time * 0.25))
               * smoothstep(0.35, 0.7, noise(p * 0.35));
    color = mix(color, vec3(0.55, 0.62, 0.6), foam * 0.5);
    float alpha = max(mix(0.25, 0.97, smoothstep(0.0, 1.4, depth)), foam * 0.7);
    gl_FragColor = vec4(color, alpha * smoothstep(-0.25, 0.05, depth));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

function addWater(scene: THREE.Scene, ripple: { value: number }): (seconds: number) => void {
  const geometry = new THREE.PlaneGeometry(320, 260, 200, 160);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, -30);
  const material = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      time: { value: 0 },
      sunDirection: { value: new THREE.Vector3(-28, 30, 16).normalize() }, // samakan dengan matahari di ClubScene
    }]),
    vertexShader: waterVertex,
    fragmentShader: waterFragment,
    transparent: true,
    fog: true,
  });
  material.uniforms.ripple = ripple;
  const water = new THREE.Mesh(geometry, material);
  water.position.y = WATER_LEVEL;
  scene.add(water);
  return (seconds) => { material.uniforms.time.value = seconds; };
}

function addBoats(scene: THREE.Scene, paint: ReturnType<typeof createKit>["paint"]) {
  const definitions: [number, number, string][] = [
    [-12, -28, "#c6453b"], [6, -32, "#f1f1ee"], [22, -26, "#f1f1ee"], [-28, -34, "#f1f1ee"],
  ];
  const boats = definitions.map(([x, z, color], index) => {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1.7, 4, 12), paint(color));
    hull.rotation.z = Math.PI / 2;
    hull.scale.z = 1.2;
    hull.scale.x = 0.7;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 2.6, 6), paint("#8a6a4a"));
    mast.position.y = 1.4;
    const shape = new THREE.Shape([new THREE.Vector2(0.08, 0.45), new THREE.Vector2(1.15, 0.55), new THREE.Vector2(0.08, 2.6)]);
    const sailMaterial = new THREE.MeshStandardMaterial({ color: "#f4f1e6", roughness: 0.9, side: THREE.DoubleSide });
    const sail = new THREE.Mesh(new THREE.ShapeGeometry(shape), sailMaterial);
    boat.add(hull, mast, sail);
    boat.position.set(x, 0, z);
    boat.rotation.set(0, index * 1.9, 0, "YXZ");
    scene.add(boat);
    return boat;
  });
  return (seconds: number) => boats.forEach((boat) => {
    const { x, z } = boat.position;
    const h = waveHeight(x, z, seconds);
    boat.position.y = WATER_LEVEL + h + 0.12;
    const yaw = boat.rotation.y;
    boat.rotation.z = Math.atan(waveHeight(x + Math.cos(yaw), z - Math.sin(yaw), seconds) - h);
    boat.rotation.x = -Math.atan(waveHeight(x + Math.sin(yaw), z + Math.cos(yaw), seconds) - h);
  });
}

function ribbon(left: THREE.Vector3[], right: THREE.Vector3[], skip?: (i: number) => boolean): THREE.BufferGeometry {
  const vertices: number[] = [];
  for (let i = 0; i < left.length - 1; i++) {
    if (skip?.(i)) continue;
    for (const p of [left[i], left[i + 1], right[i], right[i], left[i + 1], right[i + 1]]) vertices.push(p.x, p.y, p.z);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function addRoads(scene: THREE.Scene, { curves, samples }: Roads, height: HeightFn, surfaces: Surfaces) {
  const material = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, side: THREE.DoubleSide });
  const shoulder = material("#aaa598"), curb = material("#d6d2c5"), asphalt = material("#3b3f46");
  const line = material("#eeece2"), center = material("#e8c24a");
  surfaces.apply(asphalt, "paving");
  surfaces.apply(shoulder, "paving");
  const rail = new THREE.BoxGeometry(0.1, 0.45, 0.1);

  curves.forEach((curve, index) => {
    const points = samples[index];
    const others = curves.filter((_, j) => j !== index);
    const closest = new THREE.Vector3(), probe = new THREE.Vector3();
    const tangents = points.map((_, i) => curve.getTangentAt(i / (points.length - 1)));
    const strip = (from: number, to: number, lift: number, mat: THREE.Material, skip?: (i: number) => boolean) => {
      const edge = (offset: number) => points.map((p, i) => {
        const t = tangents[i];
        const x = p.x - t.z * offset, z = p.z + t.x * offset;
        return new THREE.Vector3(x, Math.max(height(p.x, p.z), 0) + lift, z);
      });
      const mesh = new THREE.Mesh(ribbon(edge(to), edge(from), skip), mat);
      mesh.receiveShadow = true;
      scene.add(mesh);
    };
    // Potong marka/trotoar yang masuk ke badan jalan lain
    const crossing = (offset: number, reach: number) => (i: number) => [i, i + 1].some((k) => {
      probe.set(points[k].x - tangents[k].z * offset, 0, points[k].z + tangents[k].x * offset);
      return others.some((o) => new THREE.Line3(o.v1, o.v2).closestPointToPoint(probe, true, closest).distanceTo(probe) < reach);
    });
    strip(-1.35, 1.35, 0.025, shoulder);
    strip(-0.95, 0.95, 0.05 + index * 0.001, asphalt);
    for (const side of [-1, 1]) {
      strip(side * 1.04 - 0.06, side * 1.04 + 0.06, 0.07, curb, crossing(side * 1.04, 0.98));
      strip(side * 0.82 - 0.025, side * 0.82 + 0.025, 0.065, line, crossing(side * 0.82, 0.98));
    }
    strip(-0.035, 0.035, 0.065, center, (i) => i % 8 > 3 || crossing(0, 1.35)(i));

    points.forEach((p, i) => {
      if (i % 3 || height(p.x, p.z) > -0.2) return;
      for (const side of [-1.28, 1.28]) {
        const post = new THREE.Mesh(rail, shoulder);
        post.position.set(p.x - tangents[i].z * side, 0.25, p.z + tangents[i].x * side);
        post.castShadow = true;
        scene.add(post);
      }
    });
  });
}

// ---------- Geometri vegetasi ----------
const UP = new THREE.Vector3(0, 1, 0);

function limb(from: THREE.Vector3, to: THREE.Vector3, bottom: number, top: number) {
  const direction = to.clone().sub(from);
  const geometry = new THREE.CylinderGeometry(top, bottom, direction.length(), 6, 1, true);
  geometry.translate(0, direction.length() / 2, 0);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, direction.normalize()));
  geometry.translate(from.x, from.y, from.z);
  return geometry;
}

function foliage() {
  const positions: number[] = [], normals: number[] = [], colors: number[] = [];
  // Urutan titik dibalik bila perlu agar sisi depan menghadap luar
  const triangle = (points: THREE.Vector3[], normal: THREE.Vector3, shade: number) => {
    const face = points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0]));
    if (face.dot(normal) < 0) [points[1], points[2]] = [points[2], points[1]];
    for (const p of points) {
      positions.push(p.x, p.y, p.z);
      normals.push(normal.x, normal.y, normal.z);
      colors.push(shade, shade, shade);
    }
  };
  const build = () => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    return geometry;
  };
  return { triangle, build };
}

function broadleaf(random: Random) {
  const leaves = foliage();
  const top = new THREE.Vector3(0, 0.85, 0);
  const wood = [limb(new THREE.Vector3(), top, 0.11, 0.065)];
  const lobes = [new THREE.Vector3(0, 1.65, 0)];
  for (let i = 0; i < 4; i++) {
    const angle = i * 1.6 + random();
    const lobe = new THREE.Vector3(Math.cos(angle) * 0.45, 1.15 + random() * 0.4, Math.sin(angle) * 0.45);
    lobes.push(lobe);
    wood.push(limb(top, lobe, 0.055, 0.015));
  }
  for (const lobe of lobes) {
    for (let i = 0; i < 90; i++) {
      const y = random() * 2 - 1, a = random() * Math.PI * 2, r = Math.sqrt(1 - y * y);
      const out = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      const at = lobe.clone().addScaledVector(out, 0.27 + random() * 0.16);
      const u = new THREE.Vector3().crossVectors(out, UP).normalize();
      const v = new THREE.Vector3().crossVectors(out, u);
      const spin = random() * Math.PI * 2;
      const points = [0, 2.3, 3.98].map((offset) => at.clone()
        .addScaledVector(u, Math.cos(spin + offset) * 0.14).addScaledVector(v, Math.sin(spin + offset) * 0.14));
      const normal = at.clone().sub(new THREE.Vector3(0, 1.2, 0)).normalize().add(out).add(UP).normalize();
      leaves.triangle(points, normal, 0.55 + 0.3 * (out.y + 1) * 0.5 + random() * 0.2);
    }
  }
  const trunk = mergeGeometries(wood);
  wood.forEach((g) => g.dispose());
  return { trunk, crown: leaves.build() };
}

function pine(random: Random) {
  const needles = foliage();
  const tiers = 10;
  for (let tier = 0; tier < tiers; tier++) {
    const t = tier / tiers;
    const y = 0.55 + t * 1.9;
    const count = 18 - tier;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + tier * 0.7 + random() * 0.3;
      const reach = (0.72 * (1 - t) + 0.14) * (0.75 + random() * 0.45);
      const point = (a: number, r: number, h: number) => new THREE.Vector3(Math.cos(a) * r, h, Math.sin(a) * r);
      needles.triangle(
        [point(angle, 0.02, y + 0.3), point(angle - 0.28, reach * 0.8, y), point(angle + 0.28, reach, y - 0.08 * random())],
        point(angle, 0.7, 0.75).normalize(), 0.6 + t * 0.3 + random() * 0.15,
      );
    }
  }
  const trunk = limb(new THREE.Vector3(), new THREE.Vector3(0, 2.6, 0), 0.1, 0.015);
  return { trunk, crown: needles.build() };
}

function addNature(
  scene: THREE.Scene, roads: Roads, height: HeightFn, shoreDistance: HeightFn, density: number,
  surfaces: Surfaces, apartments: Footprint[], zones: THREE.Box2[],
) {
  const random = createRandom(42);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  // Pohon di antara kamera zona dan objeknya akan menutupi pandangan
  const blocksView = (x: number, z: number) => ZONES.some(({ anchorWorldPos: a, cameraPos: c }) => {
    const dx = c[0] - a[0], dz = c[2] - a[2];
    const t = THREE.MathUtils.clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz), 0, 0.55);
    return Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t) < 2.5;
  });
  const isFree = (x: number, z: number, clearance: number) => {
    // Kotak ini mencakup stadion, fasilitas, dan parkir
    const reserved = Math.abs(x) < 24 && z > -16 && z < 13 && !(x > -6 && x < 7 && z > 8.5);
    const inApartment = apartments.some((a) =>
      Math.abs(x - a.x) < a.halfW + CLEARANCE.building && Math.abs(z - a.z) < a.halfD + CLEARANCE.building);
    const point = new THREE.Vector2(x, z);
    if (zones.some((zone) => zone.distanceToPoint(point) < CLEARANCE.building)) return false;
    return !reserved && !inApartment && shoreDistance(x, z) > CLEARANCE.shore && roads.distance(x, z) > clearance;
  };

  const instanced = (geometry: THREE.BufferGeometry, total: number, params: THREE.MeshStandardMaterialParameters) => {
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ roughness: 1, ...params }), total);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.count = 0;
    scene.add(mesh);
    return mesh;
  };
  const put = (mesh: THREE.InstancedMesh, x: number, y: number, z: number, scale: number, turn: number) => {
    dummy.position.set(x, y, z);
    dummy.scale.set(scale, scale * (0.9 + (turn % 1) * 0.25), scale);
    dummy.rotation.set(0, turn, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(mesh.count, dummy.matrix);
    mesh.setColorAt(mesh.count++, color);
  };

  const total = Math.round(800 * density);
  const leafParams = { vertexColors: true, shadowSide: THREE.DoubleSide };
  const variants = [broadleaf, broadleaf, broadleaf, pine, pine].map((make) => {
    const { trunk, crown } = make(random);
    return { trunk: instanced(trunk, total, { color: "#5d4633" }), crown: instanced(crown, total, leafParams) };
  });
  for (let attempt = 0, count = 0; attempt < total * 18 && count < total; attempt++) {
    const x = random() * 100 - 50, z = random() * 68 - 22;
    if (noise(x * 0.11 + 3, z * 0.11) < 0.45 && random() > 0.08) continue;
    if (!isFree(x, z, CLEARANCE.road) || blocksView(x, z)) continue;
    const y = height(x, z);
    const isPine = y > 0.8 || noise(x * 0.09, z * 0.09 + 20) > 0.66;
    const variant = variants[isPine ? 3 + (count % 2) : count % 3];
    const size = 0.6 + random() * 0.55, turn = random() * Math.PI * 2;
    color.set("#ffffff");
    put(variant.trunk, x, y - 0.14, z, size, turn);
    if (isPine) color.setHSL(0.31 + random() * 0.07, 0.34, 0.17 + random() * 0.07);
    else color.setHSL(0.2 + random() * 0.09, 0.38, 0.25 + random() * 0.1);
    put(variant.crown, x, y - 0.14, z, size, turn);
    surfaces.addContact(x, z, 0.15 * size, 0.15 * size, 0.85);
    count++;
  }

  // Pohon kecil di sudut belakang kavling, ikut grup apartemennya
  for (const group of ["apartments-core", "apartments-extra"]) {
    const parent = scene.getObjectByName(group);
    const lots = (scene.userData.apartments as { x: number; z: number; base: number; rotation: number; core: boolean }[])
      .filter((a) => a.core === (group === "apartments-core"));
    if (!parent || !lots.length) continue;
    const { trunk, crown } = broadleaf(random);
    const meshes = [instanced(trunk, lots.length * 2, { color: "#5d4633" }), instanced(crown, lots.length * 2, leafParams)];
    for (const lot of lots) {
      const back = lot.rotation === 0 ? -1 : 1;
      for (const side of [-1.75, 1.75]) {
        color.setHSL(0.23 + random() * 0.04, 0.36, 0.27 + random() * 0.06);
        const turn = random() * 6;
        meshes.forEach((mesh) => put(mesh, lot.x + side, lot.base, lot.z + back * 1.75, 0.42, turn));
      }
    }
    parent.add(...meshes);
  }

  // Rumpun rumput dan batu, hanya di dataran dan jauh dari trotoar
  const blades = foliage();
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26, x = Math.cos(a) * 0.07, z = Math.sin(a) * 0.07;
    blades.triangle(
      [new THREE.Vector3(x - 0.025, 0, z), new THREE.Vector3(x + 0.025, 0, z), new THREE.Vector3(x * 2, 0.17 + random() * 0.08, z * 2)],
      new THREE.Vector3(0, 1, 0), 1,
    );
  }
  const grass = instanced(blades.build(), Math.round(2500 * density), { vertexColors: true, side: THREE.DoubleSide });
  grass.castShadow = false;
  const rocks = instanced(new THREE.DodecahedronGeometry(0.22, 1), 70, { flatShading: true });
  for (const [mesh, isGrass] of [[grass, true], [rocks, false]] as const) {
    const limit = mesh.instanceMatrix.count;
    for (let attempt = 0; attempt < limit * 8 && mesh.count < limit; attempt++) {
      const x = random() * 90 - 45, z = random() * 62 - 20;
      if (!isFree(x, z, 2) || height(x, z) > 0.5) continue;
      if (isGrass) color.setHSL(0.22 + random() * 0.05, 0.42, 0.25 + random() * 0.1);
      else color.setHSL(0.1, 0.08, 0.35 + random() * 0.15);
      put(mesh, x, height(x, z) - (isGrass ? 0.02 : 0.08), z, 0.5 + random() * 0.7, random() * 6);
    }
  }
  return grass;
}

export function disposeWorld(scene: THREE.Scene) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  scene.traverse((object) => {
    const { geometry, material } = object as Partial<THREE.Mesh>;
    if (geometry) geometries.add(geometry);
    if (material) [material].flat().forEach((m) => materials.add(m));
    if (object instanceof THREE.InstancedMesh) object.dispose();
  });
  materials.forEach((material) => {
    Object.values(material).forEach((value) => { if (value instanceof THREE.Texture) textures.add(value); });
    material.dispose();
  });
  (scene.userData.surface as SurfaceState | undefined)?.surfaces.textures.forEach((t) => textures.add(t));
  delete scene.userData.surface;
  delete scene.userData.apartments;
  textures.forEach((texture) => texture.dispose());
  geometries.forEach((geometry) => geometry.dispose());
}