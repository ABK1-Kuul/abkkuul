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

