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

