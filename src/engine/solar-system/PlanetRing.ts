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

