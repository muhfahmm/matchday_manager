import * as THREE from "three";

export type SurfacePreset = "clean" | "natural" | "high";
export const SURFACE_PRESETS = {
  clean: { detail: 0.3, grass: 0, ripple: 0.5 },
  natural: { detail: 1, grass: 0.65, ripple: 1 },
  high: { detail: 1.3, grass: 1, ripple: 1.15 },
};

// Area peta kontak: x -52..52, z -22..50
const AREA = { x: -52, z: -22, w: 104, d: 72 };
const MAP_W = 520, MAP_D = 360; // 5 texel per unit

// Noise periodik: tiap kanal punya frekuensi bulat sehingga tile tersambung mulus
function createNoiseTexture() {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const value = (x: number, y: number, period: number, seed: number) => {
    const hash = (a: number, b: number) => {
      const s = Math.sin((a % period) * 127.1 + (b % period) * 311.7 + seed * 74.7) * 43758.5453;
      return s - Math.floor(s);
    };
    const px = (x / size) * period, py = (y / size) * period;
    const ix = Math.floor(px), iy = Math.floor(py);
    const fx = THREE.MathUtils.smoothstep(px - ix, 0, 1), fy = THREE.MathUtils.smoothstep(py - iy, 0, 1);
    return THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(hash(ix, iy), hash(ix + 1, iy), fx),
      THREE.MathUtils.lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), fx), fy);
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      [4, 8, 48].forEach((period, c) => {
        const n = value(x, y, period, c) * 0.65 + value(x, y, period * 2, c + 9) * 0.35;
        data[(y * size + x) * 4 + c] = n * 255;
      });
      data[(y * size + x) * 4 + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function createSurfaces() {
  const contactData = new Uint8Array(MAP_W * MAP_D);
  const contact = new THREE.DataTexture(contactData, MAP_W, MAP_D, THREE.RedFormat);
  contact.magFilter = contact.minFilter = THREE.LinearFilter;
  const noise = createNoiseTexture();
  const uniforms = {
    surfaceNoise: { value: noise },
    contactMap: { value: contact },
    surfaceDetail: { value: 1 },
  };

  // Bayangan kontak lunak; memakai nilai maksimum agar tumpang tindih tidak menghitam
  const addContact = (x: number, z: number, halfW: number, halfD: number, strength = 1) => {
    const soft = 0.7;
    const toX = (v: number) => THREE.MathUtils.clamp(Math.round(((v - AREA.x) / AREA.w) * MAP_W), 0, MAP_W - 1);
    const toZ = (v: number) => THREE.MathUtils.clamp(Math.round(((v - AREA.z) / AREA.d) * MAP_D), 0, MAP_D - 1);
    for (let j = toZ(z - halfD - soft); j <= toZ(z + halfD + soft); j++) {
      for (let i = toX(x - halfW - soft); i <= toX(x + halfW + soft); i++) {
        const dx = Math.max(Math.abs(AREA.x + (i / MAP_W) * AREA.w - x) - halfW, 0);
        const dz = Math.max(Math.abs(AREA.z + (j / MAP_D) * AREA.d - z) - halfD, 0);
        const v = (1 - THREE.MathUtils.smoothstep(Math.hypot(dx, dz), 0, soft)) * strength * 255;
        contactData[j * MAP_W + i] = Math.max(contactData[j * MAP_W + i], v);
      }
    }
    contact.needsUpdate = true;
  };

  const apply = (material: THREE.MeshStandardMaterial, kind: "ground" | "paving") => {
    material.envMapIntensity = 0.35;
    material.customProgramCacheKey = () => `surface-${kind}`;
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      const ground = kind === "ground";
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>
          varying vec3 vSurface;
          ${ground ? "attribute vec2 surf; varying vec2 vSurf;" : ""}`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vSurface = (modelMatrix * vec4(transformed, 1.0)).xyz;
          ${ground ? "vSurf = surf;" : ""}`);
      // Tiga skala dengan rotasi berbeda agar pengulangan tidak sejajar
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>
          uniform sampler2D surfaceNoise; uniform sampler2D contactMap; uniform float surfaceDetail;
          varying vec3 vSurface;
          ${ground ? "varying vec2 vSurf;" : ""}`)
        .replace("#include <color_fragment>", `#include <color_fragment>
          vec2 p = vSurface.xz;
          float macro = texture2D(surfaceNoise, p / 61.0).r;
          float patchy = texture2D(surfaceNoise, mat2(0.8, 0.6, -0.6, 0.8) * p / 17.0).g;
          float grain = texture2D(surfaceNoise, mat2(0.28, -0.96, 0.96, 0.28) * p / 5.3).b;
          ${ground ? `
          float grass = smoothstep(0.0, 0.06, diffuseColor.g - diffuseColor.r);
          vec3 sage = vec3(0.19, 0.23, 0.12), olive = vec3(0.17, 0.17, 0.055);
          diffuseColor.rgb = mix(diffuseColor.rgb, sage, smoothstep(0.5, 0.75, macro) * 0.4 * grass * surfaceDetail);
          diffuseColor.rgb = mix(diffuseColor.rgb, olive, smoothstep(0.52, 0.72, patchy) * 0.45 * grass * surfaceDetail);
          float dust = max(vSurf.y * smoothstep(0.3, 0.65, patchy), smoothstep(0.68, 0.82, patchy * 0.6 + macro * 0.4) * 0.5);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.23, 0.17, 0.095), dust * 0.65 * min(surfaceDetail, 1.0));
          diffuseColor.rgb *= 1.0 - vSurf.x * 0.22;
          vec2 uvContact = (p - vec2(${AREA.x}.0, ${AREA.z}.0)) / vec2(${AREA.w}.0, ${AREA.d}.0);
          diffuseColor.rgb *= 1.0 - texture2D(contactMap, uvContact).r * 0.38;` : ""}
          diffuseColor.rgb *= 1.0 + ((grain - 0.5) * ${ground ? "0.32" : "0.22"} + (macro - 0.5) * 0.16) * surfaceDetail;`)
        .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
          ${ground ? "roughnessFactor = mix(mix(0.98, 0.9, vSurf.y), 0.68, vSurf.x);" : "roughnessFactor = 0.88 + (grain - 0.5) * 0.12;"}`);
    };
  };

  return { uniforms, apply, addContact, textures: [noise, contact] };
}