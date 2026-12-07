import { ProjectSkills } from "@/components/ProjectSkills";
import { projectPanel } from "@/data/anchors";
import { projectStop } from "@/data/journey";
import { projects } from "@/data/projects";

/** The project index, then one stop per planet. Details are in the panels. */
export function ProjectsSection() {
  return (
    <section id="projects" aria-labelledby="projects-title">
      <div className="chapter" data-view="overview" data-stop="projects">
        <div className="panel">
          <h2 id="projects-title">Projects</h2>
          <p>Each planet is a project, and its moons are the skills behind it.</p>
          <ul className="link-list">
            {projects.map(({ id, name, tagline }) => (
              <li key={id}>
                <a href={`#${projectPanel(id)}`} data-highlight={id}>
                  {name} <span>{tagline}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {projects.map((project) => {
        const { id, name, organization, status, tagline } = project;
        return (
          <article
