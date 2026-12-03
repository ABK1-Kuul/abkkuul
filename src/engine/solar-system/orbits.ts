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
