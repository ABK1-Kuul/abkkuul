import assert from "node:assert/strict";
import { test } from "node:test";
import { skillPanel, skillPlace } from "./anchors.ts";
import { projectsUsing } from "./moons.ts";
import { projects } from "./projects.ts";
import { skills } from "./skills.ts";

test("every skill belongs to a project, and is named once", () => {
  assert.equal(new Set(skills.map(({ id }) => id)).size, skills.length);
  assert.equal(new Set(skills.map(({ name }) => name)).size, skills.length);
  for (const { id } of skills) assert.ok(projectsUsing(id).length > 0, id);
});

test("every project's skills exist, with at most four moons", () => {
  const known = new Set<string>(skills.map(({ id }) => id));
  for (const { id, skills: used } of projects) {
    assert.ok(used.length <= 4, id);
    assert.equal(new Set(used).size, used.length, id);
    for (const skill of used) assert.ok(known.has(skill), `${id}: ${skill}`);
  }
