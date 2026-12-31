import * as THREE from "three";
import type { StadiumRig } from "./stadiumModel";

export const FULL_HOUSE = 0.98;

const UP = new THREE.Vector3(0, 1, 0);

const SHIRT = 0;
const SKIN = 1;
const HAIR = 2;
const PANTS = 3;
const SHOES = 4;

function seeded(seed: number) {
  let value = seed;
  return () => (value = (value * 16807) % 2147483647) / 2147483647;
}

function humanoidGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const add = (
    source: THREE.BufferGeometry,
    part: number,
    limb = 0,
    matrix?: THREE.Matrix4,
  ) => {
    const geometry = source.toNonIndexed();
    source.dispose();
    if (matrix) geometry.applyMatrix4(matrix);
    geometry.deleteAttribute("uv");
    const count = geometry.getAttribute("position").count;
    geometry.setAttribute(
      "aPart",
      new THREE.BufferAttribute(new Float32Array(count).fill(part), 1),
    );
    geometry.setAttribute(
      "aLimb",
      new THREE.BufferAttribute(new Float32Array(count).fill(limb), 1),
    );
    parts.push(geometry);
  };
  const place = (
    x: number,
    y: number,
    z: number,
    tilt = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ) =>
    new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0)),
      new THREE.Vector3(sx, sy, sz),
    );
  const limb = (
    from: number[],
    to: number[],
    radiusFrom: number,
    radiusTo: number,
    part: number,
    arm = 0,
  ) => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const direction = b.clone().sub(a);
    const matrix = new THREE.Matrix4().compose(
      a.clone().add(b).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(UP, direction.clone().normalize()),
      new THREE.Vector3(1, 1, 1),
    );
    add(
      new THREE.CylinderGeometry(
        radiusTo,
        radiusFrom,
        direction.length(),
        5,
        1,
        true,
      ),
      part,
      arm,
      matrix,
    );
  };

  add(
    new THREE.CapsuleGeometry(0.14, 0.26, 2, 6),
    SHIRT,
    0,
    place(0, 0.78, 0.09, 0.12, 1.2, 1, 0.8),
  );
  limb([0, 1.03, 0.08], [0, 1.12, 0.07], 0.05, 0.045, SKIN);
  add(
    new THREE.SphereGeometry(0.105, 6, 5),
    SKIN,
    0,
    place(0, 1.2, 0.07, 0, 0.92, 1.08, 1),
  );
  add(
    new THREE.SphereGeometry(0.113, 6, 3, 0, Math.PI * 2, 0, Math.PI * 0.55),
    HAIR,
    0,
    place(0, 1.215, 0.085, 0.35),
  );

  for (const [side, arm] of [[-1, 1], [1, 2]] as const) {
    limb([side * 0.19, 0.96, 0.08], [side * 0.22, 0.72, 0.1], 0.052, 0.046, SHIRT, arm);
    limb([side * 0.22, 0.72, 0.1], [side * 0.16, 0.55, -0.1], 0.04, 0.034, SKIN, arm);
    add(
      new THREE.SphereGeometry(0.04, 5, 4),
      SKIN,
      arm,
      place(side * 0.16, 0.54, -0.12),
    );
  }

  for (const side of [-1, 1]) {
    limb([side * 0.09, 0.49, 0.1], [side * 0.1, 0.5, -0.3], 0.08, 0.07, PANTS);
    limb([side * 0.1, 0.51, -0.3], [side * 0.1, 0.06, -0.34], 0.066, 0.05, PANTS);
    add(
      new THREE.BoxGeometry(0.11, 0.07, 0.2),
      SHOES,
      0,
      place(side * 0.1, 0.035, -0.38),
    );
  }

  const merged = new THREE.BufferGeometry();
  for (const name of ["position", "normal", "aPart", "aLimb"]) {
    const itemSize = parts[0].getAttribute(name).itemSize;
    const total = parts.reduce(
      (sum, geometry) => sum + geometry.getAttribute(name).array.length,
      0,
    );
    const array = new Float32Array(total);
    let offset = 0;
    for (const geometry of parts) {
      const source = geometry.getAttribute(name).array as Float32Array;
      array.set(source, offset);
      offset += source.length;
    }
    merged.setAttribute(name, new THREE.BufferAttribute(array, itemSize));
  }
  parts.forEach((geometry) => geometry.dispose());
  return merged;
}

const SHIRTS = [
  "#2fd3ac", "#2fd3ac", "#2fd3ac", "#e9eef3", "#e9eef3", "#1f2a5a", "#1f2a5a",
  "#d9b44a", "#c8473d", "#8fa3b8", "#3d6fb5", "#222831", "#b24b7a", "#6b8f4e",
];
const PANTS_COLORS = ["#1c2740", "#26324d", "#1a1d26", "#3b3f48", "#5a5346", "#2c3e5e", "#12151c"];
const SKINS = ["#f6d3b3", "#f1c6a0", "#e3ad84", "#d9a07a", "#b97c55", "#8a5a3b", "#5c3a26", "#3f2718"];
const HAIRS = ["#14100e", "#241a14", "#3a2a1e", "#5a3d26", "#8a6a3c", "#c9a45a", "#8c8c8c", "#6b2f1f"];
const CAPS = ["#2fd3ac", "#1f2a5a", "#e9eef3", "#c8473d"];

export function createCrowd(
  seats: THREE.Matrix4[],
  time: { value: number },
) {
  const random = seeded(11);
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)];
  const total = seats.length;
  const order = Array.from({ length: total }, (_, index) => index);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }

  const geometry = humanoidGeometry();
  const instanced = (size: number) =>
    new THREE.InstancedBufferAttribute(new Float32Array(total * size), size);
  const aShirt = instanced(3);
  const aSkin = instanced(3);
  const aHair = instanced(3);
  const aPants = instanced(3);
  const aPose = instanced(1);
  const aPhase = instanced(1);
  geometry.setAttribute("aShirt", aShirt);
  geometry.setAttribute("aSkin", aSkin);
  geometry.setAttribute("aHair", aHair);
  geometry.setAttribute("aPants", aPants);
  geometry.setAttribute("aPose", aPose);
  geometry.setAttribute("aPhase", aPhase);

  const material = new THREE.MeshStandardMaterial({ roughness: 0.88 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute float aPart;
        attribute float aLimb;
        attribute vec3 aShirt;
        attribute vec3 aSkin;
        attribute vec3 aHair;
        attribute vec3 aPants;
        attribute float aPose;
        attribute float aPhase;
        uniform float uTime;
        varying vec3 vTint;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec3 tint = aPants;
        if (aPart < 0.5) tint = aShirt;
        else if (aPart < 1.5) tint = aSkin;
        else if (aPart < 2.5) tint = aHair;
        else if (aPart > 3.5) tint = vec3(0.012, 0.013, 0.02);
        vTint = tint;
        if (aPose > 0.5) {
          float beat = uTime * 7.0 + aPhase;
          if (aLimb > 0.5) {
            float side = aLimb < 1.5 ? -1.0 : 1.0;
            vec3 pivot = vec3(side * 0.19, 0.96, 0.08);
            float angle = 2.5 + sin(beat) * 0.3;
            vec3 p = transformed - pivot;
            float c = cos(angle);
            float s = sin(angle);
            transformed = pivot + vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
          }
          transformed.y += abs(sin(beat)) * 0.04;
        }`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTint;")
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\ndiffuseColor.rgb *= vTint;",
      );
  };
  material.customProgramCacheKey = () => "stadium-crowd-v2";

  const mesh = new THREE.InstancedMesh(geometry, material, total);
  const color = new THREE.Color();
  const write = (
    attribute: THREE.InstancedBufferAttribute,
    slot: number,
    hex: string,
  ) => {
    color.set(hex);
    attribute.setXYZ(slot, color.r, color.g, color.b);
  };
  const local = new THREE.Matrix4();
  const product = new THREE.Matrix4();
  const spin = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const shift = new THREE.Vector3();

  order.forEach((seatIndex, slot) => {
    const height = 0.94 + random() * 0.14;
    const width = 0.92 + random() * 0.18;
    spin.setFromAxisAngle(UP, (random() - 0.5) * 0.7);
    scale.set(width, height, width);
    shift.set((random() - 0.5) * 0.04, 0, (random() - 0.5) * 0.04);
    local.compose(shift, spin, scale);
    mesh.setMatrixAt(slot, product.multiplyMatrices(seats[seatIndex], local));

    const skin = pick(SKINS);
    write(aShirt, slot, pick(SHIRTS));
    write(aSkin, slot, skin);
    write(aPants, slot, pick(PANTS_COLORS));
    const style = random();
    write(aHair, slot, style < 0.08 ? skin : style < 0.18 ? pick(CAPS) : pick(HAIRS));
    aPose.setX(slot, random() < 0.09 ? 1 : 0);
    aPhase.setX(slot, random() * Math.PI * 2);
  });
  [aShirt, aSkin, aHair, aPants, aPose, aPhase].forEach((attribute) => {
    attribute.needsUpdate = true;
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.count = 0;
  mesh.visible = false;
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  return mesh;
}

export function upgradeCrowd(scene: THREE.Scene): void {
  const rig = scene.userData.rig as StadiumRig | undefined;
  const oldBody = rig?.crowd[0];
  if (!rig || !oldBody || scene.userData.crowdTime) return;

  const seatOffset = new THREE.Matrix4().makeTranslation(0, -0.74, -0.06);
  const seats = Array.from({ length: rig.crowdSeats }, (_, index) => {
    const matrix = new THREE.Matrix4();
    oldBody.getMatrixAt(index, matrix);
    return matrix.multiply(seatOffset);
  });

  for (const mesh of rig.crowd) {
    scene.remove(mesh);
    mesh.geometry.dispose();
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach((material) => material.dispose());
    } else {
      mesh.material.dispose();
    }
    mesh.dispose();
  }

  const time = { value: 0 };
  const crowd = createCrowd(seats, time);
  crowd.userData.total = seats.length;
  scene.add(crowd);
  rig.crowd = [crowd];
  scene.userData.crowdTime = time;
}
