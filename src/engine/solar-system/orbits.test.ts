import assert from "node:assert/strict";
import { test } from "node:test";
import { projectsUsing } from "../../data/moons.ts";
import { experience } from "../../data/experience.ts";
import { projects } from "../../data/projects.ts";
import {
  createOrbit,
  eccentricAnomaly,
  moonDistance,
  moonPeriod,
  moonSize,
  pointOnOrbit,
  positionAt,
  reach,
  SATELLITE_DISTANCE,
  SATELLITE_SPAN,
  satelliteAt,
} from "./orbits.ts";

const planets = projects.map(({ id, planet, skills }, index) => {
  const ringed = planet.ring !== undefined;
  const sizes = skills.map((skill) => moonSize(projectsUsing(skill).length));
  return {
    id,
    ringed,
    sizes,
    radius: planet.radius,
    orbit: createOrbit(planet.orbit, index),
    reach: reach(planet.radius, sizes, ringed),
  };
});
const length = ({ x, y, z }: { x: number; y: number; z: number }) => Math.hypot(x, y, z);

test("periods follow Kepler's third law", () => {
  const constants = planets.map(({ orbit }) => orbit.period ** 2 / orbit.distance ** 3);
  for (const value of constants) assert.ok(Math.abs(value / constants[0] - 1) < 1e-9);
  assert.ok(Math.abs(moonPeriod(2) / moonPeriod(0) - (1.15 ** 2) ** 1.5) < 1e-9);
});

test("orbits close, and stay between their nearest and farthest points", () => {
  for (const { orbit } of planets) {
    const before = positionAt(orbit, 0);
    const after = positionAt(orbit, orbit.period);
    assert.ok(Math.hypot(before.x - after.x, before.y - after.y, before.z - after.z) < 1e-6);
    for (let i = 0; i < 200; i++) {
      const distance = length(positionAt(orbit, (i / 200) * orbit.period));
      assert.ok(distance > orbit.distance * (1 - orbit.eccentricity) - 1e-6);
      assert.ok(distance < orbit.distance * (1 + orbit.eccentricity) + 1e-6);
    }
  }
});

test("equal times sweep equal areas", () => {
  for (const { orbit } of planets) {
    const sweep = (from: number) => {
      const step = orbit.period / 2000;
      const a = pointOnOrbit(orbit, eccentricAnomaly(orbit, from));
      const b = pointOnOrbit(orbit, eccentricAnomaly(orbit, from + step));
      return Math.abs(a.radius * b.radius * Math.sin(b.angle - a.angle));
    };
    for (let i = 1; i < 12; i++) {
      assert.ok(Math.abs(sweep((i / 12) * orbit.period) / sweep(0) - 1) < 1e-3);
    }
  }
});

test("no planet's moons can ever touch a neighbor", () => {
  const closest = planets.slice(1).map(() => Infinity);
  for (let time = 0; time < 12 * 3600; time += 2) {
    const positions = planets.map(({ orbit }) => positionAt(orbit, time));
    for (let i = 0; i < closest.length; i++) {
      const a = positions[i];
      const b = positions[i + 1];
      closest[i] = Math.min(closest[i], Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
    }
  }
  closest.forEach((distance, i) => {
    const inner = planets[i];
    const outer = planets[i + 1];
    const needed = Math.max(inner.reach + outer.radius, outer.reach + inner.radius);
    assert.ok(distance > needed, `${inner.id} and ${outer.id}: ${distance} is under ${needed}`);
  });
});

