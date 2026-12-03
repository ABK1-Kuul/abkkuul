import * as THREE from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { pointOnOrbit, type Orbit } from "./orbits";

const SEGMENTS = 192;
const WIDTH = 2;
/**
 * A tail is where the planet was during this many seconds. Planets near the
 * star are faster, so their tails are longer.
 */
const TAIL_SECONDS = 30;

/** A fading tail behind the planet. The whole orbit shows on highlight. */
export class OrbitLine {
  readonly object: Line2;
  private readonly material: LineMaterial;
  private readonly planetAt = { value: 0 };
  private readonly whole = { value: 0 };

  constructor(orbit: Orbit, color: string) {
    const positions: number[] = [];
    const places: number[] = [];
    for (let i = 0; i <= SEGMENTS; i++) {
      const place = i / SEGMENTS;
      const { radius, angle } = pointOnOrbit(orbit, place * 2 * Math.PI);
      positions.push(Math.sin(angle) * radius, 0, Math.cos(angle) * radius);
      places.push(place, 0, 0);
    }
    const geometry = new LineGeometry();
    geometry.setPositions(positions);
    // Not colors: each point's place along the orbit, for the fade below.
    geometry.setColors(places);

