import * as THREE from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";

const SEGMENTS = 48;
const OPACITY = 0.6;
/** Height of each line's arch, as a fraction of its length. */
const ARCH = 0.02;

export interface LinkEnd {
  position: THREE.Vector3;
  radius: number;
}

/**
 * Fine lines from one moon to every other planet that uses its skill, or from
 * a satellite to the projects of its job.
 */
export class ConnectionLines {
  readonly root = new THREE.Group();
  private readonly lines: Line2[];
  private readonly material = new LineMaterial({
    linewidth: 1.3,
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  private visibility = 0;
  private readonly start = new THREE.Vector3();
  private readonly end = new THREE.Vector3();
  private readonly direction = new THREE.Vector3();

