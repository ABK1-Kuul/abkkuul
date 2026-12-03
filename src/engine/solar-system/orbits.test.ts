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
