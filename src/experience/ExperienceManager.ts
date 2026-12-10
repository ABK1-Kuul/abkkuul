import * as THREE from "three";
import {
  fallFor,
  fallLens,
  HORIZON,
  LAST_STABLE_ORBIT,
  shownSpeed,
} from "@/engine/blackhole/freefall";
import { nextTask } from "@/engine/shared";
import { CameraDirector, createShot, openingShot, type ShotSource } from "./CameraDirector";
import { ExperienceEmitter } from "./ExperienceEvents";
import { ExploreCamera, GESTURE_GAP_MS, HOLD_MS } from "./ExploreCamera";
import { LabelLayer } from "./LabelLayer";
import { QualityMonitor } from "./QualityMonitor";
import { TransitionManager } from "./TransitionManager";
import type {
  ExperienceAPI,
  ExperienceEvents,
  ExplorableScene,
  ExplorePlace,
  FallingScene,
  FrameContext,
  Quality,
  View,
} from "./types";

const MAX_DELTA = 0.1;
/** Speed of time while a moon is being reached for, so it is easy to catch. */
const SLOW_TIME = 0.15;

/** Angles for the free camera: from straight above to straight below. */
const ALL_AROUND = { minPolar: 0.04, maxPolar: Math.PI - 0.04 };
/** Around the hole, stay off the poles, where the jets would fill the view. */
const AROUND_HOLE = { minPolar: 0.35, maxPolar: Math.PI - 0.35 };

/** The black-hole scene's Schwarzschild radius, in scene units. */
const HOLE_RADIUS = 0.5;
/**
 * Speed of the final fall, in Schwarzschild radii per light speed, per second.
 * From the last stable orbit to the center takes about five and a half seconds.
 */
const FALL_RATE = 0.62;
/** Where the fall ends and the solar system begins. */
const FALL_END = 0.05;
/** The traced view of the fall fades in between these distances. */
const TRACE_FROM = 14.8;
const TRACE_FULL = 13.2;
/** How much the hole helps someone who zooms in. It grows as they get closer. */
const PULL = 2.5;
/** Milliseconds to fade out before a cut. Matches globals.css. */
const BLINK_MS = 350;

const PIXEL_RATIO_CAP: Record<Quality, number> = { high: 2, medium: 1.5, low: 1 };

export interface ExperienceOptions {
  container: HTMLElement;
  blackHole: FallingScene;
  solarSystem: ExplorableScene;
  /** Label elements by object ID. */
  labels: ReadonlyMap<string, HTMLElement>;
  quality: Quality;
  reducedMotion: boolean;
}

/** Owns the only canvas, renderer, and animation loop. */
export class ExperienceManager implements ExperienceAPI {
  private readonly events = new ExperienceEmitter();
  private readonly abort = new AbortController();
  private readonly container: HTMLElement;
  private readonly blackHole: FallingScene;
  private readonly solarSystem: ExplorableScene;
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly labels: LabelLayer;
  private readonly director = new CameraDirector();
  private readonly monitor = new QualityMonitor();
  private readonly frame: FrameContext;
  private readonly resizeObserver: ResizeObserver;
  private readonly pointer = new THREE.Vector2();
  private readonly transition = new TransitionManager();
  private readonly explore: ExploreCamera;

