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

  update({ elapsed, delta }: FrameContext) {
    this.updateBodies(elapsed, delta);
  }

  render(target: THREE.WebGLRenderTarget | null, camera: THREE.PerspectiveCamera) {
    if (!this.engine) return;
    const { renderer, composer, renderPass, output, outputQuad, marker, starfield } = this.engine;
    marker.face(camera);
    // Stars are too far away to shift as the camera moves.
    starfield.points.position.copy(camera.position);
    this.magnify(camera);
    renderPass.camera = camera;
    composer.render();
    output.uniforms.tDiffuse.value = composer.readBuffer.texture;
    renderer.setRenderTarget(target);
    outputQuad.render(renderer);
    renderer.setRenderTarget(null);
  }

  /** From far away, draws planets larger than life so none is lost. */
  private magnify(camera: THREE.PerspectiveCamera) {
    const pixels = this.height / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    for (const planet of this.engine!.planets) {
      const size = (planet.radius / planet.worldPosition.distanceTo(camera.position)) * pixels;
      const wanted = this.focusId === "system" ? MIN_PLANET_PIXELS / size : 1;
      planet.magnification = THREE.MathUtils.clamp(wanted, 1, 2.5);
    }
  }

  setFocus(focusId: string | null, selected: boolean) {
    this.focusId = focusId;
    this.selected = selected;
  }

  getSurroundings(focusId: string | null): Surroundings {
    const { planet } = this.find(focusId);
    // Tall screens see less width, so begin farther away.
    const tall = THREE.MathUtils.clamp(this.height / this.width, 1, 1.8);
    if (planet) {
      // Never closer than just outside the moons.
      const min = planet.reach * 1.25;
      const start = Math.max(planet.frameRadius * 7.2, min * 1.5) * tall;
      return { surface: planet.radius, min, max: start * 2.4, start };
    }
    if (this.engine?.satellites.positionOf(focusId)) {
      return { surface: SATELLITE_RADIUS, min: 1.1, max: 9 * tall, start: 3.5 * tall };
    }
    // Far enough to fit the widest orbit between the sides of the screen.
    const widest = Math.max(...this.sources.map(({ appearance: { orbit } }) =>
      orbit.distance * (1 + orbit.eccentricity),
    ));
    const slope = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const aspect = Math.min(this.width / this.height, 1.9);
    // Even from straight above, where the orbits are as tall as they are wide.
    const max = widest / (slope * Math.min(aspect * 0.9, 0.85));
    // Begin closer, with everything where it is now just inside the screen,
    // from whichever side spreads it out best.
    const { side, outward: back, toStar: up } = this;
    const bodies = (this.engine?.planets ?? []).map(({ worldPosition }) => worldPosition);
    for (const { id } of this.jobs) bodies.push(this.engine!.satellites.positionOf(id)!);
    let start = Infinity;
    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 24) {
      back.setFromSphericalCoords(1, Math.PI / 2 - SYSTEM_ELEVATION, angle);
      side.crossVectors(UP, back).normalize();
      up.crossVectors(back, side);
      let distance = 0;
      for (const body of bodies) {
        const across = Math.abs(body.dot(side)) / (slope * aspect * 0.84);
        const height = Math.abs(body.dot(up)) / (slope * 0.66);
        distance = Math.max(distance, body.dot(back) + Math.max(across, height));
      }
      if (distance < start) {
        start = distance;
        this.systemView.copy(back);
      }
    }
    return { surface: 0, min: STAR_RADIUS * 2.2, max, start: Math.min(start, max) };
  }

  keepClear(position: THREE.Vector3) {
    const push = (center: THREE.Vector3, distance: number) => {
      if (position.distanceToSquared(center) >= distance * distance) return;
      position.sub(center);
      if (position.lengthSq() === 0) position.copy(UP);
      position.setLength(distance).add(center);
    };
    push(CENTER, STAR_RADIUS * 1.5);
    for (const { worldPosition, frameRadius } of this.engine?.planets ?? []) {
      push(worldPosition, frameRadius * 1.8);
    }
  }

  getShot(focusId: string | null, shot: CameraShot) {
    shot.fov = FOV;
    shot.roll = 0;
    shot.drift = 0;
    shot.stepBack = 1;
    shot.lean = 1;

    const { planet, moon } = this.find(focusId);
    const satellite = this.engine?.satellites.positionOf(focusId);
    if (planet) {
      // Stand between planet and star, turned aside so some night shows.
      const { worldPosition, frameRadius } = planet;
      const distance = frameRadius * 7.2;
      this.toStar.copy(worldPosition).negate().normalize();
      this.side.crossVectors(UP, this.toStar).normalize();
      shot.target.copy(worldPosition);
      shot.position
        .copy(worldPosition)
        .addScaledVector(this.toStar, distance * 0.62)
        .addScaledVector(this.side, distance * 0.76)
        .addScaledVector(UP, distance * 0.2);
      if (moon !== null) this.frameMoon(planet, moon, shot);
      shot.offsetX = 0.2;
      shot.offsetY = 0.24;
    } else if (satellite) {
      // From its sunlit side, where the panels face.
      this.toStar.copy(satellite).negate().normalize();
      this.side.crossVectors(UP, this.toStar).normalize();
      shot.target.copy(satellite);
      shot.position
        .copy(satellite)
        .addScaledVector(this.toStar, 2)
        .addScaledVector(this.side, 1.9)
        .addScaledVector(UP, 1.1);
      // A planet passing close by belongs behind the satellite, not before it.
      for (const { worldPosition } of this.engine!.planets) {
        const distance = worldPosition.distanceTo(satellite);
        const near = 1 - THREE.MathUtils.smoothstep(distance, 4, 10);
        this.outward.subVectors(satellite, worldPosition).normalize();
        shot.position.addScaledVector(this.outward, near * 4);
      }
      shot.position.sub(satellite).setLength(3).add(satellite);
      shot.lean = 0.5;
      shot.offsetX = 0.2;
      shot.offsetY = 0.24;
    } else if (focusId === "missions") {
      // Low enough to see the satellites' orbits rise over the planets'.
      shot.target.set(0, 0, 0);
      shot.position.set(-6, 20, 50);
      shot.offsetX = 0.2;
      shot.offsetY = 0.22;
    } else if (focusId === "star") {
      shot.target.set(0, 0, 0);
      // High above the orbits, so no planet can pass through the camera.
      shot.position.set(1.5, 7, 13.5);
      shot.offsetX = 0.24;
      shot.offsetY = 0.22;
    } else if (focusId === "system") {
      shot.target.set(0, 0, 0);
      shot.position.copy(this.systemView).multiplyScalar(50);
    } else {
      shot.target.set(0, 0, 0);
      shot.position.set(-7, 20, 37);
      shot.offsetX = 0.14;
      shot.offsetY = 0.2;
    }
  }

  /**
   * Moves a planet's shot to one of its moons. The camera keeps mostly to the
   * day side, and leans outward so the planet is often in the background.
   */
  private frameMoon(planet: PlanetBody, moon: number, shot: CameraShot) {
    const { worldPosition, radius } = planet;
    planet.locateMoon(moon, shot.target);
    this.side.subVectors(shot.position, worldPosition).normalize();
    this.outward.subVectors(shot.target, worldPosition).normalize();
    this.side.addScaledVector(this.outward, 0.65).addScaledVector(UP, 0.35).normalize();
    // Steps back on tall screens here, because the clearance depends on it.
    const tall = THREE.MathUtils.clamp(this.height / this.width, 1, 1.8);
    const distance = radius * MOON_SHOT_DISTANCE * THREE.MathUtils.lerp(1, tall, 0.35);
    shot.stepBack = 0;
    shot.position
      .copy(shot.target)
      .addScaledVector(this.side, distance)
      .sub(worldPosition)
      .clampLength(radius * MOON_SHOT_CLEARANCE, Infinity)
      .add(worldPosition);
    shot.lean = 0;
  }

  /** Splits an object ID into its planet and moon, if it has them. */
  private find(id: string | null) {
    const [bodyId, index] = id?.split("/") ?? [];
    const planet = this.engine?.planets.find((body) => body.id === bodyId);
    return { planet, moon: planet && index !== undefined ? Number(index) : null };
  }

  /** The moon nearest to the pointer on screen, at the planet in view. */
  private pickMoon(pointer: THREE.Vector2, camera: THREE.PerspectiveCamera) {
    const { planet } = this.find(this.focusId);
    if (!planet) return null;
    const { point, height, width } = this;
    this.raycaster.setFromCamera(pointer, camera);
    const onPlanet = this.raycaster.ray.distanceToPoint(planet.worldPosition) < planet.radius;
    const margin = onPlanet ? MOON_PICK_RADIUS_ON_PLANET : MOON_PICK_RADIUS;
    const pixels = height / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    let nearest: string | null = null;
    let nearestDistance = Infinity;
    planet.skills.forEach((_, index) => {
      const radius = planet.locateMoon(index, point)!;
      if (this.hides(planet.worldPosition, planet.radius, camera, point)) return;
      const reach = Math.max(margin, (radius / point.distanceTo(camera.position)) * pixels);
      point.project(camera);
      if (point.z > 1) return;
      const distance = Math.hypot(
        ((point.x - pointer.x) * width) / 2,
        ((point.y - pointer.y) * height) / 2,
      );
      if (distance < reach && distance < nearestDistance) {
        nearest = `${planet.id}/${index}`;
        nearestDistance = distance;
      }
    });
    return nearest;
  }

  pick(pointer: THREE.Vector2, camera: THREE.PerspectiveCamera) {
    const moon = this.pickMoon(pointer, camera);
    if (moon) return moon;
    this.raycaster.setFromCamera(pointer, camera);
    const { ray } = this.raycaster;
    let nearest: string | null = null;
    let nearestDistance = Infinity;
    const test = (id: string, center: THREE.Vector3, radius: number) => {
      const distance = center.distanceTo(ray.origin);
      const hitRadius = Math.max(radius, distance * MIN_PICK_SIZE);
      if (distance < nearestDistance && ray.distanceToPoint(center) < hitRadius) {
        nearest = id;
        nearestDistance = distance;
      }
    };
    if (!this.engine) return null;
    const { planets, satellites } = this.engine;
    test("star", CENTER, STAR_RADIUS);
    for (const { id, radius, worldPosition } of planets) test(id, worldPosition, radius);
    for (const { id } of this.jobs) test(id, satellites.positionOf(id)!, SATELLITE_RADIUS);
    return nearest;
  }

  setHighlight(id: string | null) {
    this.highlightId = id;
  }

  locateLabel(id: string, camera: THREE.PerspectiveCamera, out: THREE.Vector3) {
    if (!this.engine) return false;
    const { satellites } = this.engine;
    const roomForAll = this.width >= LABEL_ALL_WIDTH;
    const exploring = this.focusId === "system";
    const highlighted = id === this.highlightId;
    let radius: number;

    const { planet, moon } = this.find(id);
    if (planet && moon !== null) {
      // Moons are only named beside their own planet.
      if (!planet.near) return false;
      // From far away the names would pile up.
      const distance = planet.worldPosition.distanceTo(camera.position);
      if (distance > planet.radius * MOON_LABEL_RANGE) return false;
      const moonRadius = planet.locateMoon(moon, out);
      if (moonRadius === null) return false;
      if (!highlighted && this.hides(planet.worldPosition, planet.radius, camera, out)) return false;
      radius = moonRadius;
    } else if (planet) {
      const nameAll = (this.focusId === null || exploring) && roomForAll;
      // Also named while a skill connects to it.
      if (!planet.highlighted && !nameAll) return false;
      out.copy(planet.worldPosition);
      if (this.hides(CENTER, STAR_RADIUS, camera, out)) return false;
      radius = planet.radius;
    } else if (id === "star") {
      if (!highlighted) return false;
      out.copy(CENTER);
      radius = STAR_RADIUS;
    } else {
      const satellite = satellites.positionOf(id);
      if (!satellite) return false;
      const named = this.focusId === "missions" || (exploring && roomForAll);
      if (!highlighted && !named) return false;
      out.copy(satellite);
      if (this.hides(CENTER, STAR_RADIUS, camera, out)) return false;
      radius = SATELLITE_RADIUS;
    }

    // Labels hang just below the object, as seen on screen.
    out.addScaledVector(this.side.setFromMatrixColumn(camera.matrixWorld, 1), -radius * 1.1);
    return true;
  }

  /** Whether a sphere blocks the camera's view of a point. */
  private hides(
    center: THREE.Vector3,
    radius: number,
    camera: THREE.PerspectiveCamera,
    point: THREE.Vector3,
  ) {
    const { ray } = this.raycaster;
    ray.origin.setFromMatrixPosition(camera.matrixWorld);
    ray.direction.subVectors(point, ray.origin).normalize();
    const behind = point.distanceToSquared(ray.origin) > center.distanceToSquared(ray.origin);
    return behind && ray.distanceToPoint(center) < radius;
  }

  setSize(width: number, height: number, pixelRatio: number) {
    this.width = width;
    this.height = height;
    this.pixelRatio = pixelRatio;
    this.applySize();
  }

  setQuality(quality: Quality) {
    this.quality = quality;
    this.applySize();
  }

  restoreContext() {
    if (!this.engine) return;
    compile(this.engine);
    for (const map of surfaceMaps(this.engine)) map.paint(this.engine.renderer);
  }

  dispose() {
    const { engine } = this;
    if (!engine) return;
    this.engine = null;
    for (const planet of engine.planets) planet.dispose();
    for (const map of Object.values(engine.moonMaps)) map.dispose();
    engine.marker.dispose();
    engine.links.dispose();
    engine.satellites.dispose();
    engine.star.geometry.dispose();
    engine.star.material.dispose();
    engine.starfield.geometry.dispose();
    engine.starfield.material.dispose();
    engine.bloomPass.dispose();
    engine.composer.dispose();
    engine.output.dispose();
    engine.outputQuad.dispose();
  }

  private updateBodies(elapsed: number, delta: number) {
    if (!this.engine) return;
    const { planets, satellites, marker, links } = this.engine;
    const focused = this.find(this.focusId);
    const reached = this.find(this.highlightId);
    // Connections belong to the moon being reached for, or else the chosen one.
    const source = reached.moon !== null ? reached : focused;
    const skill = source.moon !== null ? source.planet?.skills[source.moon] : undefined;
    // A satellite connects to the projects of its job.
    const job =
      skill === undefined
        ? (this.jobs.find(({ id }) => id === this.highlightId) ??
          this.jobs.find(({ id }) => id === this.focusId))
        : undefined;
    const connected = planets.filter((planet) =>
      skill !== undefined
        ? planet !== source.planet && planet.skills.includes(skill)
        : job?.projectIds.includes(planet.id),
    );
    for (const planet of planets) {
      planet.near = planet === focused.planet;
      planet.highlighted =
        planet.id === this.highlightId ||
        (this.selected && planet.id === this.focusId) ||
        connected.includes(planet);
      planet.update(elapsed, delta);
    }

    // A still frame has no time to animate, so jump to the end state.
    const approach = (from: number, to: number) =>
      delta === 0 ? to : THREE.MathUtils.damp(from, to, 8, delta);
    const { moonPosition } = this;
    const reachedRadius =
      reached.moon !== null ? reached.planet!.locateMoon(reached.moon, moonPosition) : null;
    marker.update(reachedRadius === null ? null : moonPosition, reachedRadius ?? 0, approach);
    satellites.update(elapsed);
    const satellite = job && satellites.positionOf(job.id);
    if (satellite) moonPosition.copy(satellite);
    const sourceRadius = satellite
      ? SATELLITE_RADIUS
      : source.moon !== null
        ? source.planet!.locateMoon(source.moon, moonPosition)
        : null;
    links.update(
      sourceRadius === null ? null : { position: moonPosition, radius: sourceRadius },
      connected.map(({ worldPosition, radius }) => ({ position: worldPosition, radius })),
      approach,
    );
    this.engine.star.material.uniforms.uTime.value = elapsed;
    this.engine.starfield.update(elapsed);
  }

  private applySize() {
    if (!this.engine) return;
    const { composer, bloomPass } = this.engine;
    composer.setPixelRatio(this.pixelRatio);
    composer.setSize(this.width, this.height);
    if (this.quality === "low") {
      const scale = this.pixelRatio / 2;
      bloomPass.setSize(this.width * scale, this.height * scale);
    }
  }
}

const surfaceMaps = ({ planets, moonMaps }: Engine) => [
  ...planets.map(({ surface }) => surface),
  ...Object.values(moonMaps),
];

/** Starts compiling every shader this scene uses. */
function compile(engine: Engine) {
  const { renderer, scene, composer, bloomPass, output } = engine;
  const target = composer.renderTarget1;
  compileMaterials(renderer, target, [
    ...surfaceMaps(engine).map(({ material }) => material),
    ...bloomMaterials(bloomPass),
    output,
  ]);
  compileMaterials(renderer, null, [output]);

  renderer.setRenderTarget(target);
  // Hidden objects are skipped, so show everything while compiling.
  const hidden: THREE.Object3D[] = [];
  scene.traverse((object) => {
    if (!object.visible) hidden.push(object);
  });
  for (const object of hidden) object.visible = true;
  renderer.compile(scene, new THREE.PerspectiveCamera());
  for (const object of hidden) object.visible = false;
  renderer.setRenderTarget(null);
}

function createEngine(
  renderer: THREE.WebGLRenderer,
  sources: readonly PlanetSource[],
  jobs: readonly { id: string; projectIds: readonly string[] }[],
  quality: Quality,
): Engine {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#07090e");
  // The same kind of star field as the black-hole scene, for one shared sky.
  const starfield = new Stars({ scene });

  const star = new THREE.Mesh(
    new THREE.SphereGeometry(STAR_RADIUS, 64, 48),
    new THREE.ShaderMaterial({
      vertexShader: bodyVertex,
      fragmentShader: starFragment,
      uniforms: { uTime: { value: 0 } },
    }),
  );
  scene.add(star);

  const mapWidth = quality === "high" ? 2048 : 1024;
  const moonMaps = createMoonMaps();
  const countProjects = (skill: string) =>
    sources.filter(({ moons }) => moons.some((moon) => moon.skill === skill)).length;
  const planets = sources.map(
    (source, index) =>
      new PlanetBody(
        source,
        createOrbit(source.appearance.orbit, index),
        mapWidth,
        moonMaps,
        countProjects,
      ),
  );
  for (const planet of planets) scene.add(planet.root);
  const satellites = new Satellites(jobs.map(({ id }) => id));
  const shared = sources.flatMap(({ moons }) => moons.map(({ skill }) => countProjects(skill) - 1));
  const links = new ConnectionLines(
    Math.max(...shared, ...jobs.map(({ projectIds }) => projectIds.length)),
  );
  const marker = new MoonMarker();
  scene.add(satellites.root, links.root, marker.object);

  const composer = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: quality === "low" ? 0 : 4,
    }),
  );
  composer.renderToScreen = false;
  const renderPass = new RenderPass(scene, new THREE.PerspectiveCamera());
  // Only the star is brighter than 1, so only the star glows.
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.28, 0.6, 1);
  composer.addPass(renderPass);
  composer.addPass(bloomPass);

  const output = new THREE.ShaderMaterial({
    vertexShader: screenVertex,
    fragmentShader: outputFragment,
    uniforms: { tDiffuse: { value: null } },
    depthTest: false,
    depthWrite: false,
  });

  return {
    renderer,
    scene,
    planets,
    moonMaps,
    marker,
    links,
    satellites,
    star,
    starfield,
    composer,
    renderPass,
    bloomPass,
    output,
    outputQuad: new FullScreenQuad(output),
  };
}
