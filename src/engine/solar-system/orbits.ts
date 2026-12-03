import type { OrbitShape } from "@/types/celestial";

/**
 * Orbital mechanics without Three.js, so tests can run it alone. Sizes and
 * time are compressed, but every planet and moon follows Kepler's laws.
 */

/** One year, in seconds, for a planet at distance 1. */
const YEAR_AT_ONE = 120 / 5.2 ** 1.5;
/** One orbit, in seconds, for each planet's innermost moon. */
const INNER_MONTH = 60;
const RADIANS = Math.PI / 180;

/** All angles are in radians. */
export interface Orbit {
  /** Average distance from the star (the semi-major axis). */
  distance: number;
  eccentricity: number;
  /** Tilt of the orbit. */
  inclination: number;
  /** Direction of the line the orbit tilts around. */
  node: number;
  /** Direction of the closest point to the star, measured from the node. */
  periapsis: number;
  /** Mean anomaly at time zero. */
  start: number;
  /** Seconds per orbit. */
  period: number;
}

/** `index` gives each orbit its own directions of tilt and stretch. */
export function createOrbit(shape: OrbitShape, index: number): Orbit {
  const node = index * 2.1;
  const periapsis = index * 1.7;
  return {
    distance: shape.distance,
    eccentricity: shape.eccentricity,
    inclination: shape.inclination * RADIANS,
    node,
    periapsis,
    start: shape.start * RADIANS - periapsis - node,
    // Kepler's third law.
    period: YEAR_AT_ONE * shape.distance ** 1.5,
  };
}

const meanAnomaly = (orbit: Orbit, time: number) =>
  orbit.start + (time / orbit.period) * 2 * Math.PI;

/**
 * Solves Kepler's equation for the eccentric anomaly: the angle along the
 * ellipse as seen from its center. A few steps are exact for mild ellipses.
 */
export function eccentricAnomaly(orbit: Orbit, time: number) {
  const mean = meanAnomaly(orbit, time);
  let angle = mean;
  for (let i = 0; i < 5; i++) {
    angle -=
      (angle - orbit.eccentricity * Math.sin(angle) - mean) /
      (1 - orbit.eccentricity * Math.cos(angle));
  }
  return angle;
}

/** Position within the orbit's own plane, measured from the star. */
export function pointOnOrbit(orbit: Orbit, anomaly: number) {
  const along = orbit.distance * (Math.cos(anomaly) - orbit.eccentricity);
  const across =
    orbit.distance * Math.sqrt(1 - orbit.eccentricity ** 2) * Math.sin(anomaly);
  return {
    radius: Math.hypot(along, across),
    /** Direction from the star, measured from the node. */
    angle: Math.atan2(across, along) + orbit.periapsis,
  };
}

/** Rotation that keeps one side of a planet facing the star. */
export const lockedRotation = (orbit: Orbit, time: number) =>
  meanAnomaly(orbit, time) + orbit.periapsis + Math.PI;

/** Position in the scene, with the star at the center. */
export function positionAt(orbit: Orbit, time: number) {
  const { radius, angle } = pointOnOrbit(orbit, eccentricAnomaly(orbit, time));
  const x = Math.sin(angle) * radius;
  const flat = Math.cos(angle) * radius;
  const y = -flat * Math.sin(orbit.inclination);
  const z = flat * Math.cos(orbit.inclination);
  const cos = Math.cos(orbit.node);
  const sin = Math.sin(orbit.node);
  return { x: x * cos + z * sin, y, z: z * cos - x * sin };
}

/** Moon distance, in planet radii. Moons stay outside a planet's rings. */
export const moonDistance = (index: number, ringed: boolean) =>
  (ringed ? 2.5 : 2.1) * 1.15 ** index;

/** Moon size, in planet radii. It shows how many projects use the skill. */
export const moonSize = (projects: number) => 0.09 + 0.02 * projects;

/** Seconds per orbit. The 1.5 power is Kepler's third law again. */
export const moonPeriod = (index: number) => INNER_MONTH * 1.15 ** (1.5 * index);

/** Everything that belongs to a planet fits within this distance of it. */
export function reach(radius: number, moonSizes: readonly number[], ringed: boolean) {
  const edges = moonSizes.map((size, index) => moonDistance(index, ringed) + size);
  return radius * Math.max(1, ...edges);
}

/** Satellites circle the star in the widest gap between planets. */
export const SATELLITE_DISTANCE = 16.4;
/** Largest dimension of a satellite. Far bigger than life, to be seen at all. */
export const SATELLITE_SPAN = 1.3;
const SATELLITE_TILT = 55 * RADIANS;
const SATELLITE_PERIOD = YEAR_AT_ONE * SATELLITE_DISTANCE ** 1.5;

/**
 * Position and orbit direction of one satellite in a Walker delta pattern: the
 * layout that real constellations such as GPS are based on. Orbits share one
 * size and tilt, their planes are spread evenly, and each satellite runs a
 * fixed step ahead of the one in the next plane.
 */
export function satelliteAt(index: number, count: number, time: number) {
  const node = (index / count) * 2 * Math.PI + 0.5;
  const angle = (time / SATELLITE_PERIOD) * 2 * Math.PI + (index / count) * 2 * Math.PI + 0.9;
  const turn = (x: number, flat: number, height: number) => {
    const y = height * Math.cos(SATELLITE_TILT) - flat * Math.sin(SATELLITE_TILT);
    const z = height * Math.sin(SATELLITE_TILT) + flat * Math.cos(SATELLITE_TILT);
    return {
      x: x * Math.cos(node) + z * Math.sin(node),
      y,
      z: z * Math.cos(node) - x * Math.sin(node),
    };
  };
  return {
    position: turn(
      Math.sin(angle) * SATELLITE_DISTANCE,
      Math.cos(angle) * SATELLITE_DISTANCE,
      0,
    ),
    /** Square to the orbit. */
    normal: turn(0, 0, 1),
  };
}
