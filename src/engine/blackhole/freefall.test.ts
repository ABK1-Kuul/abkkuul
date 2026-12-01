import assert from "node:assert/strict";
import { test } from "node:test";
import {
  fallFor,
  fallLens,
  infallSpeed,
  shadowAngle,
  shownSpeed,
  traceDirection,
} from "./freefall.ts";

const close = (a: number, b: number, error: number, name = "") =>
  assert.ok(Math.abs(a - b) < error, `${name} ${a} is not ${b}`);

/** Follows one ray with the equation the shader uses. Returns whether it escapes. */
function escapes(radius: number, outward: number) {
  const { radial, across, energy } = traceDirection(radius, outward);
  if (energy <= 0) return false;
  let [x, y, vx, vy] = [radius, 0, radial, across];
  const h2 = (radius * across) ** 2;
  for (let i = 0; i < 200000; i++) {
    const r = Math.hypot(x, y);
    if (r > 200) return true;
    if (r < 1 && x * vx + y * vy < 0) return false;
    const step = (r * 0.002) / Math.hypot(vx, vy);
    const pull = (-1.5 * h2) / r ** 5;
    vx += pull * x * step;
    vy += pull * y * step;
    x += vx * step;
    y += vy * step;
  }
  return false;
}

/** Half the width of the shadow, in degrees, found by tracing rays. */
function tracedShadow(radius: number) {
  let [dark, light] = [0, 180];
  for (let i = 0; i < 30; i++) {
    const middle = (dark + light) / 2;
    if (escapes(radius, -Math.cos((middle * Math.PI) / 180))) light = middle;
    else dark = middle;
  }
  return dark;
}

test("the fall reaches light speed at the horizon", () => {
  assert.equal(infallSpeed(1), 1);
  close(infallSpeed(4), 0.5, 1e-12);
});

test("falling from the horizon to the center takes 2/3 of a light crossing", () => {
  assert.equal(fallFor(1, 0.67), 0);
  assert.ok(fallFor(1, 0.66) > 0);
  // Speed is distance over time, also in between.
  close((fallFor(3, 0) - fallFor(3, 1e-5)) / 1e-5, infallSpeed(3), 1e-4);
});

test("light keeps the energy that the exact metric gives it", () => {
  for (const radius of [0.3, 0.9, 1.5, 4]) {
    for (const outward of [-0.9, -0.2, 0.4, 1]) {
      const { radial, across, energy } = traceDirection(radius, outward);
      close(radial ** 2 + across ** 2 * (1 - 1 / radius), energy ** 2, 1e-9);
    }
  }
});

test("the shadow matches the exact results", () => {
  // Far away: the critical impact parameter, sqrt(27)/2, over the distance.
  const far = (Math.asin(Math.sqrt(27) / 2 / 100) * 180) / Math.PI;
  close(tracedShadow(100) / far, 1 / (1 + infallSpeed(100)), 0.02, "far");
  // At the horizon a falling observer sees it span 2 * 42 degrees, not the sky.
  const horizon = 180 - (2 * Math.atan(Math.sqrt(27) / 2) * 180) / Math.PI;
  close(horizon, 42.1, 0.05);
  close(tracedShadow(1), horizon, 0.5, "horizon");
  // Near the center it covers half the sky, like landing on a flat plane.
  assert.ok(tracedShadow(0.01) > 75 && tracedShadow(0.01) <= 90);
});

test("the formula for the shadow matches traced rays", () => {
  for (const radius of [20, 6, 3, 1.6, 1.4, 1, 0.5]) {
    const formula = (shadowAngle(radius, infallSpeed(radius)) * 180) / Math.PI;
    // Tracing in steps is up to 0.8 degrees off inside; finer steps approach the formula.
    close(formula, tracedShadow(radius), 1, `at ${radius}`);
  }
});

test("the shadow always grows on screen while moving closer", () => {
  for (const fit of [0.45, 0.75, 1]) {
    let before = 0;
    for (let radius = 45; radius > 0.1; radius *= 0.995) {
      const angle = shadowAngle(radius, shownSpeed(radius));
      const size = Math.tan(angle) / Math.tan(fallLens(radius, fit, (35 * Math.PI) / 180) / 2);
      assert.ok(size > before, `at ${radius.toFixed(2)} on a screen of ${fit}`);
      before = size;
    }
  }
});
