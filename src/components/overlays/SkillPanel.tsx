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
