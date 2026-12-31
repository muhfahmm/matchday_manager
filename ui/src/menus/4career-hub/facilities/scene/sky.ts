import * as THREE from "three";

const vertexShader = `
  varying vec3 vDirection;
  void main() {
    vDirection = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform vec3 sunDirection;
  uniform float time;
  varying vec3 vDirection;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  void main() {
    vec3 direction = normalize(vDirection);
    float height = max(direction.y, 0.0);
    vec3 horizon = vec3(0.485, 0.597, 0.716);
    vec3 zenith = vec3(0.07, 0.19, 0.43);
    vec3 color = mix(horizon, zenith, pow(height, 0.55));

    color = mix(color, vec3(0.16, 0.27, 0.45), smoothstep(0.1, 0.85, -direction.y));

    // Awan bergerak pelan
    vec2 uv = direction.xz / (height + 0.18) * 1.6 + vec2(time * 0.008, 0.0);
    float density = 0.0, amplitude = 0.5;
    for (int i = 0; i < 5; i++) {
      density += noise(uv) * amplitude;
      uv = uv * 2.1 + 3.7;
      amplitude *= 0.5;
    }
    float cloud = smoothstep(0.48, 0.75, density) * smoothstep(0.02, 0.2, height);
    color = mix(color, vec3(0.92, 0.9, 0.87), cloud * 0.85);

    float sun = max(dot(direction, sunDirection), 0.0);
    color += vec3(1.0, 0.72, 0.4) * (pow(sun, 900.0) * 4.0 + pow(sun, 12.0) * 0.18);

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

export function addSky(renderer: THREE.WebGLRenderer, scene: THREE.Scene, sunPosition: THREE.Vector3) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      sunDirection: { value: sunPosition.clone().normalize() },
      time: { value: 0 },
    },
    vertexShader,
    fragmentShader,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const geometry = new THREE.SphereGeometry(220, 32, 16);
  const sky = new THREE.Mesh(geometry, material);

  // Langit juga menjadi pantulan pada air dan kaca
  const environmentScene = new THREE.Scene();
  environmentScene.add(sky);
  const generator = new THREE.PMREMGenerator(renderer);
  const environment = generator.fromScene(environmentScene, 0.02, 0.1, 300);
  generator.dispose();
  scene.environment = environment.texture;
  scene.add(sky);

  return {
    update: (seconds: number) => { material.uniforms.time.value = seconds; },
    dispose: () => {
      environment.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}