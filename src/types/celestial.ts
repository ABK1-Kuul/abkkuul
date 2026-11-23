export type SurfaceStyle = "terrain" | "banded" | "cracked" | "cratered";

/** A planet's path around the star. Its speed follows from the distance. */
export interface OrbitShape {
  /** Average distance from the star. Scene units; the star's radius is 2.2. */
  distance: number;
  /** 0 is a circle. */
  eccentricity: number;
  /** Degrees. */
  inclination: number;
  /**
   * Direction from the star when the site opens, in degrees: 0 is toward the
   * overview camera and 90 is to its right.
   */
  start: number;
}

export interface Spin {
  /** Seconds per turn. Negative turns backward. "locked" always faces the star. */
  period: number | "locked";
  /** Lean of the axis, in degrees. Above 90, the planet turns backward. */
  tilt: number;
  /** How much shorter the planet is from pole to pole: 0 is a perfect ball. */
  flattening?: number;
}

export interface Atmosphere {
  color: string;
  /** Height above the surface, as a fraction of the planet's radius. */
  height: number;
}

/** A project's planet. Purely visual; nothing here describes the project. */
export interface PlanetAppearance {
  /** Scene units. */
  radius: number;
  style: SurfaceStyle;
  /** Surface colors from lowest to highest ground (or band to band). */
