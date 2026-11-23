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
  palette: readonly [string, string, string, string];
  /** Color of the orbit line. */
  accent: string;
  /** Changes the pattern without changing its character. */
  seed: number;
  orbit: OrbitShape;
  spin: Spin;
  /** Leave out for a world without air. */
  atmosphere?: Atmosphere;
  /** Banded planets: strength of the bands, from 0 to 1. */
  contrast?: number;
  /** Banded planets: one large storm. */
  storm?: boolean;
  /** Cratered planets: ice at the poles. */
  polarIce?: boolean;
  ring?: string;
}

/**
 * What a moon is made of, after real moons: ours, Europa, Ganymede, Iapetus,
 * and Titan.
 */
export type MoonMaterial = "rock" | "ice" | "grooved" | "twoFaced" | "haze";

export interface MoonSource {
  /** Moons with the same skill are connected, and look the same. */
  skill: string;
  material: MoonMaterial;
}

/** What the solar system needs to know about a project. */
export interface PlanetSource {
  id: string;
  appearance: PlanetAppearance;
  /** From the innermost out. */
  moons: readonly MoonSource[];
}
