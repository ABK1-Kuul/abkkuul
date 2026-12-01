/**
 * Free fall into a Schwarzschild black hole, from rest far away. Distances are
 * in Schwarzschild radii (the horizon is at 1), speeds are fractions of light
 * speed, and times are in Schwarzschild radii per light speed.
 *
 * This uses the river model (Hamilton & Lisle, arXiv:gr-qc/0411060), an exact
 * description of the hole: space itself flows inward at the Newtonian escape
 * speed, and reaches light speed at the horizon.
 */

/** Inside this distance nothing can orbit: the innermost stable orbit. */
export const LAST_STABLE_ORBIT = 3;
export const HORIZON = 1;

/** Speed of the fall. Above 1 inside the horizon, where space outruns light. */
export const infallSpeed = (radius: number) => Math.sqrt(1 / radius);

/** Where a falling observer is after some of their own time. */
export const fallFor = (radius: number, time: number) =>
  Math.max(radius ** 1.5 - 1.5 * time, 0) ** (2 / 3);

/**
 * Direction of a light ray traced back from a falling observer, in flat map
 * coordinates: the direction they look in, carried along by the river. Both
 * parts are in their own frame, with `outward` the cosine of the angle between
 * the view and straight up, away from the hole.
 */
export const traceDirection = (radius: number, outward: number) => ({
  radial: outward + infallSpeed(radius),
  across: Math.sqrt(1 - outward ** 2),
  /** Energy the light had far away, relative to what the observer sees. */
  energy: 1 + infallSpeed(radius) * outward,
});

/** A visitor who holds their distance is not falling yet, so ease into it. */
const LET_GO_FROM = 13.2;

/** The speed shown to the visitor: none far away, the true one near the hole. */
export function shownSpeed(radius: number) {
  const t = Math.min(Math.max((LET_GO_FROM - radius) / (LET_GO_FROM - LAST_STABLE_ORBIT), 0), 1);
  return infallSpeed(radius) * t * t * (3 - 2 * t);
}

/** Light passing closer to the hole than this is captured. */
const CAPTURE = Math.sqrt(27) / 2;

/** Half the angle the shadow covers, in radians, at a distance and fall speed. */
export function shadowAngle(radius: number, speed: number) {
  const drift = Math.atan2(CAPTURE * speed, radius);
  const edge = Math.asin(Math.min(1, CAPTURE / Math.hypot(radius, CAPTURE * speed)));
  // Inside the orbit of light, the edge is made of rays that head outward.
  return radius > 1.5 ? edge - drift : Math.PI - edge - drift;
}

const WIDEST = (140 * Math.PI) / 180;
/** Size of the shadow where the lens begins to widen, and at the horizon. */
const WIDENS_AT = 0.6;
const AT_HORIZON = 1.4;

/**
 * The lens for the fall, as a vertical angle in radians. It widens to keep the
 * surroundings in view, but slowly enough that the shadow always grows on
 * screen. Widening any faster looks like moving away.
 *
 * `fit` is half the narrower side of the screen, relative to half its height.
 */
export function fallLens(radius: number, fit: number, lens: number) {
  const ordinary = Math.tan(lens / 2);
  const begin = CAPTURE / Math.sin(Math.atan(WIDENS_AT * fit * ordinary));
  if (radius >= begin) return lens;
  const progress = Math.log(begin / radius) / Math.log(begin);
  const size = fit * (WIDENS_AT + (AT_HORIZON - WIDENS_AT) * progress);
  const angle = Math.min(shadowAngle(radius, shownSpeed(radius)), Math.PI / 2 - 1e-3);
  return Math.min(2 * Math.atan(Math.tan(angle) / size), WIDEST);
}
