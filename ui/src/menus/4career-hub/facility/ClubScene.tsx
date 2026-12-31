import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import gsap from "gsap";
import * as THREE from "three";
import { buildWorld, disposeWorld } from "./buildWorld";
import { createCameraRig, type CameraRig } from "./cameraRig";
import type { RoofStyleId } from "./stadium/roofModel";
import { ZONES, type ZoneId } from "./Zones";

const BASE_STEM = 34;
const MARKER_GAP = 8;
const SAFE_TOP = 84;
const MAX_AZIMUTH = Math.PI * 0.6;
const UP_AXIS = new THREE.Vector3(0, 1, 0);
const ORBIT_RESET_SECONDS = 0.8;

interface Orbit {
  azimuth: number;
  zoom: number;
}

function resetOrbit(orbit: Orbit) {
  const isMotionReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  gsap.to(orbit, { azimuth: 0, zoom: 1, duration: isMotionReduced ? 0 : ORBIT_RESET_SECONDS, overwrite: true });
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
  const orbitRef = useRef<Orbit>({ azimuth: 0, zoom: 1 });
  const activeIdRef = useRef<ZoneId | null>(activeId);
  const mountRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<CameraRig | null>(null);
  const onArriveRef = useRef(onArrive);

  useEffect(() => {
    onArriveRef.current = onArrive;
  }, [onArrive]);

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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#56718c");
    scene.fog = new THREE.Fog("#56718c", 55, 130);
    scene.add(new THREE.HemisphereLight("#cfe2ff", "#3d4a2a", 1.5));
    const sunlight = new THREE.DirectionalLight("#ffdca8", 3.2);
    sunlight.position.set(-28, 30, 16);
    sunlight.castShadow = true;
    sunlight.shadow.mapSize.set(2048, 2048);
    sunlight.shadow.bias = -0.0005;
    Object.assign(sunlight.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45 });
    scene.add(sunlight);

    const animateWorld = buildWorld(scene, { stadiumLevels: levels, roofStyle });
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

    const canvas = renderer.domElement;
    canvas.style.touchAction = "none";
    let dragX: number | null = null;
    const startDrag = (event: PointerEvent) => {
      gsap.killTweensOf(orbitRef.current);
      dragX = event.clientX;
      canvas.setPointerCapture(event.pointerId);
    };
    const moveDrag = (event: PointerEvent) => {
      if (dragX === null) return;
      const orbit = orbitRef.current;
      orbit.azimuth = THREE.MathUtils.clamp(orbit.azimuth - (event.clientX - dragX) * 0.005, -MAX_AZIMUTH, MAX_AZIMUTH);
      dragX = event.clientX;
    };
    const endDrag = () => { dragX = null; };
    const zoomWheel = (event: WheelEvent) => {
      event.preventDefault();
      gsap.killTweensOf(orbitRef.current);
      orbitRef.current.zoom = THREE.MathUtils.clamp(orbitRef.current.zoom + event.deltaY * 0.001, 0.65, 1.4);
    };
    canvas.addEventListener("pointerdown", startDrag);
    canvas.addEventListener("pointermove", moveDrag);
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("wheel", zoomWheel, { passive: false });

    const basePosition = new THREE.Vector3();
    const projected = new THREE.Vector3();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setAnimationLoop((time) => {
      if (!reducedMotion) animateWorld(time / 1000);
      basePosition.copy(camera.position);
      const { azimuth, zoom } = orbitRef.current;
      camera.position.sub(rig.target).applyAxisAngle(UP_AXIS, azimuth).multiplyScalar(zoom).add(rig.target);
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
        element.style.visibility = isVisible || isActive ? "visible" : "hidden";
        if (!isVisible && !isActive) continue;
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
      gsap.killTweensOf(orbitRef.current);
      rig.dispose();
      rigRef.current = null;
      disposeWorld(scene);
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
        <span>Geser untuk memutar, gulir untuk zoom</span>
        <button type="button" onClick={resetView}>Reset tampilan</button>
      </div>
    </>
  );
}
