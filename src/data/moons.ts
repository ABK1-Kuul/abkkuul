import { projects } from "./projects.ts";
import type { SkillId } from "./skills.ts";

/** Object ID of the moon that stands for a project's skill. */
export const moonId = (projectId: string, index: number) => `${projectId}/${index}`;

/** The projects that use a skill, in orbit order, each with its moon. */
export const projectsUsing = (skillId: SkillId) =>
  projects.flatMap((project) => {
    const index = project.skills.indexOf(skillId);
    return index < 0 ? [] : [{ project, moon: moonId(project.id, index) }];
  });
