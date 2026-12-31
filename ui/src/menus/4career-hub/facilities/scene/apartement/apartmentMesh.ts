import * as THREE from "three";
import { APARTMENT_CONFIG as C } from "./apartmentConfig";
import { DESIGNS, type Parcel } from "./apartmentModel";

// Gradasi lunak untuk bayangan kontak di dasar gedung
function createShadowMap() {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(Math.max(Math.abs(x / 63 - 0.5) - 0.3, 0), Math.max(Math.abs(y / 63 - 0.5) - 0.3, 0));
      const v = (1 - THREE.MathUtils.smoothstep(d, 0, 0.2)) * 255;
      data.set([v, v, v, 255], (y * size + x) * 4);
    }
  }
  const map = new THREE.DataTexture(data, size, size);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function buildApartmentMeshes(target: THREE.Object3D, parcels: Parcel[]) {
  if (!parcels.length) return;
  type Item = { matrix: THREE.Matrix4; color: string };
  const solid: Item[] = [], glass: Item[] = [], shadow: Item[] = [];
  const dummy = new THREE.Object3D();

  for (const parcel of parcels) {
    const origin = new THREE.Matrix4().makeRotationY(parcel.rotation).setPosition(parcel.x, parcel.base, parcel.z);
    const add = (list: Item[], color: string, x: number, y: number, z: number, w: number, h: number, d: number) => {
      dummy.position.set(x, y, z);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      list.push({ matrix: origin.clone().multiply(dummy.matrix), color });
    };
    const hw = C.parcelHalfW, hd = C.parcelHalfD;
    // Kavling: taman, pagar rendah dengan bukaan di depan, dan jalan masuk
    for (const side of [-1, 1]) {
      add(solid, "#b9b5aa", side * (hw - 0.06), 0.13, 0, 0.12, 0.16, hd * 2);
      add(solid, "#b9b5aa", side * (hw + 0.5) / 2, 0.13, hd - 0.06, hw - 0.5, 0.16, 0.12);
    }
    add(solid, "#b9b5aa", 0, 0.13, -hd + 0.06, hw * 2, 0.16, 0.12);
    const path = parcel.base < 0.1 ? C.setback : 0;
    add(solid, "#c4c0b4", 0, 0.035, (hd + path + 0.6) / 2, 0.8, 0.05, hd + path - 0.6);

    const design = DESIGNS[parcel.type];
    for (const v of design.volumes) {
      const h = v.floors * design.floorHeight;
      const top = 0.2 + h;
      add(shadow, "#000000", v.x, 0.065, v.z, v.w + 0.8, v.d + 0.8, 1);
      add(solid, "#8f8b81", v.x, 0.13, v.z, v.w + 0.2, 0.16, v.d + 0.2);
      add(solid, design.facade, v.x, 0.2 + h / 2, v.z, v.w, h, v.d);
      add(solid, "#2e3748", v.x, top + 0.07, v.z, v.w + 0.12, 0.14, v.d + 0.12);
      if (v.floors > 1) {
        add(solid, "#9a9c9b", v.x - v.w * 0.18, top + 0.28, v.z, v.w * 0.28, 0.28, v.d * 0.35);
        add(solid, "#777b7e", v.x + v.w * 0.24, top + 0.21, v.z - v.d * 0.15, 0.3, 0.14, 0.3);
      }
      const columns = Math.max(2, Math.floor(v.w / 0.6));
      const rows = Math.max(1, Math.floor(v.d / 0.65));
      for (let f = 0; f < v.floors; f++) {
        const y = 0.2 + (f + 0.55) * design.floorHeight;
        for (let i = 0; i < columns; i++) {
          const x = v.x + ((i + 0.5) / columns - 0.5) * (v.w - 0.1);
          for (const side of [-1, 1]) add(glass, "#4d6274", x, y, v.z + side * v.d / 2, 0.3, 0.29, 0.03);
          // Balkon berselang-seling hanya di fasad depan
          if (f > 0 && (i + f) % 2 === 0) add(solid, "#9ea4a6", x, y - 0.17, v.z + v.d / 2 + 0.09, 0.44, 0.08, 0.2);
        }
        for (let i = 0; i < rows; i++) {
          const z = v.z + ((i + 0.5) / rows - 0.5) * v.d;
          for (const side of [-1, 1]) add(glass, "#4d6274", v.x + side * v.w / 2, y, z, 0.03, 0.29, 0.28);
        }
      }
    }
    add(solid, "#3fae9f", 0, 0.72, design.volumes[0].z + design.volumes[0].d / 2 + 0.18, 0.8, 0.08, 0.4);
  }

  const color = new THREE.Color();
  const instanced = (geometry: THREE.BufferGeometry, material: THREE.Material, items: Item[], casts: boolean) => {
    const mesh = new THREE.InstancedMesh(geometry, material, items.length);
    items.forEach((item, i) => {
      mesh.setMatrixAt(i, item.matrix);
      if (casts) mesh.setColorAt(i, color.set(item.color));
    });
    mesh.castShadow = mesh.receiveShadow = casts;
    target.add(mesh);
  };
  const box = new THREE.BoxGeometry(1, 1, 1);
  instanced(box, new THREE.MeshStandardMaterial({ roughness: 0.92 }), solid, true);
  instanced(box, new THREE.MeshStandardMaterial({ roughness: 0.45 }), glass, true);
  // Bidang bayangan direbahkan; skala y dipakai sebagai kedalaman
  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const flat = shadow.map(({ matrix, color: c }) => {
    const position = new THREE.Vector3(), rotation = new THREE.Quaternion(), scale = new THREE.Vector3();
    matrix.decompose(position, rotation, scale);
    return { color: c, matrix: new THREE.Matrix4().compose(position, rotation, new THREE.Vector3(scale.x, 1, scale.y)) };
  });
  instanced(plane, new THREE.MeshBasicMaterial({
    color: "#000000", alphaMap: createShadowMap(), transparent: true, opacity: 0.32, depthWrite: false,
  }), flat, false);
}