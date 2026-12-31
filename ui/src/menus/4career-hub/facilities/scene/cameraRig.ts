import gsap from "gsap";
import * as THREE from "three";
import type { Zone } from "./Zones";

export type CameraView = Pick<Zone, "cameraPos" | "cameraTarget" | "fov">;

export interface CameraRig {
  target: THREE.Vector3;
  update: () => void;
  flyTo: (view: CameraView, onComplete?: () => void) => void;
  overview: (onComplete?: () => void) => void;
  dispose: () => void;
}

const OVERVIEW_VIEW: CameraView = { cameraPos: [25, 23, 31], cameraTarget: [0, 1, 0], fov: 43 };
const FLIGHT_SECONDS = 1.5;

export function createCameraRig(camera: THREE.PerspectiveCamera): CameraRig {
  const target = new THREE.Vector3(...OVERVIEW_VIEW.cameraTarget);
  let activeTimeline: gsap.core.Timeline | null = null;

  function flyTo(view: CameraView, onComplete?: () => void) {
    const isMotionReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = isMotionReduced ? 0 : FLIGHT_SECONDS;
    const [x, y, z] = view.cameraPos;
    const [targetX, targetY, targetZ] = view.cameraTarget;

    activeTimeline?.kill();
    activeTimeline = gsap.timeline({ onComplete, defaults: { duration, ease: "power2.inOut" } });
    activeTimeline
      .to(camera.position, { x, y, z }, 0)
      .to(target, { x: targetX, y: targetY, z: targetZ }, 0)
      .to(camera, { fov: view.fov, onUpdate: () => camera.updateProjectionMatrix() }, 0);
  }

  return {
    target,
    update: () => camera.lookAt(target),
    flyTo,
    overview: (onComplete) => flyTo(OVERVIEW_VIEW, onComplete),
    dispose: () => {
      activeTimeline?.kill();
      activeTimeline = null;
    },
  };
}
