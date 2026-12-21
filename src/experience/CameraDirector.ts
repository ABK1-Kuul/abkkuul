import * as THREE from "three";

/** Where the camera stands and how the subject is framed. */
export interface CameraShot {
  position: THREE.Vector3;
  target: THREE.Vector3;
  /** Tilt around the viewing direction, in radians. */
  roll: number;
  /** Vertical field of view in degrees. */
  fov: number;
  /** On wide screens, moves the subject right by this fraction of the width. */
  offsetX: number;
  /** On tall screens, moves the subject up by this fraction of the height. */
  offsetY: number;
  /** Size of the slow handheld drift, in scene units. */
  drift: number;
  /** How far to step back on tall screens: 1 is fully, 0 not at all. */
  stepBack: number;
  /** How much the camera follows small scroll movements, from 0 to 1. */
  lean: number;
}

export const createShot = (): CameraShot => ({
  position: new THREE.Vector3(),
  target: new THREE.Vector3(),
  roll: 0,
  fov: 35,
  offsetX: 0,
  offsetY: 0,
  drift: 0,
  stepBack: 1,
  lean: 0,
});

/** Fills in a shot. Called every frame, so it can follow a moving subject. */
export type ShotSource = (shot: CameraShot) => void;

/**
 * The upstream black-hole "overview" viewpoint, seen from below the disc and
 * turned upside down. That puts the bright, approaching side of the disc on the
 * right, away from the intro text.
 */
export const openingShot: ShotSource = (shot) => {
  shot.target.set(0, 0, 0);
  shot.position.setFromSphericalCoords(10.5, Math.PI - 1.28, 0);
  shot.roll = Math.PI - 0.2;
  shot.fov = 35;
  shot.offsetX = 0.2;
  shot.offsetY = 0.16;
  shot.drift = 0.1;
  shot.stepBack = 1;
  shot.lean = 1;
};

/** How far scrolling through a whole stop turns the camera, in radians. */
const LEAN_TURN = 0.24;
/** Furthest the visitor can tip a guided view up or down, in radians. */
const MAX_TIP = 0.5;
/** How much closer scrolling through a whole stop brings the camera. */
const LEAN_APPROACH = 0.16;
const UP = new THREE.Vector3(0, 1, 0);

/** Long flights arc upward, to pass over planets and rings in the way. */
const ARC = 0.16;

const bearing = (v: THREE.Vector3) => Math.atan2(v.x, v.z);

/** The angle equivalent to `angle` that is closest to `reference`. */
const nearestAngle = (angle: number, reference: number) =>
  angle - Math.round((angle - reference) / (2 * Math.PI)) * 2 * Math.PI;

/** Moves around the vertical axis through the star, not straight across it. */
function swing(from: THREE.Vector3, to: THREE.Vector3, turn: number, t: number, out: THREE.Vector3) {
  const start = Math.hypot(from.x, from.z);
  const end = Math.hypot(to.x, to.z);
  // A point on the axis has no bearing, so it takes the other end's.
  const angle = start < 0.01 ? bearing(to) - turn * (1 - t) : bearing(from) + turn * t;
  const radius = THREE.MathUtils.lerp(start, end, t);
  const y = THREE.MathUtils.lerp(from.y, to.y, t);
  out.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
}

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** The only code that moves the camera. */
export class CameraDirector {
  readonly camera = new THREE.PerspectiveCamera(35, 1, 0.1, 1000);
  private source: ShotSource = openingShot;
  private readonly shot = createShot();
  private lean = 0;
  private leanGoal = 0;
  /** The visitor's own turn of a guided view, in radians. */
  private readonly turn = { right: 0, down: 0 };
  private readonly turnGoal = { right: 0, down: 0 };
  private readonly side = new THREE.Vector3();
  private width = 1;
  private height = 1;
  private flight: {
    progress: number;
    duration: number;
    distance: number;
    /** Angle to travel around the star. Updated as the destination moves. */
    turn: number;
  } | null = null;
  private readonly startPosition = new THREE.Vector3();
  private readonly startAim = new THREE.Vector3();
  /** The point the camera is looking at. */
  private readonly aim = new THREE.Vector3();
  private start = { roll: 0, fov: 35, offsetX: 0, offsetY: 0 };
  private lens = { roll: 0, fov: 35, offsetX: 0, offsetY: 0 };

  setSize(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  /**
   * Scroll position within the current stop, from -0.5 (its start) to 0.5. The
   * camera eases after it, so scrolling always moves the view a little.
   */
  setLean(lean: number) {
    this.leanGoal = THREE.MathUtils.clamp(lean, -0.5, 0.5);
  }

  /** Turns the current view around its subject, as a hand turns a globe. */
  turnBy(right: number, down: number) {
    this.turnGoal.right += right;
    this.turnGoal.down = THREE.MathUtils.clamp(this.turnGoal.down + down, -MAX_TIP, MAX_TIP);
  }

  /** Eases back to the view as composed. */
  resetTurn() {
    this.turnGoal.right = 0;
    this.turnGoal.down = 0;
  }

  /** Switches immediately. */
  cutTo(source: ShotSource) {
    this.source = source;
    this.flight = null;
  }

  /** Flies from wherever the camera is now, even in the middle of a flight. */
  flyTo(source: ShotSource) {
    const { camera } = this;
    this.source = source;
    this.startPosition.copy(camera.position);
    this.startAim.copy(this.aim);
    this.start = { ...this.lens };

    // Measure the trip, then step back: the next update starts the flight.
    this.place();
    const distance = this.startPosition.distanceTo(camera.position);
    const turn = nearestAngle(bearing(camera.position) - bearing(this.startPosition), 0);
    camera.position.copy(this.startPosition);
    this.aim.copy(this.startAim);
    this.lens = { ...this.start };

    const duration = THREE.MathUtils.clamp(
      0.9 + Math.max(distance * 0.06, Math.abs(turn) * 0.65),
      1.2,
      2.8,
    );
    this.flight = { progress: 0, duration, distance, turn };
  }

  update(elapsed: number, delta: number) {
    const { camera, shot, flight } = this;
    const settle = (from: number, to: number, rate: number) =>
      delta === 0 ? to : THREE.MathUtils.damp(from, to, rate, delta);
    this.lean = settle(this.lean, this.leanGoal, 3.5);
    this.turn.right = settle(this.turn.right, this.turnGoal.right, 10);
    this.turn.down = settle(this.turn.down, this.turnGoal.down, 10);
    this.place();

    if (flight) {
      flight.progress = Math.min(1, flight.progress + delta / flight.duration);
      const t = ease(flight.progress);
      const { startPosition, startAim } = this;
      flight.turn = nearestAngle(bearing(camera.position) - bearing(startPosition), flight.turn);
      // The aim turns the same way as the camera, so the view stays steady.
      const onAxis = Math.min(startAim.length(), shot.target.length()) < 0.01;
      const aimTurn = onAxis
        ? 0
        : nearestAngle(bearing(shot.target) - bearing(startAim), flight.turn);
      swing(startPosition, camera.position, flight.turn, t, camera.position);
      camera.position.y += Math.sin(Math.PI * t) * flight.distance * ARC;
      swing(startAim, shot.target, aimTurn, t, this.aim);
      this.lens.roll = THREE.MathUtils.lerp(this.start.roll, shot.roll, t);
      this.lens.fov = THREE.MathUtils.lerp(this.start.fov, shot.fov, t);
      this.lens.offsetX = THREE.MathUtils.lerp(this.start.offsetX, shot.offsetX, t);
      this.lens.offsetY = THREE.MathUtils.lerp(this.start.offsetY, shot.offsetY, t);
      if (flight.progress === 1) this.flight = null;
    }

    camera.lookAt(this.aim);
    camera.rotateZ(this.lens.roll);

    // Slow handheld drift, from the upstream camera rig.
    const t = elapsed * 0.2;
    camera.position.x += shot.drift * Math.sin(t) * Math.sin(t * 2.1) * Math.sin(t * 4.3);
    camera.position.y += shot.drift * Math.sin(t * 1.23) * Math.sin(t * 4.56) * Math.sin(t * 7.89);
    camera.position.z += shot.drift * Math.sin(t * 3.45) * Math.sin(t * 6.78) * Math.sin(t * 9.01);

    this.applyLens();
    camera.updateMatrixWorld();
  }

  /** Puts the camera exactly where the current shot wants it. */
  private place() {
    const { camera, shot } = this;
    this.source(shot);
    // Tall screens see less width, so step back to keep the subject in frame.
    const tall = THREE.MathUtils.clamp(this.height / this.width, 1, 1.8);
    const stepBack = THREE.MathUtils.lerp(1, tall, shot.stepBack);
    camera.position
      .subVectors(shot.position, shot.target)
      .multiplyScalar(stepBack * (1 - this.lean * shot.lean * LEAN_APPROACH))
      .applyAxisAngle(UP, this.lean * shot.lean * LEAN_TURN - this.turn.right);
    if (this.turn.down !== 0) {
      this.side.crossVectors(UP, camera.position).normalize();
      camera.position.applyAxisAngle(this.side, this.turn.down);
    }
    camera.position.add(shot.target);
    this.aim.copy(shot.target);
    this.lens.roll = shot.roll;
    this.lens.fov = shot.fov;
    this.lens.offsetX = shot.offsetX;
    this.lens.offsetY = shot.offsetY;
  }

  private applyLens() {
    const { camera, width, height, lens } = this;
    const wide = width > height;
    const x = wide ? -lens.offsetX * width : 0;
    const y = wide ? 0 : lens.offsetY * height;
    camera.fov = lens.fov;
    camera.aspect = width / height;
    camera.setViewOffset(width, height, x, y, width, height);
    camera.updateProjectionMatrix();
  }
}
