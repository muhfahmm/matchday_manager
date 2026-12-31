import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import gsap from "gsap";
import * as THREE from "three";
import { setApartmentDensity, type ApartmentDensity } from "./apartement/apartment";
import { buildWorld, disposeWorld, setSurfacePreset } from "./buildWorld";
import { createCameraRig, type CameraRig } from "./cameraRig";
import { addSky } from "./sky";
import type { RoofStyleId } from "./stadium/roofModel";
import type { SurfacePreset } from "./surfaces";
import { ZONES, type ZoneId } from "./Zones";
import "./hud.css";

const BASE_STEM = 34;
const MARKER_GAP = 8;
const SAFE_TOP = 84;
const MAX_AZIMUTH = Math.PI * 0.6;
const MIN_ZOOM = 0.55;
const MAX_ZOOM = 1.45;
const MIN_POLAR = 0.4;
const MAX_POLAR = 1.32;
const ORBIT_RESET_SECONDS = 0.8;
const PRESETS: { id: SurfacePreset; label: string }[] = [
  { id: "clean", label: "Clean" },
  { id: "natural", label: "Natural" },
  { id: "high", label: "High Detail" },
];

interface Orbit {
  azimuth: number;
  polar: number;
  zoom: number;
}

function resetOrbit(orbit: Orbit) {
  const isMotionReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  gsap.to(orbit, { azimuth: 0, polar: 0, zoom: 1, duration: isMotionReduced ? 0 : ORBIT_RESET_SECONDS, overwrite: true });
}

interface MarkerLayoutItem {
  element: HTMLButtonElement;
  x: number;
  y: number;
  isActive: boolean;
  width: number;
  height: number;
}

interface ClubSceneProps {
  activeId: ZoneId | null;
  levels: number[];
  roofStyle: RoofStyleId;
  markerRefs: RefObject<Partial<Record<ZoneId, HTMLButtonElement>>>;
  onArrive: (id: ZoneId | null) => void;
  onFail: () => void;
  onReset?: () => void;
}

function layoutMarkers(items: MarkerLayoutItem[]) {
  const placed: { x: number; width: number; top: number; bottom: number }[] = [];
  for (const item of items.sort((first, second) => Number(second.isActive) - Number(first.isActive) || second.y - first.y)) {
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

export default function ClubScene({ activeId, levels, roofStyle, markerRefs, onArrive, onFail, onReset }: ClubSceneProps) {
  const orbitRef = useRef<Orbit>({ azimuth: 0, polar: 0, zoom: 1 });
  const activeIdRef = useRef<ZoneId | null>(activeId);
  const mountRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<CameraRig | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const onArriveRef = useRef(onArrive);
  const [preset, setPreset] = useState<SurfacePreset>("natural");
  const presetRef = useRef<SurfacePreset>(preset);
  const [density, setDensity] = useState<ApartmentDensity>("full");
  const densityRef = useRef<ApartmentDensity>(density);

  const [showMarkers, setShowMarkers] = useState(true);
  const showMarkersRef = useRef(showMarkers);

  useEffect(() => {
    showMarkersRef.current = showMarkers;
  }, [showMarkers]);

  useEffect(() => {
    onArriveRef.current = onArrive;
  }, [onArrive]);

  // Ganti preset tanpa membangun ulang scene
  useEffect(() => {
    presetRef.current = preset;
    if (sceneRef.current) setSurfacePreset(sceneRef.current, preset);
  }, [preset]);

  useEffect(() => {
    densityRef.current = density;
    if (sceneRef.current) setApartmentDensity(sceneRef.current, density);
  }, [density]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch (error) {
      console.error("[ERROR] WebGL tidak tersedia:", error instanceof Error ? error.message : error);
      onFail();
      return undefined;
    }
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.fog = new THREE.Fog("#b9cbdc", 65, 160);
    scene.add(new THREE.HemisphereLight("#cfe2ff", "#4a5530", 0.8));
    const sunlight = new THREE.DirectionalLight("#ffe0b0", 3);
    sunlight.position.set(-28, 30, 16);
    sunlight.castShadow = true;
    const shadowSize = !isTouch && renderer.capabilities.maxTextureSize >= 4096 ? 4096 : 2048;
    sunlight.shadow.mapSize.set(shadowSize, shadowSize);
    sunlight.shadow.bias = -0.0004;
    sunlight.shadow.normalBias = 0.025;
    Object.assign(sunlight.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45 });
    scene.add(sunlight);

    const sky = addSky(renderer, scene, sunlight.position);
    const animateWorld = buildWorld(scene, { stadiumLevels: levels, roofStyle, surfacePreset: presetRef.current, apartmentDensity: densityRef.current });
    const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 300);
    camera.position.set(25, 23, 31);
    const rig = createCameraRig(camera);
    rigRef.current = rig;

    const resize = () => {
      const width = Math.max(1, mount.clientWidth);
      const height = Math.max(1, mount.clientHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);

    // ---------- Kontrol: geser, cubit, gulir, keyboard ----------
    const canvas = renderer.domElement;
    canvas.style.touchAction = "none";
    canvas.style.cursor = "grab";
    canvas.tabIndex = 0;
    const pointers = new Map<number, { x: number; y: number }>();

    const adjust = (azimuth: number, polar: number, zoom: number) => {
      const orbit = orbitRef.current;
      gsap.killTweensOf(orbit);
      orbit.azimuth = THREE.MathUtils.clamp(orbit.azimuth + azimuth, -MAX_AZIMUTH, MAX_AZIMUTH);
      orbit.polar = THREE.MathUtils.clamp(orbit.polar + polar, -0.6, 0.45);
      orbit.zoom = THREE.MathUtils.clamp(orbit.zoom * zoom, MIN_ZOOM, MAX_ZOOM);
    };
    const spread = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const startDrag = (event: PointerEvent) => {
      gsap.killTweensOf(orbitRef.current);
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = "grabbing";
    };
    const moveDrag = (event: PointerEvent) => {
      const last = pointers.get(event.pointerId);
      if (!last) return;
      const before = pointers.size === 2 ? spread() : 0;
      const dx = event.clientX - last.x;
      const dy = event.clientY - last.y;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 1) adjust(-dx * 0.005, -dy * 0.003, 1);
      else if (pointers.size === 2) adjust(0, 0, before / Math.max(1, spread()));
    };
    const endDrag = (event: PointerEvent) => {
      pointers.delete(event.pointerId);
      if (!pointers.size) canvas.style.cursor = "grab";
    };
    const zoomWheel = (event: WheelEvent) => {
      event.preventDefault();
      adjust(0, 0, Math.exp(event.deltaY * 0.001));
    };
    const pressKey = (event: KeyboardEvent) => {
      const moves: Record<string, [number, number, number]> = {
        ArrowLeft: [0.12, 0, 1], ArrowRight: [-0.12, 0, 1],
        ArrowUp: [0, -0.08, 1], ArrowDown: [0, 0.08, 1],
        "+": [0, 0, 0.9], "=": [0, 0, 0.9], "-": [0, 0, 1.1],
      };
      const move = moves[event.key];
      if (!move) return;
      event.preventDefault();
      adjust(...move);
    };
    canvas.addEventListener("pointerdown", startDrag);
    canvas.addEventListener("pointermove", moveDrag);
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("wheel", zoomWheel, { passive: false });
    canvas.addEventListener("keydown", pressKey);

    const basePosition = new THREE.Vector3();
    const projected = new THREE.Vector3();
    const offset = new THREE.Vector3();
    const spherical = new THREE.Spherical();
    const view: Orbit = { ...orbitRef.current };
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let previousTime = 0;
    renderer.setAnimationLoop((time) => {
      const delta = Math.min((time - previousTime) / 1000, 0.1);
      previousTime = time;
      if (!reducedMotion) {
        animateWorld(time / 1000);
        sky.update(time / 1000);
      }
      // Gerakan kamera diperhalus
      const ease = reducedMotion ? 1 : 1 - Math.exp(-delta * 12);
      for (const key of ["azimuth", "polar", "zoom"] as const) {
        view[key] += (orbitRef.current[key] - view[key]) * ease;
      }
      basePosition.copy(camera.position);
      spherical.setFromVector3(offset.copy(camera.position).sub(rig.target));
      spherical.theta += view.azimuth;
      spherical.phi = THREE.MathUtils.clamp(
        spherical.phi + view.polar,
        Math.min(MIN_POLAR, spherical.phi),
        Math.max(MAX_POLAR, spherical.phi),
      );
      spherical.radius *= view.zoom;
      camera.position.setFromSpherical(spherical).add(rig.target);
      rig.update();
      camera.updateMatrixWorld();
      renderer.render(scene, camera);

      const items: MarkerLayoutItem[] = [];
      for (const zone of ZONES) {
        const element = markerRefs.current[zone.id];
        if (!element) continue;
        projected.fromArray(zone.anchorWorldPos).project(camera);
        const isVisible = projected.z < 1 && Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1;
        const isActive = zone.id === activeIdRef.current;
        // Marker zona aktif tetap tampil walau marker lain disembunyikan
        const isShown = isActive || (isVisible && showMarkersRef.current);
        element.style.visibility = isShown ? "visible" : "hidden";
        if (!isShown) continue;
        const rawX = (projected.x * 0.5 + 0.5) * mount.clientWidth;
        const rawY = (-projected.y * 0.5 + 0.5) * mount.clientHeight;
        const halfWidth = element.offsetWidth / 2 + 8;
        const x = THREE.MathUtils.clamp(rawX, halfWidth, mount.clientWidth - halfWidth);
        const y = THREE.MathUtils.clamp(rawY, SAFE_TOP + element.offsetHeight + BASE_STEM, mount.clientHeight - 8);
        element.classList.toggle("is-clamped", x !== rawX || y !== rawY);
        element.style.left = `${x}px`;
        element.style.top = `${y}px`;
        items.push({ element, x, y, isActive, width: element.offsetWidth, height: element.offsetHeight });
      }
      layoutMarkers(items);
      camera.position.copy(basePosition);
    });

    return () => {
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", startDrag);
      canvas.removeEventListener("pointermove", moveDrag);
      canvas.removeEventListener("pointerup", endDrag);
      canvas.removeEventListener("pointercancel", endDrag);
      canvas.removeEventListener("wheel", zoomWheel);
      canvas.removeEventListener("keydown", pressKey);
      gsap.killTweensOf(orbitRef.current);
      rig.dispose();
      rigRef.current = null;
      disposeWorld(scene);
      sceneRef.current = null;
      sky.dispose();
      sunlight.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [levels, markerRefs, onFail, roofStyle]);

  useEffect(() => {
    activeIdRef.current = activeId;
    resetOrbit(orbitRef.current);
    const rig = rigRef.current;
    if (!rig) return;
    const zone = ZONES.find((item) => item.id === activeId);
    if (!zone) rig.overview(() => onArriveRef.current(null));
    else rig.flyTo(zone, () => onArriveRef.current(activeId));
  }, [activeId]);

  const resetView = () => {
    resetOrbit(orbitRef.current);
    onReset?.();
  };

  return (
    <>
      <div ref={mountRef} className="scene-mount" aria-label="Peta 3D kawasan klub" />
      <div className="explore-bar">
        <span>Geser untuk memutar, gulir atau cubit untuk zoom</span>
        <div role="group" aria-label="Tampilan permukaan" className="hud-segment">
          {PRESETS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={preset === id}
              onClick={() => setPreset(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <label>
          Apartemen{" "}
          <select value={density} onChange={(event) => setDensity(event.target.value as ApartmentDensity)}>
            <option value="hidden">Sembunyikan</option>
            <option value="light">Ringan</option>
            <option value="full">Padat</option>
          </select>
        </label>
        <button type="button" aria-pressed={showMarkers} onClick={() => setShowMarkers((value) => !value)}>
          Marker
        </button>
        <button type="button" onClick={resetView}>Reset tampilan</button>
      </div>
    </>
  );
}