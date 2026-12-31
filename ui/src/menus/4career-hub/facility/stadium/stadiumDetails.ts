import * as THREE from "three";
import { ledBoardTexture, type StadiumRig } from "./stadiumModel";
import { FULL_HOUSE, upgradeCrowd } from "./stadiumCrowd";

const PITCH_X = 52.5;
const PITCH_Z = 34;
const BOARD_HEIGHT = 0.9;

const getRig = (scene: THREE.Scene) => scene.userData.rig as StadiumRig | undefined;

// Penonton detail, tiang gawang, bendera sudut, dan papan iklan LED mengelilingi lapangan.
export function addStadiumDetails(scene: THREE.Scene, _levels: number[]): void {
  const rig = getRig(scene);
  upgradeCrowd(scene);
  const white = new THREE.MeshStandardMaterial({ color: "#f4f6f2", roughness: 0.5 });
  const teal = new THREE.MeshStandardMaterial({ color: "#2fd3ac", roughness: 0.6, side: THREE.DoubleSide });
  const poleGeometry = new THREE.BoxGeometry(0.15, 1.6, 0.15);
  const flagGeometry = new THREE.BoxGeometry(0.8, 0.5, 0.03);

  for (const x of [-PITCH_X, PITCH_X]) {
    for (const z of [-PITCH_Z, PITCH_Z]) {
      const pole = new THREE.Mesh(poleGeometry, white);
      pole.position.set(x, 0.8, z);
      // Bendera menghadap ke dalam lapangan.
      const flag = new THREE.Mesh(flagGeometry, teal);
      flag.position.set(x - Math.sign(x) * 0.4, 1.35, z);
      pole.castShadow = flag.castShadow = true;
      scene.add(pole, flag);
    }
  }

  // Kerangka gawang: dua tiang dan mistar di depan jaring.
  const postGeometry = new THREE.BoxGeometry(0.12, 2.44, 0.12);
  const barGeometry = new THREE.BoxGeometry(0.12, 0.12, 7.44);
  for (const side of [-1, 1]) {
    const x = side * PITCH_X;
    for (const z of [-3.66, 3.66]) {
      const post = new THREE.Mesh(postGeometry, white);
      post.position.set(x, 1.22, z);
      post.castShadow = true;
      scene.add(post);
    }
    const bar = new THREE.Mesh(barGeometry, white);
    bar.position.set(x, 2.44, 0);
    bar.castShadow = true;
    scene.add(bar);
  }

  // Papan iklan LED; teksnya ikut berjalan lewat animateStadium.
  const boards: { length: number; x: number; z: number; turn: number }[] = [
    { length: 112, x: 0, z: -(PITCH_Z + 2.4), turn: 0 },
    { length: 112, x: 0, z: PITCH_Z + 2.4, turn: Math.PI },
    { length: 73, x: -55.8, z: 0, turn: Math.PI / 2 },
    { length: 73, x: 55.8, z: 0, turn: -Math.PI / 2 },
  ];
  for (const { length, x, z, turn } of boards) {
    const texture = ledBoardTexture();
    texture.repeat.set(length / (BOARD_HEIGHT * 12), 1);
    rig?.scrollers.push(texture);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(length, BOARD_HEIGHT), new THREE.MeshBasicMaterial({ map: texture }));
    board.position.set(x, BOARD_HEIGHT / 2 + 0.02, z);
    board.rotation.y = turn;
    scene.add(board);
  }
}

// Mode siang/malam: langit, cahaya, lampu sorot, lampu atap, kabut, dan lampu jalan pelataran.
export function setNightMode(scene: THREE.Scene, night: boolean): void {
  const rig = getRig(scene);
  if (!rig) return;
  scene.background = night ? rig.skyNight : rig.skyDay;
  rig.hemi.intensity = night ? 0.55 : 1.35;
  rig.hemi.color.set(night ? "#7f93d6" : "#dce9ff");
  rig.hemi.groundColor.set(night ? "#0c0f18" : "#343a30");
  rig.sun.color.set(night ? "#9fb4ff" : "#ffe4bd");
  rig.sun.intensity = night ? 0.5 : 3;
  rig.floods.forEach((lamp) => { lamp.intensity = night ? 2.6 : 0; });
  rig.roofLamps.forEach((material) => { material.emissiveIntensity = night ? 3 : 0; });
  if (scene.fog) scene.fog.color.set(night ? "#0b1226" : "#b7c8d8");
  scene.traverse((object) => {
    const lamp = object.userData.lampMaterial as THREE.MeshStandardMaterial | undefined;
    if (lamp) lamp.emissiveIntensity = night ? 2.5 : 0.15;
  });
}

// ratio 0 = kosong. Nilai di atas 0 = stadion penuh (FULL_HOUSE), tanpa mengikuti rata-rata penonton.
export function setCrowdDensity(scene: THREE.Scene, ratio: number): void {
  const rig = getRig(scene);
  if (!rig) return;
  if (ratio > 0) {
    rig.ensureCrowd();
    upgradeCrowd(scene);
  }
  const fill = ratio > 0 ? FULL_HOUSE : 0;
  rig.crowd.forEach((mesh) => {
    mesh.count = Math.floor(((mesh.userData.total as number | undefined) ?? rig.crowdSeats) * fill);
    mesh.visible = mesh.count > 0;
  });
}

// Menggeser teks papan LED dan menggerakkan penonton.
export function animateStadium(scene: THREE.Scene, seconds: number): void {
  const rig = getRig(scene);
  if (!rig) return;
  const offset = (seconds * 0.08) % 1;
  rig.scrollers.forEach((texture) => { texture.offset.x = offset; });
  const time = scene.userData.crowdTime as { value: number } | undefined;
  if (time) time.value = seconds;
}