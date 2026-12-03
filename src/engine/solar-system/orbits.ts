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
