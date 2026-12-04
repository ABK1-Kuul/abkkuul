import * as THREE from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import type { MoonMaterial } from "@/types/celestial";
import { moonDistance, moonPeriod } from "./orbits";
import { bodyVertex, planetFragment } from "./shaders";
import { SurfaceMap, type Pattern } from "./SurfaceMap";

/** The most moons that can cast shadows on a planet. */
export const MAX_MOONS = 4;

interface Look {
  pattern: Pattern;
  relief: number;
  /** Haze at the edge, for the one kind of moon that has air. */
  air?: string;
}

const LOOKS: Record<MoonMaterial, Look> = {
  rock: {
    pattern: { style: "cratered", palette: ["#3d3b3a", "#77736f", "#b4afa8", "#ece8e0"], seed: 61 },
    relief: 2,
  },
  ice: {
    pattern: {
      style: "cracked",
      palette: ["#c9d6e0", "#b4c3cf", "#8a8583", "#5f4c44"],
      seed: 72,
      fine: true,
    },
    relief: 0.8,
  },
  grooved: {
    pattern: { style: "cracked", palette: ["#37312d", "#5b5048", "#a59a8c", "#e6ddcf"], seed: 94 },
    relief: 2,
  },
  twoFaced: {
    pattern: {
      style: "cratered",
      palette: ["#8d867c", "#bdb6aa", "#dcd6cb", "#f5f1e9"],
      seed: 83,
      twoFaced: true,
    },
    relief: 2,
  },
  haze: {
    pattern: {
      style: "banded",
      palette: ["#7a4312", "#955a1c", "#a96c28", "#bd8340"],
      seed: 55,
      contrast: 0.18,
    },
    relief: 0.2,
    air: "#d98a3a",
  },
};

export type MoonMaps = Readonly<Record<MoonMaterial, SurfaceMap>>;

/** One map per kind of moon, shared by the whole system. */
export const createMoonMaps = () =>
  Object.fromEntries(
    Object.entries(LOOKS).map(([material, { pattern }]) => [material, new SurfaceMap(pattern, 512)]),
  ) as Record<MoonMaterial, SurfaceMap>;

const TRAIL_SEGMENTS = 48;
/** How far a trail reaches back along the orbit, in radians. */
const TRAIL_LENGTH = 2;
const TRAIL_OPACITY = 0.3;

/** A fading arc behind a moon at angle 0, on a circle of radius 1. */
function createTrail() {
  const positions: number[] = [];
  const colors: number[] = [];
  const color = new THREE.Color("#a9afbd");
  for (let i = 0; i <= TRAIL_SEGMENTS; i++) {
    const t = i / TRAIL_SEGMENTS;
    // Starts just behind the moon.
    const angle = -0.08 - t * TRAIL_LENGTH;
    positions.push(Math.sin(angle), 0, Math.cos(angle));
    const fade = (1 - t) ** 2;
    colors.push(color.r * fade, color.g * fade, color.b * fade);
  }
  return new LineGeometry().setPositions(positions).setColors(colors);
}

interface Moon {
  pivot: THREE.Group;
  mesh: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  speed: number;
}

/**
 * One moon per skill. Each hangs from a turning pivot, so it always shows its
 * planet the same face, as most large moons do.
 */
export class MoonSystem {
  readonly root = new THREE.Group();
  /** World position and radius of each moon, for shadows. Radius 0 is unused. */
  readonly spheres = Array.from({ length: MAX_MOONS }, () => new THREE.Vector4(0, 0, 0, 0));
  private readonly moons: Moon[] = [];
  private readonly trails: Line2[] = [];
  private readonly geometry = new THREE.SphereGeometry(1, 48, 32);
  private readonly trailGeometry = createTrail();
  private readonly trailMaterial = new LineMaterial({
    linewidth: 1.2,
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  private trailVisibility = 0;
  /** World position and radius of the planet, which can eclipse its moons. */
  private readonly planetSphere = new THREE.Vector4();
  private readonly position = new THREE.Vector3();

  constructor(
    /** From the innermost out. Sizes are in planet radii. */
    moons: readonly { material: MoonMaterial; size: number }[],
    private readonly planetRadius: number,
    ringed: boolean,
    /** Color of the light the planet reflects onto its moons. */
    shine: THREE.Color,
    sunlight: number,
    maps: MoonMaps,
  ) {
    moons.forEach(({ material, size }, i) => {
      const map = maps[material];
      const { relief, air } = LOOKS[material];
      const mesh = new THREE.Mesh(
        this.geometry,
        new THREE.ShaderMaterial({
          defines: { OCCLUDERS: 1, PLANETSHINE: 1 },
          vertexShader: bodyVertex,
