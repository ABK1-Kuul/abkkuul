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

