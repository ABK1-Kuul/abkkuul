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

