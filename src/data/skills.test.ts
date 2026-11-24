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
});

test("shared skills list exactly the projects that use them", () => {
  const shared = skills
    .map(({ id }) => [id, projectsUsing(id).map(({ project }) => project.id)] as const)
    .filter(([, used]) => used.length > 1);
  assert.deepEqual(Object.fromEntries(shared), {
    "react-native": ["tankua", "mescott"],
    php: ["sinq-health", "ehtda"],
    postgresql: ["mescott", "ecwc", "redfox"],
    sqlite: ["sinq-authoring-tool", "ecwc"],
    "windows-server": ["sinq-health", "ecwc"],
  });
});

test("page fragments for skills are unique", () => {
  const ids = skills.flatMap(({ id }) => [
    skillPanel(id),
    ...projectsUsing(id).map(({ project }) => skillPlace(id, project.id)),
  ]);
  assert.equal(new Set(ids).size, ids.length);
});
