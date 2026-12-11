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

  setHeight(height: number) {
    this.height = height;
  }

  /** Starts from a guided shot's direction. */
  begin(base: ShotSource, limits: ExploreLimits, shot: CameraShot) {
    this.base = base;
    this.limits = limits;
    base(shot);
    this.roll = shot.roll;
    this.fov = shot.fov;
    this.home.setFromVector3(this.offset.subVectors(shot.position, shot.target));
    this.home.radius = limits.start;
    this.home.phi = clamp(this.home.phi, limits.minPolar, limits.maxPolar);
    this.goal.copy(this.home);
    this.current.copy(this.home);
    this.letGoOfLimit();
    this.grab();
  }

  /** Turns the view, in radians to the right and down. */
  look(right: number, down: number) {
    // The opening view is upside down, so turn the drag to match the screen.
    const cos = Math.cos(this.roll);
    const sin = Math.sin(this.roll);
    this.goal.theta -= right * cos - down * sin;
    this.tilt(-(right * sin + down * cos));
  }

  /** Turns the view by a drag in pixels. Surfaces stay under the pointer. */
  drag(right: number, down: number) {
    const turn = this.radiansPerPixel;
    this.look(right * turn, down * turn);
  }

  /** Stops a glide. */
  grab() {
    this.glide.theta = 0;
    this.glide.phi = 0;
  }

  /** Lets go while moving, in pixels per second. */
  release(right: number, down: number) {
    const turn = this.radiansPerPixel;
    const cos = Math.cos(this.roll);
    const sin = Math.sin(this.roll);
    const limit = (speed: number) => clamp(speed * turn, -MAX_GLIDE, MAX_GLIDE);
    this.glide.theta = -limit(right * cos - down * sin);
    this.glide.phi = -limit(right * sin + down * cos);
  }

  /**
   * Multiplies the distance. Returns true when the visitor pulls away past the
   * limit. The gesture that reaches the limit stops there, so that it can be
   * seen from; the next one pulls.
   */
  zoom(factor: number) {
    const { goal, limits } = this;
    const now = performance.now();
    const fresh = now - this.lastZoom > GESTURE_GAP_MS;
    this.lastZoom = now;
    const beyond = goal.radius >= limits.max && factor > 1;
    const before = goal.radius <= limits.min && factor < 1;
    goal.radius *= beyond || before ? factor ** RESISTANCE : factor;
    goal.radius = clamp(goal.radius, limits.min * 0.9, limits.max * 1.12);

    if (goal.radius < limits.max) {
      this.letGoOfLimit();
    } else if (!beyond) {
      this.limitSince ||= now;
    } else {
      this.limitSince ||= now;
      if (fresh || now - this.limitSince > HOLD_MS) this.limitHolds = false;
      if (!this.limitHolds) this.pulled = Math.min(1, this.pulled + Math.log(factor) / LEAVE_PULL);
    }
    return this.pulled === 1;
  }

  private letGoOfLimit() {
    this.pulled = 0;
    this.limitSince = 0;
    this.limitHolds = true;
  }

  /** Moves at once, for motion that is not the visitor's. */
  setDistance(distance: number) {
    this.goal.radius = distance;
    this.current.radius = distance;
  }

  recenter() {
    this.grab();
    this.letGoOfLimit();
    // Take the short way around.
    const turns = Math.round((this.goal.theta - this.home.theta) / (2 * Math.PI));
    this.goal.copy(this.home);
    this.goal.theta += turns * 2 * Math.PI;
  }

  update(delta: number) {
    const { goal, current, limits, glide } = this;
    if (performance.now() - this.lastZoom > PULL_WAIT_MS) {
      this.pulled = Math.max(0, this.pulled - PULL_FADE * delta);
    }
    const phi = clamp(goal.phi, limits.minPolar, limits.maxPolar);
    const radius = clamp(goal.radius, limits.min, limits.max);
    if (delta === 0) {
      goal.phi = phi;
      goal.radius = radius;
      current.copy(goal);
      return;
    }
    goal.theta += glide.theta * delta;
    if (glide.phi !== 0) this.tilt(glide.phi * delta);
    const slowing = Math.exp(-GLIDE_DECAY * delta);
    glide.theta *= slowing;
    glide.phi *= slowing;
    if (goal.phi !== phi) goal.phi = damp(goal.phi, phi, RETURN_RATE, delta);
    if (goal.radius !== radius) goal.radius = damp(goal.radius, radius, RETURN_RATE, delta);

    current.theta = damp(current.theta, goal.theta, 18, delta);
    current.phi = damp(current.phi, goal.phi, 18, delta);
    current.radius = damp(current.radius, goal.radius, 7, delta);
  }

  readonly shot: ShotSource = (shot) => {
    // The base shot supplies the target, which may be a moving planet.
    this.base(shot);
    shot.position.copy(shot.target).add(this.offset.setFromSpherical(this.current));
    this.keepClear(shot.position);
    shot.offsetX = 0;
    shot.offsetY = 0;
    shot.drift = 0;
    shot.lean = 0;
    // The distance already allows for the shape of the screen.
    shot.stepBack = 0;
  };

  private get radiansPerPixel() {
    const { surface } = this.limits;
    if (surface === 0) return OPEN_TURN;
    const pixelsPerRadian = this.height / 2 / Math.tan(THREE.MathUtils.degToRad(this.fov / 2));
    const turn = (this.current.radius - surface) / (surface * pixelsPerRadian);
    return Math.min(turn, OPEN_TURN * 2);
  }

  /** Tips the view, with growing resistance past a limit. */
  private tilt(amount: number) {
    const { goal, limits } = this;
    const outside =
      (goal.phi <= limits.minPolar && amount < 0) || (goal.phi >= limits.maxPolar && amount > 0);
    // Never over the top, where up would become down.
    goal.phi = clamp(goal.phi + amount * (outside ? RESISTANCE : 1), 0.01, Math.PI - 0.01);
  }
}
