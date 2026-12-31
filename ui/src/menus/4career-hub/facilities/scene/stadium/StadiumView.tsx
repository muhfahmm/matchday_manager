import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import { AVERAGE_ATTENDANCE, buildStadium, disposeStadium, getShell, getStandLayout, MAX_LEVEL, type StadiumRig } from "./stadiumModel";
import { addStadiumDetails, animateStadium, setCrowdDensity, setNightMode } from "./stadiumDetails";
import RoofPicker from "./RoofPicker";
import { DEFAULT_ROOF_STYLE, isRoofStyleId, type RoofStyleId } from "./roofModel";
import { buildWorld, disposeWorld } from "../buildWorld";
import { buildFacade, STADIUM_SCALE, STADIUM_Z } from "./stadiumExterior";
import { ZONES, type ZoneId } from "../Zones";

const VIEWS = { stand: "Tribun", pitch: "Lapangan", top: "Atas" } as const;
type ViewId = keyof typeof VIEWS;
// Kebalikan skala stadion di peta.
const WORLD_SCALE = 1 / STADIUM_SCALE;
const FACILITIES = ZONES.filter((zone) => zone.id !== "stadium");
// Titik awal kamera interior dipetakan dari kamera overview kawasan agar pergantian scene tidak meloncat.
const ENTRY_ORIGIN = new THREE.Vector3(0, 0.08, STADIUM_Z);
const ENTRY_POSITION = new THREE.Vector3(25, 23, 31).sub(ENTRY_ORIGIN).multiplyScalar(WORLD_SCALE);
const ENTRY_TARGET = new THREE.Vector3(0, 1, 0).sub(ENTRY_ORIGIN).multiplyScalar(WORLD_SCALE);
const ENTRY_FOV = 43;
const EXIT_DURATION = 850;
const EXTERIOR_FOG_NEAR = 55 * WORLD_SCALE;
const EXTERIOR_FOG_FAR = 130 * WORLD_SCALE;
// Warna dan cahaya berikut harus sama dengan ClubScene.
const EXTERIOR_SKY = new THREE.Color("#56718c");
const EXTERIOR_HEMI_SKY = new THREE.Color("#cfe2ff");
const EXTERIOR_HEMI_GROUND = new THREE.Color("#3d4a2a");
const EXTERIOR_SUN = new THREE.Color("#ffdca8");

// Menggeser cahaya interior ke cahaya peta; saat amount = 1 nilainya sama persis.
function blendToExterior(scene: THREE.Scene, amount: number) {
  const mix = (from: number, to: number) => THREE.MathUtils.lerp(from, to, amount);
  if (scene.fog instanceof THREE.Fog) {
    scene.fog.color.lerp(EXTERIOR_SKY, amount);
    scene.fog.near = mix(scene.fog.near, EXTERIOR_FOG_NEAR);
    scene.fog.far = mix(scene.fog.far, EXTERIOR_FOG_FAR);
  }
  const rig = scene.userData.rig as StadiumRig | undefined;
  if (!rig) return;
  rig.hemi.color.lerp(EXTERIOR_HEMI_SKY, amount);
  rig.hemi.groundColor.lerp(EXTERIOR_HEMI_GROUND, amount);
  rig.hemi.intensity = mix(rig.hemi.intensity, 1.5);
  rig.sun.color.lerp(EXTERIOR_SUN, amount);
  rig.sun.intensity = mix(rig.sun.intensity, 3.2);
  rig.floods.forEach((lamp) => { lamp.intensity = mix(lamp.intensity, 0); });
  rig.roofLamps.forEach((material) => { material.emissiveIntensity = mix(material.emissiveIntensity, 0); });
}

// Kawasan klub diperbesar mengelilingi stadion; stadion mini dari peta dibuang.
function buildSurroundings() {
  const world = new THREE.Scene();
  buildWorld(world, { includeStadium: false });
  const group = new THREE.Group();
  group.add(...world.children);
  group.scale.setScalar(WORLD_SCALE);
  group.position.set(0, -0.08 * WORLD_SCALE, -STADIUM_Z * WORLD_SCALE);
  return group;
}

const DEFAULT_LOOK = { yaw: 0, pitch: 0, fov: 52 };

// Aturan kamera: di semua tab, tribun terpilih selalu berada di tengah-depan layar.
// Bingkai dihitung dari ukuran level maksimum, jadi tidak berubah mengikuti level tribun;
// tribun yang levelnya rendah memang terlihat lebih pendek di bingkai yang sama.
const FULL_SHELL = getShell(MAX_LEVEL);
const STAND_BACKOFF = 54 + (FULL_SHELL.back - 26);
const STAND_EYE = 11 + (FULL_SHELL.height - 23) * 0.5;
const STAND_AIM = 14 + (FULL_SHELL.height - 23) * 0.5;
// Posisi kamera tampilan atas: jarak mendatar dan ketinggian dari pusat lapangan.
const TOP_RADIUS = 515;
const TOP_HEIGHT = 340;

// Nilai tata letak label harus sama dengan ClubScene agar tidak bergeser saat berpindah scene.
const BASE_STEM = 34;
const MARKER_GAP = 8;
const SAFE_TOP = 84;

// Menaruh semua label tepat di posisi peta (kamera overview), tanpa menunggu animasi.
function placeOverviewMarkers(refs: Partial<Record<ZoneId, HTMLButtonElement>>, width: number, height: number) {
  const camera = new THREE.PerspectiveCamera(ENTRY_FOV, width / height, 0.1, 300);
  camera.position.set(25, 23, 31);
  camera.lookAt(0, 1, 0);
  camera.updateMatrixWorld();
  const items: { element: HTMLButtonElement; x: number; y: number; width: number; height: number }[] = [];
  for (const zone of ZONES) {
    const element = refs[zone.id];
    if (!element) continue;
    const point = new THREE.Vector3(...zone.anchorWorldPos).project(camera);
    const isVisible = point.z < 1 && Math.abs(point.x) < 1 && Math.abs(point.y) < 1;
    element.style.visibility = isVisible ? "visible" : "hidden";
    if (!isVisible) continue;
    const halfWidth = element.offsetWidth / 2 + 8;
    const x = THREE.MathUtils.clamp((point.x * 0.5 + 0.5) * width, halfWidth, width - halfWidth);
    const y = THREE.MathUtils.clamp((-point.y * 0.5 + 0.5) * height, SAFE_TOP + element.offsetHeight + BASE_STEM, height - 8);
    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
    items.push({ element, x, y, width: element.offsetWidth, height: element.offsetHeight });
  }
  const placed: { x: number; width: number; top: number; bottom: number }[] = [];
  for (const item of items.sort((first, second) => second.y - first.y)) {
    let stem = BASE_STEM;
    let blocker: (typeof placed)[number] | undefined;
    do {
      const bottom = item.y - stem;
      blocker = placed.find((other) => Math.abs(other.x - item.x) < (other.width + item.width) / 2
        && bottom > other.top - MARKER_GAP && bottom - item.height < other.bottom + MARKER_GAP);
      if (blocker) stem = item.y - blocker.top + MARKER_GAP + 1;
    } while (blocker);
    stem = Math.min(stem, Math.max(BASE_STEM, item.y - item.height - SAFE_TOP));
    placed.push({ x: item.x, width: item.width, bottom: item.y - stem, top: item.y - stem - item.height });
    item.element.style.marginTop = `${-stem}px`;
    item.element.style.setProperty("--stem", `${stem}px`);
  }
}

const glass = "border border-white/15 bg-navy/70 shadow-lg backdrop-blur-md";
const chip = "rounded-lg px-3 py-2 text-xs font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal";

interface StadiumViewProps {
  standIndex: number;
  levels: number[];
  isExiting: boolean;
  onCapacities: (capacities: number[]) => void;
  onExitComplete: () => void;
  onFail: () => void;
  onSelect: (id: ZoneId) => void;
  // Pilihan atap global. Disarankan dimiliki main.tsx; bila tidak diberikan, dipakai state lokal.
  roofStyle?: RoofStyleId;
  onRoofStyleChange?: (id: RoofStyleId) => void;
}

export default function StadiumView({ standIndex, levels, isExiting, onCapacities, onExitComplete, onFail, onSelect, roofStyle: roofProp, onRoofStyleChange }: StadiumViewProps) {
  const labelRefs = useRef<Partial<Record<ZoneId, HTMLButtonElement>>>({});
  const [ownRoof, setOwnRoof] = useState<RoofStyleId>(DEFAULT_ROOF_STYLE);
  const [roofOpen, setRoofOpen] = useState(false);
  const roofToggleRef = useRef<HTMLButtonElement>(null);
  const roofStyle = isRoofStyleId(roofProp) ? roofProp : ownRoof;
  const selectRoof = useCallback((id: RoofStyleId) => {
    if (!isRoofStyleId(id)) return;
    setOwnRoof(id);
    onRoofStyleChange?.(id);
  }, [onRoofStyleChange]);
  const closeRoof = useCallback(() => {
    setRoofOpen(false);
    roofToggleRef.current?.focus();
  }, []);
  const [view, setView] = useState<ViewId>("stand");
  const [night, setNight] = useState(false);
  const [crowd, setCrowd] = useState(false);
  const [hint, setHint] = useState(true);
  const mountRef = useRef<HTMLDivElement>(null);
  const standRef = useRef(standIndex);
  const viewRef = useRef<ViewId>(view);
  const lookRef = useRef({ ...DEFAULT_LOOK });
  const cameraPositionRef = useRef(ENTRY_POSITION.clone());
  const cameraTargetRef = useRef(ENTRY_TARGET.clone());
  const exitRef = useRef<{ startedAt: number; fromPosition: THREE.Vector3; fromTarget: THREE.Vector3; completed: boolean } | null>(null);
  const onExitCompleteRef = useRef(onExitComplete);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const nightRef = useRef(false);
  const crowdRef = useRef(false);
  const totalRef = useRef(1);
  // Dinaikkan setiap kali isi adegan berubah tanpa kamera bergerak (mode, penonton, dst).
  const revisionRef = useRef(0);

  const applyMood = useCallback((scene: THREE.Scene) => {
    setNightMode(scene, nightRef.current);
    setCrowdDensity(scene, crowdRef.current ? Math.min(1, AVERAGE_ATTENDANCE / Math.max(1, totalRef.current)) : 0);
    revisionRef.current += 1;
  }, []);

  useEffect(() => {
    standRef.current = standIndex;
    viewRef.current = view;
    lookRef.current = { ...DEFAULT_LOOK };
  }, [standIndex, view]);

  useEffect(() => {
    onExitCompleteRef.current = onExitComplete;
  }, [onExitComplete]);

  // Memanggil onExitComplete tepat satu kali.
  const completeExit = useCallback(() => {
    const exit = exitRef.current;
    if (!exit || exit.completed) return;
    exit.completed = true;
    onExitCompleteRef.current();
  }, []);

  useEffect(() => {
    if (!isExiting || exitRef.current) return;
    lookRef.current = { ...DEFAULT_LOOK, fov: ENTRY_FOV };
    if (sceneRef.current) {
      sceneRef.current.background = EXTERIOR_SKY;
      const sun = (sceneRef.current.userData.rig as StadiumRig | undefined)?.sun;
      // Arah matahari disamakan dengan peta; bayangan dihitung ulang lewat shadowKey.
      sun?.position.set(-28, 30, 16).multiplyScalar(2.5);
    }
    exitRef.current = {
      startedAt: performance.now(),
      fromPosition: cameraPositionRef.current.clone(),
      fromTarget: cameraTargetRef.current.clone(),
      completed: false,
    };
  }, [isExiting]);

  useLayoutEffect(() => {
    const mount = mountRef.current;
    if (!isExiting || !mount) return;
    placeOverviewMarkers(labelRefs.current, Math.max(1, mount.clientWidth), Math.max(1, mount.clientHeight));
  }, [isExiting]);

  // Pengaman: tetap kembali ke peta bila loop render terhenti.
  useEffect(() => {
    if (!isExiting) return undefined;
    const timer = window.setTimeout(completeExit, EXIT_DURATION + 400);
    return () => window.clearTimeout(timer);
  }, [isExiting, completeExit]);

  useEffect(() => {
    const { scene, capacities } = buildStadium(levels, { roof: roofStyle });
    addStadiumDetails(scene, levels);
    // Kabut tipis: jarak jauh memudar sehingga stadion jadi titik fokus.
    scene.fog = new THREE.Fog("#b7c8d8", 520, 1800);
    totalRef.current = capacities.reduce((sum, seats) => sum + seats, 0);
    sceneRef.current = scene;
    applyMood(scene);
    onCapacities(capacities);
    return () => disposeStadium(scene);
  }, [levels, roofStyle, onCapacities, applyMood]);

  useEffect(() => {
    nightRef.current = night;
    crowdRef.current = crowd;
    if (sceneRef.current) applyMood(sceneRef.current);
  }, [night, crowd, applyMood]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return undefined;
    const surroundings = new THREE.Group();
    surroundings.add(buildSurroundings(), buildFacade(levels));
    const ground = scene.children.find((object) =>
      object instanceof THREE.Mesh && object.geometry instanceof THREE.PlaneGeometry && object.geometry.parameters.width === 300);
    // Kawasan klub menjadi latar di semua sudut pandang.
    if (ground) ground.visible = false;
    scene.add(surroundings);
    // Lampu jalan pelataran mengikuti mode siang/malam saat ini.
    applyMood(scene);
    return () => {
      if (ground) ground.visible = true;
      disposeWorld(new THREE.Scene().add(surroundings));
      revisionRef.current += 1;
    };
    // roofStyle ikut sebagai dependensi: scene dibangun ulang, kawasan sekitar harus dipasang lagi.
  }, [levels, roofStyle, applyMood]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch (error) {
      console.error("[ERROR] WebGL tidak tersedia:", error instanceof Error ? error.message : error);
      onFail();
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    // Bayangan hanya dihitung ulang saat adegan berubah (adegan statis), hemat GPU.
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    // Sama dengan ClubScene agar warna tidak berubah saat berpindah scene.
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    const canvas = renderer.domElement;
    canvas.style.touchAction = "none";
    mount.appendChild(canvas);

    const camera = new THREE.PerspectiveCamera(ENTRY_FOV, 1, 1, 3000);
    // Mulai dari bingkai yang sama dengan peta, lalu masuk ke stadion.
    const position = ENTRY_POSITION.clone();
    const target = ENTRY_TARGET.clone();
    const nextPosition = new THREE.Vector3();
    const nextTarget = new THREE.Vector3();
    const normal = new THREE.Vector3();
    const smooth = { ...DEFAULT_LOOK, fov: ENTRY_FOV };
    const initial = getStandLayout(standRef.current);
    // Keadaan orbit: sudut dan jarak tribun diperhalus agar kamera memutar lewat busur.
    const rig = { az: initial.angle, dist: initial.distance };
    const isMotionReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lastFrame = "";
    let lastShadow = "";
    let lastTime = performance.now();
    let lastMode: ViewId = viewRef.current;

    const resize = () => {
      const width = Math.max(1, mount.clientWidth);
      const height = Math.max(1, mount.clientHeight);
      camera.aspect = width / height;
      renderer.setSize(width, height);
      lastFrame = "";
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);

    const pointers = new Map<number, PointerEvent>();
    const zoomBy = (amount: number) => {
      const min = viewRef.current === "top" ? 20 : 14;
      lookRef.current.fov = THREE.MathUtils.clamp(lookRef.current.fov + amount, min, 70);
    };
    const pinchDistance = () => {
      const [first, second] = [...pointers.values()];
      return Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY);
    };
    const startDrag = (event: PointerEvent) => {
      pointers.set(event.pointerId, event);
      canvas.setPointerCapture(event.pointerId);
      setHint(false);
    };
    const moveDrag = (event: PointerEvent) => {
      const previous = pointers.get(event.pointerId);
      if (!previous) return;
      const distance = pointers.size === 2 ? pinchDistance() : 0;
      pointers.set(event.pointerId, event);
      if (distance) {
        zoomBy((distance - pinchDistance()) * 0.1);
        return;
      }
      // Batas geser: tampilan atas boleh berputar lebar, tampilan dalam hanya menoleh sedikit.
      const yawLimit = viewRef.current === "top" ? 2.2 : 1.1;
      const look = lookRef.current;
      look.yaw = THREE.MathUtils.clamp(look.yaw + (event.clientX - previous.clientX) * 0.003, -yawLimit, yawLimit);
      look.pitch = THREE.MathUtils.clamp(look.pitch + (event.clientY - previous.clientY) * 0.002, -0.45, 0.45);
    };
    const endDrag = (event: PointerEvent) => { pointers.delete(event.pointerId); };
    const zoomWheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomBy(event.deltaY * 0.03);
    };
    // Ketuk dua kali mengembalikan sudut pandang bawaan.
    const resetLook = () => { lookRef.current = { ...DEFAULT_LOOK }; };
    canvas.addEventListener("pointerdown", startDrag);
    canvas.addEventListener("pointermove", moveDrag);
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("wheel", zoomWheel, { passive: false });
    canvas.addEventListener("dblclick", resetLook);

    renderer.setAnimationLoop((time: number) => {
      const scene = sceneRef.current;
      if (!scene) return;
      const dt = Math.min(0.1, Math.max(0, (time - lastTime) / 1000));
      lastTime = time;
      // Peredam eksponensial yang tidak bergantung pada frame rate.
      const ease = (rate: number) => (isMotionReduced ? 1 : 1 - Math.exp(-rate * dt));

      const layout = getStandLayout(standRef.current);
      const swing = ease(3.4);
      const turn = Math.atan2(Math.sin(layout.angle - rig.az), Math.cos(layout.angle - rig.az));
      rig.az += turn * swing;
      rig.dist += (layout.distance - rig.dist) * swing;
      // Arah dari pusat lapangan ke tribun terpilih; semua tab memakai sumbu yang sama.
      normal.set(Math.sin(rig.az), 0, -Math.cos(rig.az));

      const mode = viewRef.current;
      if (mode !== lastMode) {
        // Putaran geser milik mode lama tidak boleh terbawa ke mode baru.
        smooth.yaw = 0;
        smooth.pitch = 0;
        lastMode = mode;
      }
      if (mode === "stand") {
        nextPosition.copy(normal).multiplyScalar(rig.dist - STAND_BACKOFF).setY(STAND_EYE);
        nextTarget.copy(normal).multiplyScalar(rig.dist).setY(STAND_AIM);
      } else if (mode === "pitch") {
        // Kamera di sisi seberang, memandang lapangan ke arah tribun terpilih.
        nextPosition.copy(normal).multiplyScalar(-(rig.dist + 10)).setY(22);
        nextTarget.set(0, 4, 0);
      } else {
        // Orbit di atas pusat lapangan; awalnya tribun terpilih berada di bagian atas layar.
        const azimuth = Math.atan2(-normal.x, -normal.z) - smooth.yaw * 1.5;
        const elevation = THREE.MathUtils.clamp(Math.atan2(TOP_HEIGHT, TOP_RADIUS) + smooth.pitch, 0.35, 1.45);
        const distance = Math.hypot(TOP_RADIUS, TOP_HEIGHT);
        nextTarget.set(0, 0, 0);
        nextPosition.set(
          Math.sin(azimuth) * Math.cos(elevation) * distance,
          Math.sin(elevation) * distance,
          Math.cos(azimuth) * Math.cos(elevation) * distance,
        );
      }
      const exit = exitRef.current;
      let finishExit = false;
      if (exit) {
        const progress = isMotionReduced ? 1 : THREE.MathUtils.clamp((time - exit.startedAt) / EXIT_DURATION, 0, 1);
        const eased = 1 - (1 - progress) ** 3;
        position.copy(exit.fromPosition).lerp(ENTRY_POSITION, eased);
        target.copy(exit.fromTarget).lerp(ENTRY_TARGET, eased);
        blendToExterior(scene, eased);
        finishExit = progress >= 1 && !exit.completed;
        // Zoom harus tepat sama dengan peta pada frame terakhir.
        if (progress >= 1) smooth.fov = ENTRY_FOV;
      } else {
        const cameraEase = ease(4.5);
        position.lerp(nextPosition, cameraEase);
        target.lerp(nextTarget, cameraEase);
      }

      const wanted = lookRef.current;
      const lookEase = ease(9);
      smooth.yaw += (wanted.yaw - smooth.yaw) * lookEase;
      smooth.pitch += (wanted.pitch - smooth.pitch) * lookEase;
      smooth.fov += (wanted.fov - smooth.fov) * lookEase;

      // Animasi LED ~12 fps; dimatikan jika pengguna memilih mengurangi gerak.
      const ledStep = isMotionReduced ? 0 : Math.floor(time / 80);
      // Hanya render saat ada perubahan agar hemat GPU dan baterai.
      const frame = [...position.toArray(), ...target.toArray()].map((value) => value.toFixed(2)).join()
        + `|${smooth.yaw.toFixed(3)}|${smooth.pitch.toFixed(3)}|${smooth.fov.toFixed(2)}|${scene.uuid}|${scene.children.length}|${revisionRef.current}|${ledStep}`;
      if (frame === lastFrame && !finishExit) return;
      lastFrame = frame;

      // Batas kamera: tidak pernah menembus lantai lapangan.
      camera.position.copy(position);
      camera.position.y = Math.max(position.y, 2.2);
      camera.lookAt(target);
      if (mode !== "top") {
        camera.rotateOnWorldAxis(camera.up, smooth.yaw);
        camera.rotateX(smooth.pitch);
      }
      camera.fov = smooth.fov;
      camera.updateProjectionMatrix();
      cameraPositionRef.current.copy(camera.position);
      cameraTargetRef.current.copy(target);

      animateStadium(scene, time / 1000);
      const shadowKey = `${scene.uuid}|${scene.children.length}`;
      if (shadowKey !== lastShadow) {
        lastShadow = shadowKey;
        renderer.shadowMap.needsUpdate = true;
      }
      renderer.render(scene, camera);
      for (const zone of exit ? [] : FACILITIES) {
        const label = labelRefs.current[zone.id];
        if (!label) continue;
        const point = new THREE.Vector3(...zone.anchorWorldPos).multiplyScalar(WORLD_SCALE);
        point.z -= STADIUM_Z * WORLD_SCALE;
        point.project(camera);
        label.style.visibility = point.z < 1 ? "visible" : "hidden";
        label.style.left = `${(point.x * 0.5 + 0.5) * mount.clientWidth}px`;
        label.style.top = `${Math.max(230, (-point.y * 0.5 + 0.5) * mount.clientHeight)}px`;
      }
      if (finishExit) completeExit();
    });

    return () => {
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", startDrag);
      canvas.removeEventListener("pointermove", moveDrag);
      canvas.removeEventListener("pointerup", endDrag);
      canvas.removeEventListener("pointercancel", endDrag);
      canvas.removeEventListener("wheel", zoomWheel);
      canvas.removeEventListener("dblclick", resetLook);
      renderer.dispose();
      canvas.remove();
    };
  }, [onFail, completeExit]);

  return (
    <>
      <div ref={mountRef} className="scene-mount" aria-label="Tampilan 3D di dalam stadion" />
      {(isExiting || view === "top") && (isExiting ? ZONES : FACILITIES).map((zone) => (
        <button
          type="button"
          key={zone.id}
          className="marker"
          onClick={() => onSelect(zone.id)}
          ref={(node) => {
            if (node) labelRefs.current[zone.id] = node;
            else delete labelRefs.current[zone.id];
          }}
        >
          <span className="marker-text">{zone.label}<em>{zone.metric}</em></span>
          <span className="badge">{zone.badge}</span>
        </button>
      ))}
      {!isExiting && (
        <>
          <div className={`absolute top-20 left-1/2 z-[4] flex -translate-x-1/2 gap-1 rounded-xl p-1 ${glass}`} role="group" aria-label="Sudut pandang" data-view={view}>
            {(Object.keys(VIEWS) as ViewId[]).map((id) => (
              <button
                type="button"
                key={id}
                aria-pressed={view === id}
                onClick={() => setView(id)}
                className={`${chip} ${view === id ? "bg-teal text-navy" : "bg-transparent text-white hover:bg-white/10"}`}
              >
                {VIEWS[id]}
              </button>
            ))}
          </div>
          {hint && (
            <p className="pointer-events-none absolute top-[7.75rem] left-1/2 z-[4] m-0 -translate-x-1/2 whitespace-nowrap text-[10px] text-white/70 [text-shadow:0_1px_2px_rgb(0_0_0/0.7)]">
              Geser untuk menoleh · cubit atau gulir untuk zoom · ketuk dua kali untuk reset
            </p>
          )}
          <div className={`absolute top-[9rem] right-3 z-[4] flex flex-col gap-1 rounded-xl p-1 ${glass}`} role="group" aria-label="Suasana stadion">
            <button
              type="button"
              aria-pressed={night}
              title={night ? "Kembali ke siang hari" : "Nyalakan lampu sorot (mode malam)"}
              onClick={() => setNight((value) => !value)}
              className={`${chip} ${night ? "bg-teal text-navy" : "bg-transparent text-white hover:bg-white/10"}`}
            >
              {night ? "\u263E Malam" : "\u2600 Siang"}
            </button>
            <button
              type="button"
              aria-pressed={crowd}
              title={`Tampilkan simulasi penonton (rata-rata ${AVERAGE_ATTENDANCE.toLocaleString("id-ID")})`}
              onClick={() => setCrowd((value) => !value)}
              className={`${chip} ${crowd ? "bg-teal text-navy" : "bg-transparent text-white hover:bg-white/10"}`}
            >
              {"\u25C9 Penonton"}
            </button>
            <button
              ref={roofToggleRef}
              type="button"
              aria-expanded={roofOpen}
              aria-controls="roof-picker"
              title="Pilih desain atap stadion"
              onClick={() => (roofOpen ? closeRoof() : setRoofOpen(true))}
              className={`${chip} ${roofOpen ? "bg-teal text-navy" : "bg-transparent text-white hover:bg-white/10"}`}
            >
              {"\u2302 Atap"}
            </button>
          </div>
          {roofOpen && <RoofPicker id="roof-picker" value={roofStyle} onSelect={selectRoof} onClose={closeRoof} />}
        </>
      )}
    </>
  );
}