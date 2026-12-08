import { projectPanel, skillPanel, skillPlace } from "@/data/anchors";
import { projectsUsing } from "@/data/moons";
import { skillFamilies, type Skill } from "@/data/skills";
import { DiscoveryPanel } from "./DiscoveryPanel";

/**
 * One card per skill. Each project in the list is a place with its own URL:
 * choosing it moves the view to the same skill's moon there.
 */
export function SkillPanel({ skill }: { skill: Skill }) {
  const id = skillPanel(skill.id);
  const uses = projectsUsing(skill.id);
  return (
    <DiscoveryPanel id={id} focus={uses[0].moon} home="#projects">
      <header>
        <p className="meta">{skillFamilies[skill.family].label}</p>
        <h2 id={`${id}-title`}>{skill.name}</h2>
      </header>
      <div>
        <h3 className="meta">Used in</h3>
        <ul className="places">
          {uses.map(({ project, moon }) => (
            <li key={project.id} id={skillPlace(skill.id, project.id)} data-focus={moon}>
              <a href={`#${skillPlace(skill.id, project.id)}`} data-highlight={project.id}>
                {project.name} <span>{project.tagline}</span>
              </a>
              <a href={`#${projectPanel(project.id)}`} aria-label={`Open ${project.name}`}>
                Open
              </a>
            </li>
          ))}
        </ul>
      </div>
    </DiscoveryPanel>
  );
}
