import * as THREE from "three";
import { APARTMENT_CONFIG as C } from "./apartmentConfig";
import { ROWS, type ApartmentDensity, type Footprint, type Parcel } from "./apartmentModel";
import { buildApartmentMeshes } from "./apartmentMesh";

export type { ApartmentDensity, Footprint, Parcel };

export interface ApartmentOptions {
  roads?: number[][][];
  terrainHeight?: (x: number, z: number) => number;
  shoreDistance?: (x: number, z: number) => number;
  obstacles?: THREE.Object3D[];
  sightlines?: { anchorWorldPos: number[]; cameraPos: number[] }[];
}

const CORE = "apartments-core";
const EXTRA = "apartments-extra";

export function setApartmentDensity(target: THREE.Object3D, density: ApartmentDensity) {
  const core = target.getObjectByName(CORE), extra = target.getObjectByName(EXTRA);
  if (core) core.visible = density !== "hidden";
  if (extra) extra.visible = density === "full";
}

export function addApartments(target: THREE.Object3D, options: ApartmentOptions = {}) {
  const { roads = [], terrainHeight = () => 0, shoreDistance = () => 100, obstacles = [], sightlines = [] } = options;
  const rect = (x0: number, z0: number, x1: number, z1: number) =>
    new THREE.Box2(new THREE.Vector2(x0, z0), new THREE.Vector2(x1, z1));
  const blocked = roads.map(([[ax, az], [bx, bz]]) =>
    rect(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz))
      .expandByScalar(C.roadHalfWidth + C.roadMargin));
  const box = new THREE.Box3();
  for (const root of obstacles) {
    root.updateMatrixWorld(true);
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      box.setFromObject(object);
      if (box.max.x - box.min.x > 30 || box.max.z - box.min.z > 30) return;
      blocked.push(rect(box.min.x, box.min.z, box.max.x, box.max.z).expandByScalar(C.facilityMargin));
    });
  }

  const parcels: Parcel[] = [];
  const halfW = C.parcelHalfW, halfD = C.parcelHalfD;
  for (const row of ROWS) {
    const road = roads[row.roadIndex];
    if (!road) continue;
    const z = road[0][1] + row.side * (C.roadHalfWidth + C.setback + halfD);
    row.lots.forEach(([x, type, core], i) => {
      const area = rect(x - halfW, z - halfD, x + halfW, z + halfD);
      if (z - halfD < C.northLimitZ) return;
      if (blocked.some((other) => other.intersectsBox(area))) return;
      const points = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => [x + a * halfW, z + b * halfD]));
      if (points.some(([px, pz]) => shoreDistance(px, pz) < C.shoreMargin)) return;
      const maxGround = Math.max(...points.map(([px, pz]) => terrainHeight(px, pz)));
      if (maxGround > C.maxGroundHeight) return;
      const base = terrainHeight(x, road[0][1]);
      const blocksView = sightlines.some(({ anchorWorldPos: a, cameraPos: c }) => {
        const dx = c[0] - a[0], dz = c[2] - a[2];
        const t = THREE.MathUtils.clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz), 0, 0.6);
        return Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t) < C.sightRadius;
      });
      if (blocksView) return;
      const tangent = new THREE.Vector2(
        road[1][0] - road[0][0],
        road[1][1] - road[0][1],
      ).normalize();
      const frontX = row.side * tangent.y;
      const frontZ = -row.side * tangent.x;
      const rotation = Math.atan2(frontX, frontZ);
      parcels.push({ id: `${row.prefix}${i + 1}`, x, z, halfW, halfD, base, type, core, rotation });
    });
  }

  for (const [name, core] of [[CORE, true], [EXTRA, false]] as const) {
    const group = new THREE.Group();
    group.name = name;
    buildApartmentMeshes(group, parcels.filter((p) => p.core === core));
    target.add(group);
  }
  return parcels;
}