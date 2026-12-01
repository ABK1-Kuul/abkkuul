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
