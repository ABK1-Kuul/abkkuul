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

  /** `count` is the most planets any one object can connect to. */
  constructor(count: number) {
    const color = new THREE.Color("#80b7d8");
    const colors: number[] = [];
    for (let i = 0; i <= SEGMENTS; i++) {
      // Brightest at both ends, so it reads as a connection, not an object.
      const strength = 0.35 + 0.65 * Math.abs((2 * i) / SEGMENTS - 1) ** 2;
      colors.push(color.r * strength, color.g * strength, color.b * strength);
    }
    this.lines = Array.from({ length: count }, () => {
      const geometry = new LineGeometry()
        .setPositions(new Float32Array((SEGMENTS + 1) * 3))
        .setColors(colors);
      const line = new Line2(geometry, this.material);
      // Its points move, which would leave culling with an outdated size.
      line.frustumCulled = false;
      this.root.add(line);
      return line;
    });
    this.root.visible = false;
  }

  /** Without an object, the lines fade out where they are. */
  update(
    source: LinkEnd | null,
    planets: readonly LinkEnd[],
    approach: (from: number, to: number) => number,
  ) {
    const shown = source !== null && planets.length > 0;
    this.visibility = approach(this.visibility, shown ? 1 : 0);
    this.material.opacity = this.visibility * OPACITY;
    this.root.visible = this.visibility > 0.01;
    if (!shown) return;
    this.lines.forEach((line, index) => {
      const planet = planets[index];
      line.visible = planet !== undefined;
      if (planet) this.place(line, source, planet);
    });
  }

  private place(line: Line2, from: LinkEnd, to: LinkEnd) {
    const { start, end, direction } = this;
    direction.subVectors(to.position, from.position).normalize();
    start.copy(from.position).addScaledVector(direction, from.radius * 1.5);
    end.copy(to.position).addScaledVector(direction, -to.radius * 1.5);
    const arch = start.distanceTo(end) * ARCH;

    // Each segment stores both of its ends.
    const { data } = line.geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute;
    for (let i = 0; i <= SEGMENTS; i++) {
      const t = i / SEGMENTS;
      const x = start.x + (end.x - start.x) * t;
      const y = start.y + (end.y - start.y) * t + Math.sin(Math.PI * t) * arch;
      const z = start.z + (end.z - start.z) * t;
      if (i < SEGMENTS) data.set([x, y, z], i * 6);
      if (i > 0) data.set([x, y, z], i * 6 - 3);
    }
    data.needsUpdate = true;
  }

  dispose() {
    for (const line of this.lines) line.geometry.dispose();
    this.material.dispose();
  }
}
