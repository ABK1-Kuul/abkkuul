import { experience } from "@/data/experience";
import { projects } from "@/data/projects";
import { skills } from "@/data/skills";
import { MissionPanel } from "./MissionPanel";
import { PanelController } from "./PanelController";
import { ProfilePanel } from "./ProfilePanel";
import { ProjectPanel } from "./ProjectPanel";
import { SkillPanel } from "./SkillPanel";

/** Without JavaScript, dialogs can't open, so show them in the page instead. */
const NO_SCRIPT_STYLE = `
.discovery { display: block; position: static; width: auto; max-height: none; padding: 1rem var(--gutter); }
.discovery-close { display: none; }
`;

/** Every panel is in the HTML from the start; opening one only reveals it. */
export function DiscoveryPanels() {
  return (
    <div>
      <noscript>
        <style>{NO_SCRIPT_STYLE}</style>
      </noscript>
      <PanelController />
      <ProfilePanel />
      {projects.map((project) => (
        <ProjectPanel key={project.id} project={project} />
      ))}
      {skills.map((skill) => (
        <SkillPanel key={skill.id} skill={skill} />
      ))}
      {experience.map((job) => (
        <MissionPanel key={job.id} job={job} />
      ))}
    </div>
  );
}
