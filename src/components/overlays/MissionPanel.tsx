import { missionPanel, projectPanel } from "@/data/anchors";
import { projects } from "@/data/projects";
import type { Job } from "@/types/portfolio";
import { DiscoveryPanel } from "./DiscoveryPanel";

export function MissionPanel({ job }: { job: Job }) {
  const id = missionPanel(job.id);
  return (
    <DiscoveryPanel id={id} focus={job.id} home="#experience">
      <header>
        <p className="meta">{job.period}</p>
        <h2 id={`${id}-title`}>{job.organization}</h2>
        <p className="tagline">{job.role}</p>
      </header>
      <p>{job.summary}</p>
      {job.points.length > 0 ? (
        <ul className="bullets">
          {job.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      ) : null}
      <div>
        <h3 className="meta">Projects</h3>
        <ul className="link-list">
          {projects
            .filter((project) => job.projectIds.includes(project.id))
            .map((project) => (
              <li key={project.id}>
                <a href={`#${projectPanel(project.id)}`}>
                  {project.name} <span>{project.tagline}</span>
                </a>
              </li>
            ))}
        </ul>
      </div>
    </DiscoveryPanel>
  );
}
