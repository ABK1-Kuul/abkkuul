import * as THREE from "three";
import { ringFragment, ringVertex } from "./shaders";

/** Saturn's main rings, in planet radii. Moons keep outside this. */
const INNER = 1.24;
const OUTER = 2.27;
const SAMPLES = 1024;

/** Repeatable smooth noise from 0 to 1. */
function ripple(x: number) {
  const random = (n: number) => {
    const value = Math.sin(n * 127.1) * 43758.5453;
    return value - Math.floor(value);
  };
  const cell = Math.floor(x);
  const t = x - cell;
  return THREE.MathUtils.lerp(random(cell), random(cell + 1), t * t * (3 - 2 * t));
}

/**
 * Optical depth and brightness at a distance in planet radii. The C ring, B
 * ring, Cassini Division, A ring and Encke gap follow NASA's ring fact sheet.
 */
function sampleRing(at: number) {
  const fine = ripple(at * 190) * 0.5 + ripple(at * 70) * 0.3 + ripple(at * 22) * 0.2;
  const { smoothstep } = THREE.MathUtils;
  const c = { depth: 0.05 + 0.3 * fine * smoothstep(at, 1.24, 1.5), brightness: 0.4 };
  const b = { depth: 0.5 + 2 * fine * smoothstep(at, 1.5, 1.7), brightness: 0.72 + 0.28 * fine };
  const division = { depth: 0.08 * fine, brightness: 0.5 };
  const a = { depth: 0.4 + 0.45 * fine, brightness: 0.7 + 0.1 * fine };
  const ring = at < 1.526 ? c : at < 1.95 ? b : at < 2.03 ? division : a;
  const encke = Math.abs(at - 2.214) < 0.006 ? 0.02 : 1;
  const edges = smoothstep(at, INNER, INNER + 0.01) * (1 - smoothstep(at, OUTER - 0.005, OUTER));
  return { depth: ring.depth * encke * edges, brightness: ring.brightness };
}

/** A planet's ring, and the strip of density that its shadow also uses. */
export class PlanetRing {
  readonly mesh: THREE.Mesh<THREE.RingGeometry, THREE.ShaderMaterial>;
  /** Brightness (r) and optical depth / 3 (a), from inner to outer edge. */
  readonly strip: THREE.DataTexture;
  readonly span: THREE.Vector2;

  constructor(color: string, planetRadius: number, polar: number, sunlight: number) {
    const data = new Uint8Array(SAMPLES * 4);
    for (let i = 0; i < SAMPLES; i++) {
      const { depth, brightness } = sampleRing(INNER + ((i + 0.5) / SAMPLES) * (OUTER - INNER));
      data[i * 4] = brightness * 255;
      data[i * 4 + 3] = Math.min(depth / 3, 1) * 255;
    }
    this.strip = new THREE.DataTexture(data, SAMPLES, 1);
    this.strip.generateMipmaps = true;
    this.strip.minFilter = THREE.LinearMipmapLinearFilter;
    this.strip.magFilter = THREE.LinearFilter;
    this.strip.anisotropy = 8;
    this.strip.needsUpdate = true;
    this.span = new THREE.Vector2(INNER, OUTER).multiplyScalar(planetRadius);

    this.mesh = new THREE.Mesh(
      new THREE.RingGeometry(this.span.x, this.span.y, 192, 1),
      new THREE.ShaderMaterial({
        vertexShader: ringVertex,
        fragmentShader: ringFragment,
        uniforms: {
          uRing: { value: this.strip },
          uRingSpan: { value: this.span },
          uColor: { value: new THREE.Color(color) },
          uPlanetRadius: { value: planetRadius },
          uPolar: { value: polar },
          uSunlight: { value: sunlight },
        },
        side: THREE.DoubleSide,
        transparent: true,
        premultipliedAlpha: true,
        depthWrite: false,
      }),
    );
    this.mesh.rotation.x = Math.PI / 2;
  }

  dispose() {
    this.strip.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
