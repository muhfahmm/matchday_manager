import * as THREE from "three";

export type TreeKind = "broadleaf" | "pine";

export type TreePlacement = {
  position: THREE.Vector3;
  size: number;
  turn: number;
};

type Random = () => number;
type TreeShape = { wood: THREE.BufferGeometry; foliage: THREE.BufferGeometry };
type TreeStyle = {
  variants: number;
  barkColor: string;
  leafColors: string[];
  buildShape: (random: Random) => TreeShape;
  drawFoliage: (context: CanvasRenderingContext2D, random: Random) => void;
};

const TEXTURE_SIZE = 256;
const ALPHA_CUTOFF = 0.4;
const UP = new THREE.Vector3(0, 1, 0);

function createRandom(seed: number): Random {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

function mergeParts(parts: THREE.BufferGeometry[]) {
  const merged = new THREE.BufferGeometry();
  const attributes: [string, number][] = [["position", 3], ["normal", 3], ["uv", 2]];
  for (const [name, itemSize] of attributes) {
    const values: number[] = [];
    for (const part of parts) {
      const source = part.getAttribute(name).array;
      for (let i = 0; i < source.length; i++) values.push(source[i]);
    }
    merged.setAttribute(name, new THREE.Float32BufferAttribute(values, itemSize));
  }
  parts.forEach((part) => part.dispose());
  return merged;
}

function limb(start: THREE.Vector3, end: THREE.Vector3, startRadius: number, endRadius: number) {
  const direction = end.clone().sub(start);
  const length = direction.length();
  const geometry = new THREE.CylinderGeometry(endRadius, startRadius, length, 6, 1, true);
  geometry.translate(0, length / 2, 0);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, direction.normalize()));
  geometry.translate(start.x, start.y, start.z);
  const flat = geometry.toNonIndexed();
  geometry.dispose();
  return flat;
}

type FoliageBuffers = { positions: number[]; normals: number[]; uvs: number[]; colors: number[] };

function addCard(buffers: FoliageBuffers, corners: THREE.Vector3[], normals: THREE.Vector3[], shades: number[]) {
  const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (const corner of [0, 1, 2, 0, 2, 3]) {
    buffers.positions.push(corners[corner].x, corners[corner].y, corners[corner].z);
    buffers.normals.push(normals[corner].x, normals[corner].y, normals[corner].z);
    buffers.uvs.push(uvs[corner][0], uvs[corner][1]);
    buffers.colors.push(shades[corner], shades[corner], shades[corner]);
  }
}

function toFoliageGeometry({ positions, normals, uvs, colors }: FoliageBuffers) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

function buildBroadleaf(random: Random): TreeShape {
  const fork = new THREE.Vector3((random() - 0.5) * 0.15, 1.35, (random() - 0.5) * 0.15);
  const parts = [limb(new THREE.Vector3(), fork, 0.22, 0.13)];
  const crownCenter = new THREE.Vector3(0, 2.75, 0);
  const clusters = [{ center: new THREE.Vector3(0, 3.35, 0), radius: 0.85 }];
  const branchCount = 5;
  for (let i = 0; i < branchCount; i++) {
    const angle = (i / branchCount) * Math.PI * 2 + random() * 0.7;
    const reach = 0.7 + random() * 0.35;
    const center = new THREE.Vector3(Math.cos(angle) * reach, 2.25 + random() * 0.8, Math.sin(angle) * reach);
    const elbow = fork.clone().lerp(center, 0.5);
    elbow.y += 0.2;
    parts.push(limb(fork, elbow, 0.1, 0.065), limb(elbow, center, 0.065, 0.025));
    clusters.push({ center, radius: 0.65 + random() * 0.2 });
  }
  parts.push(limb(fork, clusters[0].center, 0.12, 0.03));

  const buffers: FoliageBuffers = { positions: [], normals: [], uvs: [], colors: [] };
  for (const { center, radius } of clusters) {
    for (let i = 0; i < 38; i++) {
      const theta = random() * Math.PI * 2;
      const height = random() * 2 - 1;
      const ring = Math.sqrt(1 - height * height);
      const offset = new THREE.Vector3(Math.cos(theta) * ring, height, Math.sin(theta) * ring);
      const position = center.clone().addScaledVector(offset, radius * (0.55 + random() * 0.45));
      const half = 0.2 + random() * 0.12;
      const facing = new THREE.Quaternion().setFromEuler(new THREE.Euler(random() * Math.PI, random() * Math.PI, random() * Math.PI));
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) =>
        new THREE.Vector3(x * half, y * half, 0).applyQuaternion(facing).add(position));
      const normals = corners.map((corner) => corner.clone().sub(crownCenter).normalize().add(offset).normalize());
      const shades = corners.map((corner) =>
        THREE.MathUtils.clamp(0.45 + (corner.y - 1.8) * 0.22 + corner.distanceTo(crownCenter) * 0.18, 0.4, 1));
      addCard(buffers, corners, normals, shades);
    }
  }
  return { wood: mergeParts(parts), foliage: toFoliageGeometry(buffers) };
}

function buildPine(random: Random): TreeShape {
  const wood = mergeParts([limb(new THREE.Vector3(), new THREE.Vector3(0, 1.9, 0), 0.09, 0.012)]);
  const buffers: FoliageBuffers = { positions: [], normals: [], uvs: [], colors: [] };
  const tiers = 11;
  for (let tier = 0; tier < tiers; tier++) {
    const progress = tier / (tiers - 1);
    const height = 0.35 + progress * 1.55;
    const length = 0.7 * (1 - progress) + 0.16;
    const boughs = progress > 0.7 ? 5 : 7;
    for (let i = 0; i < boughs; i++) {
      const angle = ((i + random() * 0.5) / boughs) * Math.PI * 2 + tier * 0.9;
      const outward = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
      const side = new THREE.Vector3(-outward.z, 0, outward.x).multiplyScalar(length * 0.42);
      const root = new THREE.Vector3(0, height + random() * 0.08, 0);
      const tip = outward.clone().multiplyScalar(length * (0.85 + random() * 0.3));
      tip.y = root.y - length * (0.32 + random() * 0.18);
      const corners = [root.clone().sub(side), root.clone().add(side), tip.clone().add(side), tip.clone().sub(side)];
      const normal = outward.clone().add(UP).normalize();
      const inner = 0.45 + progress * 0.3;
      const outer = 0.75 + progress * 0.25;
      addCard(buffers, corners, [normal, normal, normal, normal], [inner, inner, outer, outer]);
    }
  }
  for (const [x, z] of [[0.14, 0], [0, 0.14]]) {
    const side = new THREE.Vector3(x, 0, z);
    const base = new THREE.Vector3(0, 1.7, 0);
    const top = new THREE.Vector3(0, 2.15, 0);
    const normal = new THREE.Vector3(z, 0.6, x).normalize();
    addCard(buffers, [base.clone().sub(side), base.clone().add(side), top.clone().add(side), top.clone().sub(side)],
      [normal, normal, normal, normal], [0.8, 0.8, 1, 1]);
  }
  return { wood, foliage: toFoliageGeometry(buffers) };
}

function drawLeaf(context: CanvasRenderingContext2D, x: number, y: number, angle: number, length: number, shade: number) {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.fillStyle = `rgb(${shade},${shade},${shade})`;
  context.beginPath();
  context.ellipse(0, 0, length, length * 0.48, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawLeafCluster(context: CanvasRenderingContext2D, random: Random) {
  const center = TEXTURE_SIZE / 2;
  for (let i = 0; i < 90; i++) {
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random()) * TEXTURE_SIZE * 0.4;
    drawLeaf(context, center + Math.cos(angle) * distance, center + Math.sin(angle) * distance,
      random() * Math.PI, 15 + random() * 9, Math.round(165 + random() * 90));
  }
}

function drawPineBough(context: CanvasRenderingContext2D, random: Random) {
  const center = TEXTURE_SIZE / 2;
  context.lineCap = "round";
  for (let y = TEXTURE_SIZE - 6; y > 8; y -= 5) {
    const progress = 1 - y / TEXTURE_SIZE;
    const reach = (1 - progress) * center * 0.95 + 10;
    for (const sign of [-1, 1]) {
      const shade = Math.round(150 + random() * 105);
      context.strokeStyle = `rgb(${shade},${shade},${shade})`;
      context.lineWidth = 5;
      context.beginPath();
      context.moveTo(center, y);
      context.lineTo(center + sign * reach * (0.7 + random() * 0.3), y - 14 - random() * 12);
      context.stroke();
    }
  }
  context.strokeStyle = "rgb(140,140,140)";
  context.lineWidth = 9;
  context.beginPath();
  context.moveTo(center, TEXTURE_SIZE);
  context.lineTo(center, 12);
  context.stroke();
}

const TREE_STYLES: Record<TreeKind, TreeStyle> = {
  broadleaf: {
    variants: 3,
    barkColor: "#5b4636",
    leafColors: ["#4f8a45", "#5f9b47", "#6fa650", "#7fae52", "#467f4a"],
    buildShape: buildBroadleaf,
    drawFoliage: drawLeafCluster,
  },
  pine: {
    variants: 3,
    barkColor: "#4a3628",
    leafColors: ["#3f6b45", "#4a7a4a", "#366050", "#567f46"],
    buildShape: buildPine,
    drawFoliage: drawPineBough,
  },
};

function createFoliageMaterial(style: TreeStyle) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEXTURE_SIZE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Konteks canvas 2D tidak tersedia untuk tekstur daun.");
  style.drawFoliage(context, createRandom(11));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({
    map,
    alphaTest: ALPHA_CUTOFF,
    side: THREE.DoubleSide,
    vertexColors: true,
    roughness: 0.85,
  });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0"),
    );
  };
  material.customProgramCacheKey = () => "tree-foliage";
  return material;
}

export function createTrees(kind: TreeKind, placements: TreePlacement[]) {
  const group = new THREE.Group();
  group.name = `trees-${kind}`;
  if (!placements.length) return group;

  const style = TREE_STYLES[kind];
  const bark = new THREE.MeshStandardMaterial({ color: style.barkColor, roughness: 0.95 });
  const leaves = createFoliageMaterial(style);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  for (let variant = 0; variant < style.variants; variant++) {
    const members = placements.filter((_, index) => index % style.variants === variant);
    if (!members.length) continue;
    const { wood, foliage } = style.buildShape(createRandom(101 + variant * 57));
    const trunks = new THREE.InstancedMesh(wood, bark, members.length);
    const crowns = new THREE.InstancedMesh(foliage, leaves, members.length);
    members.forEach(({ position, size, turn }, index) => {
      dummy.position.copy(position);
      dummy.rotation.set(0, turn, 0);
      dummy.scale.set(size, size * (0.9 + ((index * 29) % 9) / 36), size);
      dummy.updateMatrix();
      trunks.setMatrixAt(index, dummy.matrix);
      crowns.setMatrixAt(index, dummy.matrix);
      crowns.setColorAt(index, tint.set(style.leafColors[(index * 3 + variant) % style.leafColors.length]));
    });
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    trunks.castShadow = crowns.castShadow = true;
    trunks.receiveShadow = crowns.receiveShadow = true;
    group.add(trunks, crowns);
  }
  return group;
}
