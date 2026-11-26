import type {
  PerspectiveCamera,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import type { CameraShot } from "./CameraDirector";

export type Quality = "high" | "medium" | "low";

export interface FrameContext {
  /** Real seconds since the previous frame, clamped. For easing responses. */
  delta: number;
  /** Scene seconds since the previous frame: fewer in slow time. */
  step: number;
  /** Total scene seconds. Anything that moves by itself follows this. */
  elapsed: number;
  camera: PerspectiveCamera;
}

/**
 * A scene drawn by the shared renderer. Modules never create a renderer, start
 * a loop, or attach DOM listeners.
 */
export interface SceneModule {
  init(renderer: WebGLRenderer, signal: AbortSignal): Promise<void>;
  update(frame: FrameContext): void;
  /** `null` draws straight to the canvas. */
  render(target: WebGLRenderTarget | null, camera: PerspectiveCamera): void;
  setSize(width: number, height: number, pixelRatio: number): void;
  setQuality(quality: Quality): void;
  /** Rebuild GPU-generated content after the WebGL context is restored. */
  restoreContext(): void;
  /** Safe to call more than once. */
  dispose(): void;
}

/** The black hole, which can be fallen into. */
export interface FallingScene extends SceneModule {
  /** Loads the view of the fall. Until then, falling looks simpler. */
  prepareFall(renderer: WebGLRenderer, signal: AbortSignal): Promise<void>;
  /** `mix` fades in the traced view (0 to 1). `speed` is relative to light. */
  setFall(mix: number, speed: number): void;
}
