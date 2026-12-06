import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import Stars from "@/engine/blackhole/upstream/Stars";
import { bloomMaterials, compileMaterials, nextTask, waitForPrograms } from "@/engine/shared";
import type { CameraShot } from "@/experience/CameraDirector";
import type { ExplorableScene, FrameContext, Quality, Surroundings } from "@/experience/types";
import type { PlanetSource } from "@/types/celestial";
import { MoonMarker } from "./MoonMarker";
import { createMoonMaps, type MoonMaps } from "./MoonSystem";
import { createOrbit, SATELLITE_SPAN } from "./orbits";
import { PlanetBody } from "./PlanetBody";
import { Satellites } from "./Satellites";
import { bodyVertex, outputFragment, screenVertex, starFragment } from "./shaders";
import { ConnectionLines } from "./ConnectionLines";

const STAR_RADIUS = 2.2;
const SATELLITE_RADIUS = SATELLITE_SPAN / 2;
/** Smallest clickable radius, as a fraction of the distance to the camera. */
const MIN_PICK_SIZE = 0.022;
/**
 * How near a moon the pointer must come, in pixels. Moons are small and move,
 * so the area is generous, but smaller where it would cover its planet.
 */
const MOON_PICK_RADIUS = 44;
const MOON_PICK_RADIUS_ON_PLANET = 28;
/** Distance from the camera to a chosen moon, in planet radii. */
const MOON_SHOT_DISTANCE = 1.3;
/** Closest that shot may come to the planet's center, in planet radii. */
const MOON_SHOT_CLEARANCE = 1.5;
/** Below this width, only the highlighted planet is named. */
const LABEL_ALL_WIDTH = 576;
/** How close the camera must be to name moons, in planet radii. */
const MOON_LABEL_RANGE = 18;
const FOV = 35;
const UP = new THREE.Vector3(0, 1, 0);
/** Height the explorer first sees the system from, in radians above the orbits. */
const SYSTEM_ELEVATION = 0.68;
/** Smallest size of a planet on screen while exploring the system, in pixels. */
const MIN_PLANET_PIXELS = 5;
const CENTER = new THREE.Vector3();

interface Engine {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  planets: PlanetBody[];
  moonMaps: MoonMaps;
  marker: MoonMarker;
  links: ConnectionLines;
  satellites: Satellites;
  star: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  starfield: Stars;
  composer: EffectComposer;
  renderPass: RenderPass;
  bloomPass: UnrealBloomPass;
  output: THREE.ShaderMaterial;
  outputQuad: FullScreenQuad;
}

/**
 * The portfolio's solar system: one planet per project, one moon per
 * skill, and one satellite per job.
 * Structure, orbit trails, and camera framing are adapted from
 * KyleGough/solar-system; surfaces are generated here, so there are no image
 * files. Output is display-ready: do not color-convert it again.
 */
export class SolarSystemAdapter implements ExplorableScene {
  private engine: Engine | null = null;
  private quality: Quality = "high";
  private focusId: string | null = null;
  private selected = false;
  private highlightId: string | null = null;
  private width = 1;
  private height = 1;
  private pixelRatio = 1;
  private readonly raycaster = new THREE.Raycaster();
  private readonly toStar = new THREE.Vector3();
  private readonly side = new THREE.Vector3();
  private readonly outward = new THREE.Vector3();
  private readonly point = new THREE.Vector3();
  private readonly moonPosition = new THREE.Vector3();
  /** Direction the explorer first sees the system from. */
  private readonly systemView = new THREE.Vector3(0, 0, 1);

  constructor(
    private readonly sources: readonly PlanetSource[],
    /** Jobs, each with the projects it connects to. */
    private readonly jobs: readonly { id: string; projectIds: readonly string[] }[],
  ) {}

  async init(renderer: THREE.WebGLRenderer, signal: AbortSignal) {
    const engine = createEngine(renderer, this.sources, this.jobs, this.quality);
    this.engine = engine;
    this.updateBodies(0, 0);
    compile(engine);
    engine.satellites.load(signal).catch((error: unknown) => {
      if (!signal.aborted) console.warn("Satellite models unavailable:", error);
    });
    await waitForPrograms(renderer, signal);
    // One map per task, so the opening scene keeps moving meanwhile.
    for (const map of surfaceMaps(engine)) {
      if (signal.aborted) return;
      map.paint(renderer);
      await nextTask();
    }
  }

