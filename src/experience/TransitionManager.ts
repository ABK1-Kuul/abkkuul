import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { compileMaterials } from "@/engine/shared";
import type { CameraShot, ShotSource } from "./CameraDirector";
import { transitionFragment, transitionVertex } from "./transitionShaders";
import type { SceneModule } from "./types";

/** Seconds from the opening view until the shadow fills the screen. */
const FALL_SECONDS = 2;
/** Seconds from the first point of light to the final view. */
const ARRIVE_SECONDS = 2.4;
/** Just outside the shadow, whose radius is 1.3. */
const FALL_END_DISTANCE = 1.5;
const ARRIVE_START_DISTANCE = 170;

const { clamp, lerp, smoothstep } = THREE.MathUtils;
/** Blends distances so the approach looks equally fast at every scale. */
const lerpDistance = (from: number, to: number, t: number) => from * (to / from) ** t;

/**
 * The passage between the two worlds: a fall into the black hole's shadow,
 * then a rush out of a point of light into the solar system. It is a cinematic
 * metaphor, not physics.
 *
 * Everything depends on `progress` alone (0 is the black hole, 1 the solar
 * system), so it can stop or reverse anywhere. The scenes swap at 0.5, where
 * the screen is black except for light streaks, so only one is ever drawn.
 */
export class TransitionManager {
  progress = 0;

  private readonly target = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  private readonly material = new THREE.ShaderMaterial({
    vertexShader: transitionVertex,
    fragmentShader: transitionFragment,
    uniforms: {
      tScene: { value: this.target.texture },
      uProgress: { value: 0 },
      uAspect: { value: 1 },
    },
    depthTest: false,
    depthWrite: false,
  });
  private readonly quad = new FullScreenQuad(this.material);
  private readonly axis = new THREE.Vector3();

  /** Whether a passage is under way. */
  get active() {
    return this.progress > 0 && this.progress < 1;
  }

  get scene() {
    return this.progress < 0.5 ? ("blackhole" as const) : ("solar" as const);
  }

  /** Starts compiling, so the first passage doesn't stall. */
  compile(renderer: THREE.WebGLRenderer) {
    compileMaterials(renderer, null, [this.material]);
  }

  setSize(width: number, height: number, pixelRatio: number) {
    this.target.setSize(
      Math.max(1, Math.floor(width * pixelRatio)),
      Math.max(1, Math.floor(height * pixelRatio)),
    );
    this.material.uniforms.uAspect.value = width / height;
  }

  advance(delta: number, toSolar: boolean) {
    const seconds = this.progress < 0.5 ? FALL_SECONDS : ARRIVE_SECONDS;
    const step = (delta / seconds) * 0.5;
    this.progress = clamp(this.progress + (toSolar ? step : -step), 0, 1);
  }

  /** The camera's spiral from a view of the hole into the shadow, or back. */
  fallShot(origin: ShotSource): ShotSource {
    return (shot) => this.spiral(origin, shot);
  }

  private spiral(origin: ShotSource, shot: CameraShot) {
    const t = clamp(this.progress * 2, 0, 1);
    const fall = t ** 1.8;
    origin(shot);
    shot.position.setFromSphericalCoords(
      lerpDistance(shot.position.length(), FALL_END_DISTANCE, fall),
      lerp(Math.PI - 1.28, Math.PI - 0.75, fall),
      1.3 * fall,
    );
    shot.roll += 0.9 * fall;
    shot.fov = lerp(shot.fov, 62, fall);
    const centering = 1 - smoothstep(t, 0, 0.75);
    shot.offsetX *= centering;
    shot.offsetY *= centering;
    shot.drift *= 1 - t;
    shot.stepBack *= 1 - fall;
    shot.lean *= 1 - fall;
  }

  /** Rushes in from far away and settles exactly on `destination`. */
  arrivalShot(destination: ShotSource): ShotSource {
    return (shot) => {
      const t = clamp(this.progress * 2 - 1, 0, 1);
      const arrival = 1 - (1 - t) ** 2.3;
      destination(shot);
      const { axis } = this;
      axis.subVectors(shot.position, shot.target);
      const distance = axis.length();
      axis.multiplyScalar(lerpDistance(ARRIVE_START_DISTANCE, distance, arrival) / distance);
      shot.position.copy(shot.target).add(axis);
      shot.roll += 0.9 * (1 - arrival);
      shot.fov = lerp(62, shot.fov, arrival);
      shot.offsetX *= arrival;
      shot.offsetY *= arrival;
    };
  }

  /** Draws the scene through the passage effect, onto the canvas. */
  render(renderer: THREE.WebGLRenderer, scene: SceneModule, camera: THREE.PerspectiveCamera) {
    scene.render(this.target, camera);
    this.material.uniforms.uProgress.value = this.progress;
    renderer.setRenderTarget(null);
    this.quad.render(renderer);
  }

  /** Draws a scene unseen, so its data reaches the GPU before it is needed. */
  preload(scene: SceneModule, camera: THREE.PerspectiveCamera) {
    scene.render(this.target, camera);
  }

  dispose() {
    this.target.dispose();
    this.material.dispose();
    this.quad.dispose();
  }
}
