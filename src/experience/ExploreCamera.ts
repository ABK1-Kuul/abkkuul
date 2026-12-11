import * as THREE from "three";
import type { CameraShot, ShotSource } from "./CameraDirector";

const { clamp, damp } = THREE.MathUtils;

export interface ExploreLimits {
  /** Angle from straight above, in radians. */
  minPolar: number;
  maxPolar: number;
  min: number;
  max: number;
  /** Distance to begin at. */
  start: number;
  /** Radius of the surface a drag holds on to, or 0 for open space. */
  surface: number;
}

/** Radians per pixel where there is no surface to hold on to. */
const OPEN_TURN = 0.005;
/** How quickly a limit pulls the view back, and how hard it resists. */
const RETURN_RATE = 9;
const RESISTANCE = 0.3;
/** How quickly a glide slows down. About a second in all. */
const GLIDE_DECAY = 4;
const MAX_GLIDE = 2.5;
/** How far past the limit to pull before leaving, as a natural logarithm. */
const LEAVE_PULL = 0.42;
/** A pull that is given up fades away at this rate per second, after a wait. */
const PULL_FADE = 0.8;
const PULL_WAIT_MS = 500;
/** A gap this long starts a new gesture. */
export const GESTURE_GAP_MS = 160;
/** Longest time one gesture can be held back. */
export const HOLD_MS = 900;

/**
 * Free exploration: the visitor circles and zooms around one thing. It is a
 * shot like any other, so CameraDirector can fly into and out of it.
 */
export class ExploreCamera {
  private base: ShotSource = () => {};
  private limits: ExploreLimits = {
    minPolar: 0,
    maxPolar: Math.PI,
    min: 1,
    max: 1,
    start: 1,
    surface: 0,
  };
  private roll = 0;
  private fov = 35;
  private height = 1;
  private readonly home = new THREE.Spherical();
  private readonly goal = new THREE.Spherical();
  private readonly current = new THREE.Spherical();
  private readonly offset = new THREE.Vector3();
  /** Radians per second, after letting go. */
  private glide = { theta: 0, phi: 0 };
  /** How close the visitor is to leaving: 0 to 1. */
  private pulled = 0;
  private lastZoom = 0;
  /** When zooming out reached the limit, or 0. */
  private limitSince = 0;
  private limitHolds = true;

  /** Keeps the camera out of whatever it might pass through. */
  constructor(private readonly keepClear: (position: THREE.Vector3) => void) {}

  get distance() {
    return this.current.radius;
  }

  /** Whether zooming out has reached its limit, and how close that is to leaving. */
  get edge() {
    return { reached: this.limitSince !== 0, pulled: this.pulled };
  }

