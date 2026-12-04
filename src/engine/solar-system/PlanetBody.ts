import * as THREE from "three";
import type { PlanetSource, SurfaceStyle } from "@/types/celestial";
import { MAX_MOONS, MoonSystem, type MoonMaps } from "./MoonSystem";
import { OrbitLine } from "./OrbitLine";
import { eccentricAnomaly, lockedRotation, moonSize, pointOnOrbit, reach, type Orbit } from "./orbits";
import { PlanetRing } from "./PlanetRing";
import { bodyVertex, haloFragment, haloVertex, planetFragment } from "./shaders";
import { SurfaceMap } from "./SurfaceMap";

const RELIEF: Record<SurfaceStyle, number> = { terrain: 5, banded: 0.6, cracked: 3, cratered: 3 };
/**
 * Where a planet's axis leans at time zero: mostly toward the star, as in
 * midsummer. Lean never turns, so the season changes as the planet orbits.
 */
const FIRST_SEASON = 0.7;
/** Distance at which sunlight has its base strength. */
const SUNLIGHT_DISTANCE = 14;

/** Extra light on a planet that is pointed at, or connected to a skill. */
const HIGHLIGHT_LIGHT = 0.35;
/** Share of sunlight a planet passes on to its moons. */
const PLANETSHINE = 0.09;

/**
 * Sunlight by distance. The real falloff is a square, which would leave the
 * outer planets black beside the inner ones.
 */
const sunlightAt = (distance: number) => 1.4 * (SUNLIGHT_DISTANCE / distance) ** 0.4;

/**
 * A project planet with its orbit line and skill moons.
 *
 * The nesting comes from KyleGough/solar-system: orbit (inclination) → origin
 * (position) → equator (axial tilt) → globe (daily spin). Rings and moons hang
 * from the equator, so they follow the tilt but not the spin.
 */
export class PlanetBody {
  readonly id: string;
  readonly radius: number;
  /** Radius to keep in view, which includes part of a ring. */
  readonly frameRadius: number;
  /** Radius that holds all of its moons. */
  readonly reach: number;
  readonly root = new THREE.Group();
  readonly worldPosition = new THREE.Vector3();
  readonly surface: SurfaceMap;
  /** Skill of each moon, from the innermost out. */
  readonly skills: readonly string[];
  highlighted = false;
  /** Draws the planet and its moons larger than life. */
  magnification = 1;
  /** Whether the camera is at this planet. */
  near = false;

  private readonly origin = new THREE.Group();
  private readonly globe: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private readonly moons: MoonSystem;
  private readonly line: OrbitLine;
  private readonly spinPeriod: number | "locked";
  private readonly disposables: { dispose(): void }[] = [];
  private readonly sunlight: number;
  private highlight = 0;

  constructor(
    source: PlanetSource,
    private readonly orbit: Orbit,
    mapWidth: number,
    moonMaps: MoonMaps,
    /** How many projects use a skill. */
    countProjects: (skill: string) => number,
  ) {
    const { appearance, moons } = source;
    const { atmosphere, spin, radius, style } = appearance;
    this.id = source.id;
    this.radius = radius;
    this.frameRadius = appearance.ring ? radius * 1.25 : radius;
    this.spinPeriod = spin.period;
    const polar = 1 - (spin.flattening ?? 0);
    const sunlight = sunlightAt(orbit.distance);
    this.sunlight = sunlight;
    this.skills = moons.map(({ skill }) => skill);

    this.root.rotation.set(orbit.inclination, orbit.node, 0, "YXZ");
    this.root.add(this.origin);
    const equator = new THREE.Group();
    const start = pointOnOrbit(orbit, eccentricAnomaly(orbit, 0)).angle;
    const lean = start + Math.PI + FIRST_SEASON;
    equator.rotation.set(THREE.MathUtils.degToRad(spin.tilt), spin.tilt === 0 ? 0 : lean, 0, "YXZ");
    this.origin.add(equator);

    const ring = appearance.ring
      ? new PlanetRing(appearance.ring, radius, polar, sunlight)
      : undefined;
    if (ring) {
      equator.add(ring.mesh);
      this.disposables.push(ring);
    }

    const sized = moons.map(({ skill, material }) => ({
      material,
      size: moonSize(countProjects(skill)),
    }));
    this.reach = reach(radius, sized.map(({ size }) => size), ring !== undefined);
    this.moons = new MoonSystem(
      sized,
      radius,
      ring !== undefined,
      new THREE.Color(appearance.palette[2]).multiplyScalar(PLANETSHINE),
      sunlight,
      moonMaps,
    );
    equator.add(this.moons.root);

    this.surface = new SurfaceMap(appearance, mapWidth);
    this.globe = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 96, 64),
      new THREE.ShaderMaterial({
        defines: { OCCLUDERS: MAX_MOONS, ...(ring && { RING: 1 }) },
        vertexShader: bodyVertex,
        fragmentShader: planetFragment,
        uniforms: {
          uMap: { value: this.surface.texture },
          uTexel: { value: this.surface.texel },
          uAtmosphere: { value: new THREE.Color(atmosphere?.color) },
          uAir: { value: atmosphere ? 0.75 : 0 },
          uRelief: { value: RELIEF[style] },
          uSea: { value: style === "terrain" ? 1 : 0 },
          uSunlight: { value: sunlight },
          uPolar: { value: polar },
          uOccluders: { value: this.moons.spheres },
          uRing: { value: ring?.strip ?? null },
          uRingSpan: { value: ring?.span ?? null },
        },
      }),
    );
    this.globe.scale.y = polar;
    equator.add(this.globe);

    if (atmosphere) {
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(radius * (1 + atmosphere.height), 96, 64),
        new THREE.ShaderMaterial({
          vertexShader: haloVertex,
          fragmentShader: haloFragment,
          uniforms: {
            uAtmosphere: { value: new THREE.Color(atmosphere.color) },
            uRadius: { value: radius },
            uHeight: { value: atmosphere.height },
            uSunlight: { value: sunlight },
          },
          side: THREE.BackSide,
          blending: THREE.AdditiveBlending,
          transparent: true,
          depthWrite: false,
        }),
      );
      halo.scale.y = polar;
      equator.add(halo);
      this.disposables.push(halo.geometry, halo.material);
    }

    this.line = new OrbitLine(orbit, appearance.accent);
    this.root.add(this.line.object);
    this.disposables.push(
      this.surface,
      this.moons,
      this.line,
      this.globe.geometry,
      this.globe.material,
    );
  }

  update(elapsed: number, delta: number) {
    const anomaly = eccentricAnomaly(this.orbit, elapsed);
    const { radius, angle } = pointOnOrbit(this.orbit, anomaly);
    this.origin.position.set(Math.sin(angle) * radius, 0, Math.cos(angle) * radius);
    this.globe.rotation.y =
      this.spinPeriod === "locked"
        ? lockedRotation(this.orbit, elapsed)
        : (elapsed / this.spinPeriod) * 2 * Math.PI;

    // A still frame has no time to animate, so jump to the end state.
    const approach = (from: number, to: number) =>
      delta === 0 ? to : THREE.MathUtils.damp(from, to, 8, delta);
    this.moons.update(elapsed, this.near, approach);
    this.origin.scale.setScalar(approach(this.origin.scale.x, this.magnification));
    this.highlight = approach(this.highlight, this.highlighted ? 1 : 0);
    this.globe.material.uniforms.uSunlight.value =
      this.sunlight * (1 + HIGHLIGHT_LIGHT * this.highlight);
    this.line.update(anomaly, this.highlight);

    this.root.updateMatrixWorld();
    this.worldPosition.setFromMatrixPosition(this.origin.matrixWorld);
    this.moons.updateShadows(this.worldPosition);
  }

  /** Writes a moon's world position and returns its radius, or null. */
  locateMoon(index: number, out: THREE.Vector3) {
    return this.moons.locate(index, out);
  }

  dispose() {
    for (const item of this.disposables) item.dispose();
  }
}
