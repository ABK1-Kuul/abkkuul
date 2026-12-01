import * as THREE from "three";
import { compileMaterials } from "@/engine/shared";
import type GeodesicView from "./upstream/GeodesicView";

/**
 * Changes to the upstream ray tracer, as [find, replace]. It stays unmodified
 * on disk. With `uInfall` and `uThermal` at 0 it draws the same image as before.
 */
const PATCHES: readonly [string, string][] = [
  // What a falling observer sees. See freefall.ts for the physics.
  [
    "uniform float uSpinA; ",
    "uniform float uInfall;\nuniform float uThermal;\nfloat rayEnergy;\nfloat raySpin;\nuniform float uSpinA; ",
  ],
  // The gas glows as hot matter does. Shifted thermal light is still thermal
  // light, only hotter or cooler, so one temperature gives color and strength.
  [
    "vec4 discSample(vec3 point, vec3 photonDirection) {",
    `/** Planck's law for red, green and blue, where 6500 K is white. */
vec3 thermal(float kelvin) {
  const vec3 k = 14388.0 / vec3(0.61, 0.55, 0.465);
  return (exp(k / 6500.0) - 1.0) / (exp(min(k / max(kelvin, 400.0), 60.0)) - 1.0);
}

