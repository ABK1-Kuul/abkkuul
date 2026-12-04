import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { SATELLITE_SPAN, satelliteAt } from "./orbits";
import { satelliteFragment, satelliteVertex } from "./shaders";

const MODELS = ["tdrs", "cloudsat", "eo-1"] as const;

/**
 * For each model: its solar panels' normal, and the axis its panels turn
 * around, which real spacecraft keep square to the orbit.
 */
const AXES: Record<(typeof MODELS)[number], { panels: THREE.Vector3; hinge: THREE.Vector3 }> = {
  tdrs: { panels: new THREE.Vector3(0, 1, 0), hinge: new THREE.Vector3(1, 0, 0) },
  cloudsat: { panels: new THREE.Vector3(0, 1, 0), hinge: new THREE.Vector3(0, 0, 1) },
  "eo-1": { panels: new THREE.Vector3(1, 0, 0), hinge: new THREE.Vector3(0, 0, 1) },
};

interface Satellite {
  id: string;
  group: THREE.Group;
  /** From the model's axes to a standard pose: panels face +Z, hinge on +Y. */
  pose: THREE.Quaternion;
}

/**
 * One satellite per job, as a real constellation: equal orbits, evenly spaced
 * and tilted, so they can never meet. Each keeps its solar panels toward the
 * star. Models come from NASA; see THIRD_PARTY_NOTICES.md.
 */
export class Satellites {
  readonly root = new THREE.Group();
  private readonly satellites: Satellite[];
  private readonly material = new THREE.ShaderMaterial({
    vertexShader: satelliteVertex,
    fragmentShader: satelliteFragment,
    // Panels and dishes are thin, with a single layer of triangles.
    side: THREE.DoubleSide,
  });
  private readonly geometries: THREE.BufferGeometry[] = [];
  /** Keeps the shader compiled before any model has loaded. */
  private readonly placeholder = new THREE.BufferGeometry();
  private readonly basis = new THREE.Matrix4();
  private readonly toStar = new THREE.Vector3();
  private readonly normal = new THREE.Vector3();
  private readonly along = new THREE.Vector3();

  constructor(ids: readonly string[]) {
    for (const [name, size] of [["position", 3], ["normal", 3], ["color", 4]] as const) {
      this.placeholder.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(9 * size), size));
    }
    this.satellites = ids.map((id, index) => {
      const group = new THREE.Group();
      group.add(new THREE.Mesh(this.placeholder, this.material));
      group.scale.setScalar(SATELLITE_SPAN);
      this.root.add(group);
      const { panels, hinge } = AXES[MODELS[index % MODELS.length]];
      const side = new THREE.Vector3().crossVectors(hinge, panels);
      const pose = new THREE.Quaternion()
        .setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, hinge, panels))
        .invert();
      return { id, group, pose };
    });
  }

  /** Loads the models. A satellite without one keeps its name and its panel. */
  async load(signal: AbortSignal) {
    const loader = new GLTFLoader();
    await Promise.all(
      this.satellites.map(async ({ group }, index) => {
        const response = await fetch(`/models/${MODELS[index % MODELS.length]}.glb`, { signal });
        if (!response.ok) throw new Error(`Satellite model: ${response.status}`);
        const { scene } = await loader.parseAsync(await response.arrayBuffer(), "");
        if (signal.aborted) return;
        scene.traverse((node) => {
          if (!(node instanceof THREE.Mesh)) return;
          node.material.dispose();
          this.geometries.push(node.geometry);
          (group.children[0] as THREE.Mesh).geometry = node.geometry;
        });
      }),
    );
  }

  /** World position of a satellite. */
  positionOf(id: string | null) {
    return this.satellites.find((satellite) => satellite.id === id)?.group.position;
  }

  update(elapsed: number) {
    this.satellites.forEach(({ group, pose }, index) => {
      const { position, normal } = satelliteAt(index, this.satellites.length, elapsed);
      group.position.set(position.x, position.y, position.z);
      this.normal.set(normal.x, normal.y, normal.z);
      this.toStar.copy(group.position).negate().normalize();
      this.along.crossVectors(this.normal, this.toStar);
      this.basis.makeBasis(this.along, this.normal, this.toStar);
      group.quaternion.setFromRotationMatrix(this.basis).multiply(pose);
    });
    this.root.updateMatrixWorld();
  }

  dispose() {
    for (const geometry of [this.placeholder, ...this.geometries]) geometry.dispose();
    this.material.dispose();
  }
}
