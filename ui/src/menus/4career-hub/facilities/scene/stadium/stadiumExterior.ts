import * as THREE from "three";
import { DEFAULT_ROOF_STYLE, type RoofStyleId } from "./roofModel";
import { buildStadium, canvasTexture, getSegments, getShell, MAX_LEVEL, STAND_NAMES } from "./stadiumModel";

// Skala agar model stadion bagian dalam pas di lahan stadion pada peta.
export const STADIUM_SCALE = 0.063;
// Digeser ke selatan agar tidak menabrak jalan utara.
export const STADIUM_Z = 1.8;

const GREENS = ["#2f6b3a", "#3b7d3f", "#4a8a45", "#5a9a4e", "#2a5d41"];

// Paving pelataran: bintik halus dan garis sambungan tiap 3 m (satu tekstur = 12 m).
function pavingTexture() {
  const texture = canvasTexture(256, 256, (context) => {
    context.fillStyle = "#a3a6a8";
    context.fillRect(0, 0, 256, 256);
    let seed = 3;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 1800; i++) {
      context.fillStyle = random() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)";
      context.fillRect(random() * 256, random() * 256, 1 + random() * 3, 1 + random() * 3);
    }
    context.strokeStyle = "rgba(0,0,0,0.12)";
    context.lineWidth = 2;
    for (let line = 0; line <= 256; line += 64) {
      context.beginPath();
      context.moveTo(line, 0);
      context.lineTo(line, 256);
      context.moveTo(0, line);
      context.lineTo(256, line);
      context.stroke();
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1 / 12, 1 / 12);
  return texture;
}

// Fasad luar dan pelataran melengkung, mengikuti level tiap tribun.
export function buildFacade(levels: number[]) {
  const facade = new THREE.Group();
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const white = new THREE.MeshStandardMaterial({ color: "#e4e6e3", roughness: 0.7 });
  const teal = new THREE.MeshStandardMaterial({ color: "#2fd3ac", roughness: 0.6 });
  const dark = new THREE.MeshStandardMaterial({ color: "#1c2238", roughness: 0.8 });
  const outline: THREE.Vector2[] = [];
  const trees: THREE.Vector3[] = [];
  const lamps: THREE.Vector3[] = [];
  levels.forEach((level, index) => {
    const { back, height } = getShell(level);
    const segments = getSegments(index);
    segments.forEach(({ matrix, span }, part) => {
      const side = new THREE.Group();
      side.applyMatrix4(matrix);
      const panel = (material: THREE.Material, x: number, y: number, z: number, width: number, tall: number, depth: number) => {
        const mesh = new THREE.Mesh(unit, material);
        mesh.position.set(x, y, z);
        mesh.scale.set(width, tall, depth);
        mesh.castShadow = mesh.receiveShadow = true;
        side.add(mesh);
      };
      const width = span(back + 0.7) + 0.1;
      panel(white, 0, height / 2, back + 0.7, width, height, 0.8);
      panel(teal, 0, height * 0.55, back + 1.3, width + 0.2, 2.4, 0.5);
      panel(dark, 0, height, back + 0.9, width + 0.2, 1.2, 1.4);
      const bays = Math.max(1, Math.round(width / 11));
      for (let i = 0; i < bays; i++) panel(white, -width / 2 + (width / bays) * (i + 0.5), height / 2, back + 1.6, 0.9, height, 1.2);
      if (segments.length === 1 && part === 0) {
        panel(dark, 0, 3.5, back + 1.4, 16, 7, 0.6);
        panel(teal, 0, 8, back + 3, 22, 1, 4);
      }
      facade.add(side);

      // Pohon dan lampu jalan bergantian di tepi pelataran.
      const slots = segments.length === 1 ? Math.max(2, Math.floor(width / 9)) : 1;
      for (let k = 0; k < slots; k++) {
        const x = segments.length === 1 ? -width / 2 + ((k + 0.5) * width) / slots : 0;
        const isTree = (part + k) % 2 === 0;
        const spot = new THREE.Vector3(x, 0, back + (isTree ? 9.5 : 7.2)).applyMatrix4(matrix);
        (isTree ? trees : lamps).push(spot);
      }
    });
    // Titik pelataran harus urut mengelilingi stadion (ke arah -x lokal).
    for (const { matrix, span } of [...segments].reverse()) {
      for (const sign of [1, -1]) {
        const point = new THREE.Vector3((sign * span(back + 6)) / 2, 0, back + 6).applyMatrix4(matrix);
        outline.push(new THREE.Vector2(point.x, -point.z));
      }
    }
  });
  const plaza = new THREE.Mesh(
    new THREE.ShapeGeometry(new THREE.Shape(outline)),
    new THREE.MeshStandardMaterial({ map: pavingTexture(), roughness: 0.92 }),
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = -0.3;
  plaza.receiveShadow = true;
  facade.add(plaza);

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  if (trees.length) {
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.22, 1.6, 6), new THREE.MeshStandardMaterial({ color: "#5b4636", roughness: 0.9 }), trees.length);
    const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.4, 0), new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }), trees.length);
    trees.forEach((point, i) => {
      const size = 0.8 + (((i * 37) % 10) / 10) * 0.8;
      dummy.rotation.set(0, i, 0);
      dummy.position.set(point.x, -0.3 + 0.8 * size, point.z);
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      dummy.position.y = -0.3 + 2.5 * size;
      dummy.scale.set(size, size * 1.15, size);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
      crowns.setColorAt(i, tint.set(GREENS[i % GREENS.length]));
    });
    trunks.castShadow = crowns.castShadow = true;
    facade.add(trunks, crowns);
  }
  if (lamps.length) {
    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.1, 6, 6), new THREE.MeshStandardMaterial({ color: "#c9ced8", roughness: 0.6 }), lamps.length);
    const headMaterial = new THREE.MeshStandardMaterial({ color: "#fff3c4", emissive: "#fff3c4", emissiveIntensity: 0.15 });
    const heads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.15, 0.35), headMaterial, lamps.length);
    lamps.forEach((point, i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(point.x, -0.3 + 3, point.z);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);
      dummy.position.y = -0.3 + 6.05;
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);
    });
    poles.castShadow = true;
    // setNightMode menyalakan lampu ini lewat userData.
    heads.userData.lampMaterial = headMaterial;
    facade.add(poles, heads);
  }
  return facade;
}

// `roof` harus berasal dari state yang sama dengan tampilan dalam agar eksterior tidak berbeda.
export function addStadium(
  scene: THREE.Scene,
  levels: number[] = STAND_NAMES.map(() => MAX_LEVEL),
  roof: RoofStyleId = DEFAULT_ROOF_STYLE,
) {
  const { scene: model, rig } = buildStadium(levels, { roof });
  const stadium = new THREE.Group();
  stadium.name = "stadium-exterior";
  // Lampu dan alas besar milik tampilan dalam tidak ikut dipindahkan.
  const parts = model.children.filter((object): object is THREE.Mesh =>
    object instanceof THREE.Mesh && !(object.geometry instanceof THREE.PlaneGeometry && object.geometry.parameters.width === 300));
  stadium.add(...parts);
  // Langit siang dan malam hanya dipakai tampilan dalam.
  rig.skyDay.dispose();
  rig.skyNight.dispose();

  stadium.add(buildFacade(levels));
  stadium.scale.setScalar(STADIUM_SCALE);
  stadium.position.set(0, 0.08, STADIUM_Z);
  scene.add(stadium);
}