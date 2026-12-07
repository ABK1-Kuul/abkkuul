import { skillPlace } from "@/data/anchors";
import { moonId } from "@/data/moons";
import { skillById } from "@/data/skills";
import type { Project } from "@/types/portfolio";

/** A project's skills. Each points out its moon, and opens its card there. */
export function ProjectSkills({ project }: { project: Project }) {
  return (
    <ul className="skill-links">
      {project.skills.map((skill, index) => (
        <li key={skill}>
          <a href={`#${skillPlace(skill, project.id)}`} data-highlight={moonId(project.id, index)}>
            {skillById(skill).name}
          </a>
        </li>
      ))}
    </ul>
  );
}
