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

