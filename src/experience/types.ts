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

/** How close and how far the free camera may go around an object. */
export interface Surroundings {
  /** Radius of the surface that a drag holds on to, or 0 for open space. */
  surface: number;
  min: number;
  max: number;
  /** Distance to begin at. */
  start: number;
}

/**
 * A scene whose objects can be selected and framed. Object IDs are a project,
 * a job (drawn as a satellite), "star", or `<project>/<index>` for a skill moon.
 */
export interface ExplorableScene extends SceneModule {
  /**
   * What the camera is looking at: an object, "missions", "system" while
   * exploring, or null for all. `selected` is whether its panel is open.
   */
  setFocus(focusId: string | null, selected: boolean): void;
  getSurroundings(focusId: string | null): Surroundings;
  /** Moves a camera position out of any body it would be inside. */
  keepClear(position: Vector3): void;
  getShot(focusId: string | null, shot: CameraShot): void;
  /** Returns the object under the pointer (normalized device coordinates). */
  pick(pointer: Vector2, camera: PerspectiveCamera): string | null;
  setHighlight(id: string | null): void;
  /** Writes where an object's label belongs. Returns false to hide it. */
  locateLabel(id: string, camera: PerspectiveCamera, out: Vector3): boolean;
}

export type View =
  | { scene: "blackhole" }
  /** `focus` is an object ID, "missions", or null for the whole system. */
  | { scene: "solar"; focus: string | null; /** Its panel is open. */ selected?: boolean };

export interface ExperienceEvents {
  ready: undefined;
  contextlost: undefined;
  contextrestored: undefined;
  error: Error;
  /** While falling. Distance is in Schwarzschild radii: the horizon is at 1. */
  fall: { distance: number };
  /** Where the explorer is: the hole, the whole system (null), or an object. */
  place: ExplorePlace;
  /** Zooming out is at its limit, and how close that is to leaving (0 to 1). */
  edge: { reached: boolean; pulled: number };
}

export type ExplorePlace = { hole: true } | { hole: false; id: string | null };

/** Everything React may use. Three.js objects stay behind it. */
export interface ExperienceAPI {
  start(): Promise<void>;
  destroy(): void;
  setQuality(quality: Quality): void;
  setReducedMotion(reduced: boolean): void;
  setView(view: View): void;
  /** Scroll position within the current stop, from -0.5 to 0.5. */
  setScroll(position: number): void;
  /** Starts free exploration at the black hole, or returns to the page. */
  setExploring(exploring: boolean): void;
  /** Turns a guided view of the solar system by a mouse drag, in pixels. */
  turnView(right: number, down: number): void;
  /** Turns the free camera, in radians. */
  look(right: number, down: number): void;
  /** Turns the free camera so the scene stays under the pointer, in pixels. */
  drag(right: number, down: number): void;
  /** Stops any glide, as a hand on a globe would. */
  grab(): void;
  /** Lets go while moving, in pixels per second. */
  release(right: number, down: number): void;
  /** Multiplies the free camera's distance: below 1 moves closer. */
  zoom(factor: number): void;
  /** Returns to the view this place started with. */
  recenter(): void;
  /** Explores a planet or satellite, or the whole system for null. */
  travel(id: string | null): void;
  /** Pulls the explorer out of the solar system, back to the black hole. */
  pullOut(): void;
  /** Handles a click on an object while exploring. Returns whether it did. */
  choose(id: string): boolean;
  /** Returns the object under a point on the page, if any. */
  pickAt(clientX: number, clientY: number): string | null;
  setHighlight(id: string | null): void;
  on<K extends keyof ExperienceEvents>(
    type: K,
    listener: (payload: ExperienceEvents[K]) => void,
  ): () => void;
}
