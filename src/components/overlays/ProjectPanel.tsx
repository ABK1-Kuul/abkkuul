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
