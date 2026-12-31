import * as THREE from "three";
import type { StadiumRig } from "./stadiumModel";

// Persentase kursi terisi saat tombol "Penonton" aktif. Turunkan bila perangkat terasa berat.
export const FULL_HOUSE = 0.98;

// Jarak kamera untuk penonton versi halus. Turunkan bila terasa berat.
const DETAIL_DISTANCE = 90;

const UP = new THREE.Vector3(0, 1, 0);
const SKINS = ["#f1c6a0", "#e0ac84", "#c98e66", "#a8704b", "#8a5a3b", "#5c3a26"];
const HAIRS = ["#17110d", "#17110d", "#2e1d12", "#4a2f1b", "#8a5a2b", "#c9a15a", "#8d8d8d", "#b3261e"];
const HOME = ["#2fd3ac", "#2fd3ac", "#2fd3ac", "#2fd3ac", "#e9eef3", "#e9eef3", "#1f2a5a", "#141821", "#d9b44a", "#6b7280"];
const AWAY = ["#c8473d", "#c8473d", "#c8473d", "#e9eef3", "#7f1d1d"];
const AWAY_SECTOR = 1; // tribun Timur Laut untuk suporter tamu
const ULTRAS_SECTOR = 4; // tribun Selatan: hampir semua berdiri

// Bagian tubuh: 0 baju, 1 kulit, 2 rambut, 3 celana, 4 syal, 5 lengan baju, 6 tangan.
// Pose: 0 duduk santai, 1 tepuk tangan, 2 berdiri bersorak, 3 berdiri membentang syal.
type Piece = [THREE.BufferGeometry, number];

// Kapsul membulat di antara dua titik (bahu-siku, siku-tangan, pinggul-lutut).
function limb(from: number[], to: number[], radius: number, part: number, detail: boolean): Piece {
  const start = new THREE.Vector3(...from);
  const span = new THREE.Vector3(...to).sub(start);
  const geometry = detail
    ? new THREE.CapsuleGeometry(radius, span.length(), 2, 8)
    : new THREE.CylinderGeometry(radius, radius, span.length() + radius, 4, 1, true);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, span.clone().normalize()));
  const middle = start.addScaledVector(span, 0.5);
  geometry.translate(middle.x, middle.y, middle.z);
  return [geometry, part];
}

function ball(radius: number, at: number[], part: number, detail: boolean, scale = [1, 1, 1]): Piece {
  const geometry = new THREE.SphereGeometry(radius, detail ? 8 : 5, detail ? 6 : 4);
  geometry.scale(scale[0], scale[1], scale[2]);
  geometry.translate(at[0], at[1], at[2]);
  return [geometry, part];
}

// Orang menghadap -z (ke lapangan). detail = versi halus untuk jarak dekat.
function personGeometry(pose: number, detail: boolean) {
  const standing = pose >= 2;
  const lift = standing ? 0.36 : 0;
  // Badan diputar dari profil: pinggang ramping, dada berisi, bahu membulat.
  const profile = [[0, 0.46], [0.12, 0.48], [0.135, 0.58], [0.13, 0.66], [0.17, 0.78], [0.18, 0.86], [0.13, 0.92], [0.05, 0.94]];
  const torso = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), detail ? 14 : 6);
  torso.scale(1.06, 1, 0.7);
  torso.translate(0, lift, 0.04);
  const head = new THREE.SphereGeometry(0.105, detail ? 14 : 7, detail ? 11 : 5);
  head.scale(0.94, 1.12, 1);
  head.translate(0, 1.08 + lift, 0.025);
  const hair = new THREE.SphereGeometry(0.113, detail ? 14 : 7, detail ? 6 : 3, 0, Math.PI * 2, 0, Math.PI * 0.54);
  hair.scale(0.98, 1.12, 1.05);
  hair.rotateX(0.42);
  hair.translate(0, 1.092 + lift, 0.033);
  const pieces: Piece[] = [[torso, 0], [head, 1], [hair, 2], limb([0, 0.9 + lift, 0.035], [0, 0.99 + lift, 0.03], 0.045, 1, detail)];
  if (detail) {
    pieces.push(ball(0.022, [0, 1.07 + lift, -0.08], 1, false));
    for (const side of [-1, 1]) pieces.push(ball(0.012, [side * 0.035, 1.1 + lift, -0.074], 3, false));
  }

  for (const side of [-1, 1]) {
    const hip = side * 0.08;
    const knee = standing ? [hip, 0.44, 0.02] : [hip, 0.48, -0.24];
    const foot = standing ? [hip, 0.06, 0.01] : [hip, 0.06, -0.28];
    pieces.push(limb([hip, 0.48 + lift, standing ? 0.04 : 0.06], knee, 0.066, 3, detail), limb(knee, foot, 0.052, 3, detail));
    const shoulder = [side * 0.19, 0.85 + lift, 0.04];
    const elbow = [[side * 0.24, 0.64, 0], [side * 0.23, 0.69, -0.09], [side * 0.33, 1.38, 0], [side * 0.29, 1.45, -0.02]][pose];
    const hand = [[side * 0.1, 0.56, -0.18], [side * 0.035, 0.82, -0.23], [side * 0.38, 1.66, -0.05], [side * 0.29, 1.72, -0.05]][pose];
    pieces.push(limb(shoulder, elbow, 0.052, 5, detail), limb(elbow, hand, 0.037, 6, detail));
    pieces.push(ball(0.045, hand, 6, detail, [0.85, 1.15, 0.7]));
    if (detail) {
      pieces.push(ball(0.062, shoulder, 5, true));
      pieces.push(ball(0.058, [foot[0], 0.045, foot[2] - 0.04], 3, false, [0.9, 0.7, 1.6]));
    }
  }
  if (pose === 3) pieces.push(limb([-0.34, 1.73, -0.07], [0.34, 1.73, -0.07], 0.05, 4, detail));

  const positions: number[] = [];
  const normals: number[] = [];
  const parts: number[] = [];
  for (const [source, part] of pieces) {
    const flat = source.index ? source.toNonIndexed() : source;
    positions.push(...(flat.getAttribute("position").array as Float32Array));
    normals.push(...(flat.getAttribute("normal").array as Float32Array));
    for (let i = 0; i < flat.getAttribute("position").count; i++) parts.push(part);
    source.dispose();
    flat.dispose();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("part", new THREE.Float32BufferAttribute(parts, 1));
  return geometry;
}

// Kursi dengan tepi membulat (menggantikan kursi bersudut tajam).
function roundSeatGeometry() {
  const points = [[-0.2, 0.33], [-0.16, 0.39], [0.1, 0.38], [0.2, 0.48], [0.28, 0.84], [0.32, 0.83], [0.25, 0.42], [0.15, 0.32], [-0.17, 0.31]];
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.41, bevelThickness: 0.028, bevelSize: 0.022, bevelSegments: 2 });
  geometry.rotateY(-Math.PI / 2);
  geometry.translate(0.205, 0, 0);
  return geometry;
}

// Satu material untuk semua penonton: warna per bagian tubuh dan gerakan dihitung di GPU.
function crowdMaterial(time: { value: number }) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.82 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        attribute float part;
        attribute vec3 aSkin;
        attribute vec3 aHair;
        attribute vec2 aData;
        uniform float uTime;
        varying vec3 vFan;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        float phase = aData.x;
        float pose = aData.y;
        vec3 shirt = instanceColor;
        vec3 pants = mix(vec3(0.012, 0.016, 0.028), vec3(0.06, 0.1, 0.18), fract(phase * 7.3));
        vFan = shirt;
        if (part > 0.5) vFan = aSkin;
        if (part > 1.5) vFan = aHair;
        if (part > 2.5) vFan = pants;
        if (part > 3.5) vFan = mix(shirt, vec3(0.85), step(0.5, fract(position.x * 7.0)));
        if (part > 4.5) vFan = shirt * 0.82;
        if (part > 5.5) vFan = aSkin;
        float beat = uTime * (4.0 + fract(phase * 3.7) * 3.0) + phase * 6.2831;
        float upper = step(0.52, position.y);
        float arms = step(3.5, part);
        transformed.x += sin(uTime * 1.3 + phase * 40.0) * 0.025 * upper;
        if (pose > 1.5) {
          transformed.y += abs(sin(beat)) * 0.09 * step(0.35, fract(phase * 5.1));
          transformed.x += sin(beat * 0.5) * 0.08 * arms * smoothstep(1.2, 1.7, position.y);
        } else if (pose > 0.5) {
          transformed.x *= 1.0 + arms * step(position.z, -0.16) * max(0.0, sin(beat * 1.8)) * 1.6;
        }
        // Gelombang Mexican wave berkeliling stadion.
        float around = atan((modelMatrix * instanceMatrix[3]).z, (modelMatrix * instanceMatrix[3]).x);
        transformed.y += pow(max(0.0, cos(around - uTime * 0.7)), 40.0) * 0.28 * upper;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vFan;")
      .replace("#include <color_fragment>", "diffuseColor.rgb = vFan;");
  };
  return material;
}

function seeded(seed: number) {
  let value = seed;
  return () => (value = (value * 16807) % 2147483647) / 2147483647;
}

interface Fan {
  matrix: THREE.Matrix4;
  pose: number;
}

// Mengganti penonton kapsul bawaan buildStadium dengan penonton detail di kursi yang sama.
export function upgradeCrowd(scene: THREE.Scene): void {
  const rig = scene.userData.rig as StadiumRig | undefined;
  const oldBody = rig?.crowd[0];
  if (!rig || !oldBody || scene.userData.crowdTime) return;

  const random = seeded(23);
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)];
  const groups = new Map<string, { sector: number; pose: number; fans: Fan[] }>();
  const toSeat = new THREE.Matrix4().makeTranslation(0, -0.74, -0.06);

  for (let i = 0; i < rig.crowdSeats; i++) {
    const matrix = new THREE.Matrix4();
    oldBody.getMatrixAt(i, matrix);
    matrix.multiply(toSeat);
    const angle = Math.atan2(matrix.elements[12], -matrix.elements[14]);
    const sector = (Math.round(angle / (Math.PI / 4)) + 8) % 8;
    const roll = random();
    const standingShare = sector === ULTRAS_SECTOR ? 0.75 : sector === AWAY_SECTOR ? 0.5 : 0.14;
    const pose = roll < standingShare ? (random() < 0.35 ? 3 : 2) : random() < 0.3 ? 1 : 0;
    // Variasi tinggi, lebar badan, arah hadap, dan posisi duduk.
    const size = 0.86 + random() * 0.22;
    const wide = size * (0.92 + random() * 0.18);
    const local = new THREE.Matrix4().makeRotationY((random() - 0.5) * 0.5).scale(new THREE.Vector3(wide, size, size));
    local.setPosition((random() - 0.5) * 0.06, 0, (random() - 0.5) * 0.05);
    matrix.multiply(local);
    // Sel kecil agar tingkat detail bisa dipilih per area sesuai jarak kamera.
    const cell = [12, 13, 14].map((n, axis) => Math.floor(matrix.elements[n] / (axis === 1 ? 14 : 22))).join();
    const key = `${cell}|${sector}|${pose}`;
    if (!groups.has(key)) groups.set(key, { sector, pose, fans: [] });
    groups.get(key)!.fans.push({ matrix, pose });
  }

  for (const mesh of rig.crowd) {
    scene.remove(mesh);
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
    mesh.dispose();
  }

  const time = { value: 0 };
  scene.userData.crowdTime = time;
  const material = crowdMaterial(time);
  const shapes = [0, 1, 2, 3].map((pose) => [personGeometry(pose, true), personGeometry(pose, false)]);
  const color = new THREE.Color();
  rig.crowd = [];

  for (const { sector, pose, fans } of groups.values()) {
    const skin = new Float32Array(fans.length * 3);
    const hair = new Float32Array(fans.length * 3);
    const data = new Float32Array(fans.length * 2);
    const centre = new THREE.Vector3();
    for (const fan of fans) centre.add(new THREE.Vector3().setFromMatrixPosition(fan.matrix));
    centre.divideScalar(fans.length);
    fans.forEach((fan, i) => {
      color.set(pick(SKINS)).toArray(skin, i * 3);
      color.set(pick(HAIRS)).toArray(hair, i * 3);
      data.set([random(), fan.pose], i * 2);
    });
    const instanced = {
      aSkin: new THREE.InstancedBufferAttribute(skin, 3),
      aHair: new THREE.InstancedBufferAttribute(hair, 3),
      aData: new THREE.InstancedBufferAttribute(data, 2),
    };
    // Dua versi: halus (dekat) dan ringan (jauh). Renderer memilih otomatis lewat THREE.LOD.
    const [near, far] = shapes[pose].map((shape) => {
      const geometry = new THREE.BufferGeometry();
      for (const [name, attribute] of Object.entries({ ...shape.attributes, ...instanced })) geometry.setAttribute(name, attribute);
      const mesh = new THREE.InstancedMesh(geometry, material, fans.length);
      mesh.receiveShadow = true;
      mesh.userData.total = fans.length;
      return mesh;
    });
    fans.forEach((fan, i) => {
      const m = fan.matrix.elements;
      fan.matrix.setPosition(m[12] - centre.x, m[13] - centre.y, m[14] - centre.z);
      near.setMatrixAt(i, fan.matrix);
      near.setColorAt(i, color.set(pick(sector === AWAY_SECTOR ? AWAY : HOME)));
    });
    far.instanceMatrix = near.instanceMatrix;
    far.instanceColor = near.instanceColor;
    const lod = new THREE.LOD();
    lod.position.copy(centre);
    for (const [mesh, distance] of [[near, 0], [far, DETAIL_DISTANCE]] as const) {
      mesh.computeBoundingSphere();
      mesh.count = 0;
      lod.addLevel(mesh, distance);
      rig.crowd.push(mesh);
    }
    scene.add(lod);
  }

  scene.traverse((object) => {
    if (object instanceof THREE.InstancedMesh && object.geometry.type === "ExtrudeGeometry") {
      object.geometry.dispose();
      object.geometry = roundSeatGeometry();
    }
  });
}