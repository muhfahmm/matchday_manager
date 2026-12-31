import * as THREE from "three";
import { DEFAULT_ROOF_STYLE, getRoofStyle, ROOF_MIN_LEVEL, type RoofStyle, type RoofStyleId } from "./roofModel";

export const STAND_NAMES = ["Utara", "Timur Laut", "Timur", "Tenggara", "Selatan", "Barat Daya", "Barat", "Barat Laut"];
export const MAX_LEVEL = 10;
// Data contoh: rata-rata penonton per laga (dipakai HUD dan simulasi kepadatan penonton).
export const AVERAGE_ATTENDANCE = 31800;
// Pengali kursi 3D menjadi angka kapasitas permainan (semua tribun level 10 sekitar 105.000).
const CAPACITY_FACTOR = 3.22;

// Objek yang dipakai bersama oleh stadiumDetails (siang/malam, kerumunan, animasi LED).
export interface StadiumRig {
  hemi: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
  floods: THREE.SpotLight[];
  skyDay: THREE.Texture;
  skyNight: THREE.Texture;
  // Tekstur yang digeser perlahan (papan LED dan papan iklan pinggir lapangan).
  scrollers: THREE.Texture[];
  roofLamps: THREE.MeshStandardMaterial[];
  crowd: THREE.InstancedMesh[];
  crowdSeats: number;
  ensureCrowd: () => void;
}

// Kedalaman dan tinggi cangkang tribun; level 7 ke atas menambah tingkat ketiga.
export function getShell(level: number) {
  const topRows = level >= 7 ? 6 + 4 * (level - 7) : 0;
  return { topRows, back: topRows ? 27 + topRows * 0.9 : 26, height: topRows ? 29 + topRows * 0.72 : 23 };
}
const UP = new THREE.Vector3(0, 1, 0);
// Sisi lurus dihubungkan busur seperempat lingkaran agar mangkuk melengkung halus.
const RADIUS = 24;
const HALF_X = 62;
const HALF_Z = 44;
const ARC = Math.PI / 2;
const ARC_PARTS = 10;

const normalAt = (angle: number) => new THREE.Vector3(Math.sin(angle), 0, -Math.cos(angle));
const frame = (angle: number, origin: THREE.Vector3) => new THREE.Matrix4().makeRotationY(Math.PI - angle).setPosition(origin);

export function getStandLayout(index: number) {
  const angle = (index * Math.PI) / 4;
  const normal = normalAt(angle);
  const isCorner = index % 2 === 1;
  const arcCenter = new THREE.Vector3(Math.sign(normal.x) * (HALF_X - RADIUS), 0, Math.sign(normal.z) * (HALF_Z - RADIUS));
  const center = isCorner
    ? arcCenter.clone().addScaledVector(normal, RADIUS)
    : new THREE.Vector3(Math.round(normal.x) * HALF_X, 0, Math.round(normal.z) * HALF_Z);
  const length = isCorner ? RADIUS * ARC : index % 4 === 0 ? 2 * (HALF_X - RADIUS) : 2 * (HALF_Z - RADIUS);
  return { angle, normal, center, arcCenter, isCorner, rotation: Math.PI - angle, distance: center.dot(normal), length };
}

// Potongan lurus penyusun satu tribun, berurutan ke arah +x lokal.
export function getSegments(index: number) {
  const { angle, center, arcCenter, isCorner, length } = getStandLayout(index);
  if (!isCorner) return [{ matrix: frame(angle, center), span: (_depth: number) => length }];
  const step = ARC / ARC_PARTS;
  return Array.from({ length: ARC_PARTS }, (_, part) => {
    const turn = angle + ARC / 2 - (part + 0.5) * step;
    return {
      matrix: frame(turn, arcCenter.clone().addScaledVector(normalAt(turn), RADIUS)),
      span: (depth: number) => 2 * (RADIUS + depth) * Math.tan(step / 2),
    };
  });
}

// Panjang tribun pada kedalaman tertentu dan bingkai di posisi t (-0,5 sampai 0,5).
function getPath(index: number) {
  const { angle, center, arcCenter, isCorner, length } = getStandLayout(index);
  return {
    lengthAt: (depth: number) => (isCorner ? (RADIUS + depth) * ARC : length),
    frameAt: (t: number) => {
      if (!isCorner) return frame(angle, center).multiply(new THREE.Matrix4().makeTranslation(t * length, 0, 0));
      const turn = angle - t * ARC;
      return frame(turn, arcCenter.clone().addScaledVector(normalAt(turn), RADIUS));
    },
  };
}

export function canvasTexture(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) draw(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// Pengacak sederhana dengan benih tetap supaya hasil selalu sama.
function seeded(seed: number) {
  let value = seed;
  return () => (value = (value * 16807) % 2147483647) / 2147483647;
}

// Tekstur papan LED: teks berjalan yang bisa diulang tanpa sambungan (rasio 12:1).
export function ledBoardTexture(width = 768, height = 64) {
  const texture = canvasTexture(width, height, (context) => {
    context.fillStyle = "#0b1120";
    context.fillRect(0, 0, width, height);
    const parts: [string, string][] = [
      ["NEXUS CLUB", "#f2f6f8"],
      ["   \u25C6   ", "#2fd3ac"],
      ["MATCHDAY", "#ffd166"],
      ["   \u25C6   ", "#2fd3ac"],
    ];
    context.font = `800 ${Math.round(height * 0.52)}px system-ui, sans-serif`;
    context.textBaseline = "middle";
    const total = parts.reduce((sum, [text]) => sum + context.measureText(text).width, 0);
    let x = (width - total) / 2;
    for (const [text, color] of parts) {
      context.fillStyle = color;
      context.fillText(text, x, height / 2 + 1);
      x += context.measureText(text).width;
    }
    // Garis pindai tipis agar terlihat seperti panel LED.
    context.fillStyle = "rgba(0,0,0,0.22)";
    for (let y = 0; y < height; y += 4) context.fillRect(0, y, width, 1);
  });
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

// Rumput bergaris, bercak halus, bayangan tepi (ambient occlusion palsu) dan markah lengkap.
const pitchTexture = () => canvasTexture(2200, 1480, (context) => {
  context.scale(2, 2);
  for (let i = 0; i < 20; i++) {
    context.fillStyle = i % 2 ? "#2d6a2f" : "#3b7f39";
    context.fillRect(i * 55, 0, 55, 740);
  }
  const random = seeded(7);
  for (let i = 0; i < 7000; i++) {
    context.fillStyle = random() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.045)";
    context.fillRect(random() * 1100, random() * 740, 2 + random() * 6, 1 + random() * 2);
  }
  const edge = (x0: number, y0: number, x1: number, y1: number, rect: [number, number, number, number]) => {
    const gradient = context.createLinearGradient(x0, y0, x1, y1);
    gradient.addColorStop(0, "rgba(0,0,0,0.38)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    context.fillStyle = gradient;
    context.fillRect(...rect);
  };
  edge(0, 0, 70, 0, [0, 0, 70, 740]);
  edge(1100, 0, 1030, 0, [1030, 0, 70, 740]);
  edge(0, 0, 0, 60, [0, 0, 1100, 60]);
  edge(0, 740, 0, 680, [0, 680, 1100, 60]);

  context.strokeStyle = "#eef3ee";
  context.lineWidth = 2.6;
  context.strokeRect(25, 30, 1050, 680);
  context.beginPath();
  context.moveTo(550, 30);
  context.lineTo(550, 710);
  context.stroke();
  context.beginPath();
  context.arc(550, 370, 91.5, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = "#eef3ee";
  const dot = (x: number, y: number) => {
    context.beginPath();
    context.arc(x, y, 3, 0, Math.PI * 2);
    context.fill();
  };
  dot(550, 370);
  for (const side of [0, 1]) {
    const goalX = side ? 1075 : 25;
    const dir = side ? -1 : 1;
    context.strokeRect(side ? 1075 - 165 : 25, 370 - 201.5, 165, 403);
    context.strokeRect(side ? 1075 - 55 : 25, 370 - 91.5, 55, 183);
    dot(goalX + dir * 110, 370);
    context.beginPath();
    context.arc(goalX + dir * 110, 370, 91.5, side ? Math.PI - 0.93 : -0.93, side ? Math.PI + 0.93 : 0.93);
    context.stroke();
  }
  for (const [x, y, from] of [[25, 30, 0], [1075, 30, Math.PI / 2], [1075, 710, Math.PI], [25, 710, (Math.PI * 3) / 2]]) {
    context.beginPath();
    context.arc(x, y, 10, from, from + Math.PI / 2);
    context.stroke();
  }
});

const skyTexture = (top: string, bottom: string) => canvasTexture(4, 256, (context) => {
  const sky = context.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, top);
  sky.addColorStop(1, bottom);
  context.fillStyle = sky;
  context.fillRect(0, 0, 4, 256);
});

// Kursi cangkang: profil samping dudukan dan sandaran miring, diberi ketebalan selebar kursi.
function seatGeometry() {
  const points = [[-0.22, 0.34], [-0.18, 0.4], [0.1, 0.39], [0.19, 0.48], [0.27, 0.86], [0.34, 0.85], [0.26, 0.42], [0.16, 0.31], [-0.19, 0.31]];
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.46, bevelEnabled: false });
  geometry.rotateY(-Math.PI / 2);
  geometry.translate(0.23, 0, 0);
  return geometry;
}
// Material lembaran atap dibuat dari konfigurasi gaya; tekstur ikut di-dispose lewat material.map.
function createRoofMaterial(style: RoofStyle) {
  const map = canvasTexture(64, 64, (context) => {
    context.fillStyle = style.fill;
    context.fillRect(0, 0, 64, 64);
    context.strokeStyle = style.line;
    context.lineWidth = style.lineWidth;
    context.strokeRect(0, 0, 64, 64);
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshBasicMaterial({
    map,
    transparent: style.transparent,
    opacity: style.opacity,
    side: THREE.DoubleSide,
    depthWrite: !style.transparent,
    alphaTest: style.alphaTest,
  });
}
const SEAT_SHADES = ["#24336b", "#283974", "#213061", "#2b3d7a"];
const SHIRTS = ["#2fd3ac", "#2fd3ac", "#e9eef3", "#e9eef3", "#1f2a5a", "#d9b44a", "#c8473d", "#8fa3b8"];
const SKINS = ["#f1c6a0", "#d9a07a", "#b97c55", "#8a5a3b", "#5c3a26"];
const LAMP_COLOR = "#fff3c4";

export function buildStadium(levels: number[], options: { crowd?: boolean; roof?: RoofStyleId } = {}) {
  const roofStyle = getRoofStyle(options.roof ?? DEFAULT_ROOF_STYLE);
  const scene = new THREE.Scene();
  const skyDay = skyTexture("#35567f", "#b7c8d8");
  const skyNight = skyTexture("#050913", "#1b2a4a");
  scene.background = skyDay;

  // Cahaya siang: langit/tanah lembut + matahari rendah dengan bayangan tegas.
  const hemi = new THREE.HemisphereLight("#dce9ff", "#343a30", 1.35);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#ffe4bd", 3);
  sun.position.set(-55, 85, 40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120, near: 10, far: 320 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  scene.add(sun);
  // Lampu sorot empat sudut; menyala hanya saat mode malam.
  const floods = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => {
    const lamp = new THREE.SpotLight("#fff3d6", 0, 0, 0.85, 0.7, 0);
    lamp.position.set(sx * 58, 48, sz * 42);
    scene.add(lamp);
    return lamp;
  });

  const rig: StadiumRig = {
    hemi, sun, floods, skyDay, skyNight, scrollers: [], roofLamps: [], crowd: [], crowdSeats: 0,
    ensureCrowd: () => {},
  };
  scene.userData.rig = rig;

  const buckets = new Map<string, THREE.Matrix4[]>();
  const addBlock = (color: string, matrix: THREE.Matrix4) => {
    const bucket = buckets.get(color);
    if (bucket) bucket.push(matrix);
    else buckets.set(color, [matrix]);
  };

  const seatList: { matrix: THREE.Matrix4; color: string }[] = [];

  const ledTexture = ledBoardTexture();
  rig.scrollers.push(ledTexture);
  const ledMaterial = new THREE.MeshBasicMaterial({ map: ledTexture, side: THREE.DoubleSide });
  // "Tanpa atap" tidak membuat material sama sekali sehingga tidak ada resource yang bocor.
  const roofMaterial = roofStyle.sheet ? createRoofMaterial(roofStyle) : null;

  const capacities = levels.map((level, index) => {
    const segments = getSegments(index);
    const { lengthAt, frameAt } = getPath(index);
    const place = (matrix: THREE.Matrix4, color: string, x: number, y: number, z: number, width: number, height: number, depth: number) =>
      addBlock(color, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(width, height, depth)).premultiply(matrix));
    // Balok panjang mengikuti lengkungan.
    const strip = (color: string, y: number, depth: number, height: number, thickness: number) =>
      segments.forEach(({ matrix, span }) => place(matrix, color, 0, y, depth, span(depth) + 0.02, height, thickness));
    const beam = (matrix: THREE.Matrix4, from: number[], to: number[], thickness: number) => {
      const start = new THREE.Vector3(...from);
      const span = new THREE.Vector3(...to).sub(start);
      const turn = new THREE.Quaternion().setFromUnitVectors(UP, span.clone().normalize());
      const size = new THREE.Vector3(thickness, span.length(), thickness);
      addBlock("#d9d6c3", new THREE.Matrix4().compose(start.addScaledVector(span, 0.5), turn, size).premultiply(matrix));
    };
    // Lembaran menerus (papan LED dan atap) dengan tekstur yang tidak terputus.
    const ribbon = (z0: number, y0: number, z1: number, y1: number, unit: number, tall: number, material: THREE.Material) => {
      const points: THREE.Vector3[] = [];
      const uvs: number[] = [];
      const total = segments.reduce((sum, segment) => sum + segment.span(z0), 0);
      let done = 0;
      for (const { matrix, span } of segments) {
        const near = span(z0);
        const far = span(z1);
        const u0 = (total - done) / unit;
        const u1 = (total - done - near) / unit;
        const quad = [[-near / 2, y0, z0, u0, 0], [near / 2, y0, z0, u1, 0], [far / 2, y1, z1, u1, tall], [-far / 2, y1, z1, u0, tall]];
        for (const corner of [0, 1, 2, 0, 2, 3]) {
          const [x, y, z, u, v] = quad[corner];
          points.push(new THREE.Vector3(x, y, z).applyMatrix4(matrix));
          uvs.push(u, v);
        }
        done += near;
      }
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = material === roofMaterial;
      scene.add(mesh);
    };
    let seats = 0;

    const tier = (rows: number, startDepth: number, startHeight: number, rise: number) => {
      // Lorong tangga memancar; setengah lorong di tiap ujung menyatu dengan tribun sebelah.
      const aisles = Math.max(1, Math.round(lengthAt(startDepth) / 9));
      for (let row = 0; row < rows; row++) {
        const depth = startDepth + row * 0.9;
        const height = startHeight + row * rise;
        const length = lengthAt(depth);
        const count = Math.floor(length / 0.62);
        const gap = length / count;
        strip("#8d93a0", height - rise / 2, depth, rise, 0.9);
        strip("#5f6571", height - rise / 2, depth - 0.46, rise, 0.03);
        // Pita gelap di kaki tanjakan: occlusion palsu agar anak tangga terasa berkedalaman.
        strip("#4b515e", height - rise + 0.011, depth - 0.56, 0.02, 0.18);
        for (let i = 0; i < count; i++) {
          const along = (i + 0.5) / count;
          const matrix = frameAt(along - 0.5);
          const fromAisle = Math.abs(along * aisles - Math.round(along * aisles)) * (length / aisles);
          if (fromAisle < 0.7) {
            place(matrix, "#b4b8be", 0, height - rise / 4, depth - 0.6, gap + 0.02, rise / 2, 0.3);
            place(matrix, "#d9b44a", 0, height + 0.01, depth - 0.42, gap, 0.02, 0.06);
            if (fromAisle < 0.31 && row % 2 === 0) {
              place(matrix, "#c9ced8", 0, height + 0.45, depth, 0.05, 0.9, 0.05);
              place(matrix, "#c9ced8", 0, height + 0.9, depth, 0.05, 0.05, 0.9);
            }
            continue;
          }
          place(matrix, "#3b404b", 0, height + 0.16, depth + 0.05, 0.08, 0.32, 0.08);
          seatList.push({
            matrix: new THREE.Matrix4().makeTranslation(0, height, depth).premultiply(matrix),
            color: row % 7 === 6 ? "#2fa88c" : SEAT_SHADES[(i * 7 + row * 3) % SEAT_SHADES.length],
          });
          seats++;
        }
      }
    };

    strip("#20283c", 0.6, -0.7, 1.2, 0.3);
    tier(5 + 3 * Math.min(level, 3), 0, 1.2, 0.5);

    if (level >= 4) {
      strip("#27496f", 9.8, 15.5, 3.6, 0.4);
      const posts = Math.round(lengthAt(15) / 2.4);
      for (let i = 0; i < posts; i++) place(frameAt((i + 0.5) / posts - 0.5), "#c9ced8", 0, 9.8, 15.2, 0.14, 3.6, 0.2);
      strip("#c9ced8", 11.9, 13.4, 0.7, 4.4);
      ribbon(11.1, 11.2, 11.1, 12.6, 12, 1, ledMaterial);
      tier(6 + 4 * (Math.min(level, 6) - 4), 12, 13, 0.62);
    }

    const { topRows, back, height } = getShell(level);
    const push = back - 26;
    const lift = height - 23;
    if (topRows) {
      strip("#c9ced8", 23.6, 24.6, 0.6, 2.6);
      strip("#27496f", 25.3, 25, 2.8, 0.3);
      tier(topRows, 25.5, 27, 0.72);
    }

    strip("#2b3550", height / 2, back, height, 0.6);
    // Gaya tanpa lembaran (open) juga tidak membangun rangka, balok, tiang, dan lampu atap.
    if (level >= ROOF_MIN_LEVEL && roofMaterial) {
      ribbon(5 + push, 27 + lift, 28 + push, 29 + lift, 1.3, 22, roofMaterial);
      strip("#d9d6c3", 27 + lift, 5 + push, 0.7, 0.7);
      strip("#d9d6c3", 29 + lift, 28 + push, 0.6, 0.6);
      strip("#d9d6c3", 33 + lift, 20 + push, 0.3, 0.3);
      const trusses = Math.ceil(lengthAt(20 + push) / 14);
      for (let i = 0; i <= trusses; i++) {
        const matrix = frameAt(i / trusses - 0.5);
        const rigBeam = (y0: number, z0: number, y1: number, z1: number, thickness: number) =>
          beam(matrix, [0, y0 + lift, z0 + push], [0, y1 + lift, z1 + push], thickness);
        rigBeam(27, 5, 29, 28, 0.45);
        rigBeam(27, 5, 33, 20, 0.35);
        rigBeam(33, 20, 29, 28, 0.35);
        rigBeam(33, 20, 28.3, 20, 0.25);
        beam(matrix, [0, 29 + lift, 28 + push], [0, 0, 28 + push], 0.8);
        if (i < trusses) place(frameAt((i + 0.5) / trusses - 0.5), LAMP_COLOR, 0, 26.6 + lift, 5 + push, 1.6, 0.4, 0.3);
      }
    }
    return Math.round(seats * CAPACITY_FACTOR);
  });

  const chairs = new THREE.InstancedMesh(seatGeometry(), new THREE.MeshStandardMaterial({ roughness: 0.4 }), seatList.length);
  const tint = new THREE.Color();
  seatList.forEach(({ matrix, color }, index) => {
    chairs.setMatrixAt(index, matrix);
    chairs.setColorAt(index, tint.set(color));
  });
  chairs.receiveShadow = true;
  scene.add(chairs);

  const unit = new THREE.BoxGeometry(1, 1, 1);
  buckets.forEach((matrices, color) => {
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
    if (color === LAMP_COLOR) {
      material.emissive.set(LAMP_COLOR);
      material.emissiveIntensity = 0;
      rig.roofLamps.push(material);
    }
    const mesh = new THREE.InstancedMesh(unit, material, matrices.length);
    matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  });

  const ensureCrowd = () => {
    if (rig.crowd.length || !seatList.length) return;
    const random = seeded(11);
    const order = Array.from({ length: seatList.length }, (_, index) => index);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const body = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.16, 0.3, 2, 6), new THREE.MeshStandardMaterial({ roughness: 0.9 }), seatList.length);
    const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.115, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.8 }), seatList.length);
    const bodyLocal = new THREE.Matrix4().makeTranslation(0, 0.74, 0.06);
    const headLocal = new THREE.Matrix4().makeTranslation(0, 1.2, 0.05);
    const product = new THREE.Matrix4();
    order.forEach((seatIndex, slot) => {
      const { matrix } = seatList[seatIndex];
      body.setMatrixAt(slot, product.multiplyMatrices(matrix, bodyLocal));
      head.setMatrixAt(slot, product.multiplyMatrices(matrix, headLocal));
      body.setColorAt(slot, tint.set(SHIRTS[Math.floor(random() * SHIRTS.length)]));
      head.setColorAt(slot, tint.set(SKINS[Math.floor(random() * SKINS.length)]));
    });
    for (const mesh of [body, head]) {
      mesh.count = 0;
      mesh.visible = false;
      mesh.frustumCulled = false;
      scene.add(mesh);
      rig.crowd.push(mesh);
    }
    rig.crowdSeats = seatList.length;
  };
  rig.ensureCrowd = ensureCrowd;
  if (options.crowd) ensureCrowd();

  const plane = (width: number, depth: number, y: number, material: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    mesh.receiveShadow = true;
    scene.add(mesh);
  };
  plane(300, 260, -0.05, new THREE.MeshStandardMaterial({ color: "#59606b" }));
  plane(110, 74, 0, new THREE.MeshStandardMaterial({ map: pitchTexture(), roughness: 0.95 }));
  const net = new THREE.MeshBasicMaterial({ color: "#ffffff", wireframe: true, transparent: true, opacity: 0.5 });
  for (const side of [-1, 1]) {
    const goal = new THREE.Mesh(new THREE.BoxGeometry(2, 2.44, 7.32, 3, 6, 18), net);
    goal.position.set(side * 53.5, 1.22, 0);
    scene.add(goal);
  }
  return { scene, capacities, rig };
}

export function disposeStadium(scene: THREE.Scene) {
  const resources = new Set<{ dispose: () => void }>();
  scene.traverse((object) => {
    if (object instanceof THREE.DirectionalLight) object.shadow.dispose();
    if (!(object instanceof THREE.Mesh)) return;
    const material = object.material as THREE.MeshBasicMaterial;
    resources.add(object.geometry).add(material);
    if (material.map) resources.add(material.map);
    if (object instanceof THREE.InstancedMesh) object.dispose();
  });
  if (scene.background instanceof THREE.Texture) resources.add(scene.background);
  const rig = scene.userData.rig as StadiumRig | undefined;
  if (rig) resources.add(rig.skyDay).add(rig.skyNight);
  resources.forEach((resource) => resource.dispose());
}