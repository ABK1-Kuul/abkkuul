import { ProjectSkills } from "@/components/ProjectSkills";
import { missionPanel, projectPanel } from "@/data/anchors";
import { experience } from "@/data/experience";
import { projects } from "@/data/projects";
import type { Project } from "@/types/portfolio";
import { DiscoveryPanel } from "./DiscoveryPanel";

export function ProjectPanel({ project }: { project: Project }) {
  const id = projectPanel(project.id);
  const index = projects.indexOf(project);
  const previous = projects[index - 1];
  const next = projects[index + 1];
  const jobs = experience.filter(({ projectIds }) => projectIds.includes(project.id));

  return (
    <DiscoveryPanel id={id} focus={project.id} home="#projects">
      <header>
        <p className="meta">
          {[project.organization, project.status].filter(Boolean).join(" · ")}
        </p>
        <h2 id={`${id}-title`}>{project.name}</h2>
        <p className="tagline">{project.tagline}</p>
      </header>
      <dl className="facts">
        {project.client ? (
          <div>
            <dt>Client</dt>
            <dd>{project.client}</dd>
          </div>
        ) : null}
        <div>
          <dt>Problem</dt>
          <dd>{project.problem}</dd>
        </div>
        <div>
          <dt>What I did</dt>
          <dd>{project.contribution}</dd>
        </div>
      </dl>
      {project.outcomes.length > 0 ? (
        <div>
          <h3 className="meta">Results</h3>
          <ul className="bullets">
            {project.outcomes.map((outcome) => (
              <li key={outcome}>{outcome}</li>
            ))}
          </ul>
        </div>
      ) : null}
