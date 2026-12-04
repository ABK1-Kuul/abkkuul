import * as THREE from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";

const SEGMENTS = 64;
/** Smallest radius, as a fraction of the distance to the camera. */
const MIN_SIZE = 0.016;

/**
 * A thin ring around the moon being reached for. It shows through planets, so
 * a skill picked from a list can be found even when its moon is hidden.
 */
export class MoonMarker {
  readonly object: Line2;
  private readonly material = new LineMaterial({
    color: "#e8b66d",
    linewidth: 1.6,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  private visibility = 0;
  private moonRadius = 0;

  constructor() {
    const points: number[] = [];
    for (let i = 0; i <= SEGMENTS; i++) {
      const angle = (i / SEGMENTS) * 2 * Math.PI;
      points.push(Math.cos(angle), Math.sin(angle), 0);
    }
    this.object = new Line2(new LineGeometry().setPositions(points), this.material);
    this.object.visible = false;
    this.object.renderOrder = 1;
  }
