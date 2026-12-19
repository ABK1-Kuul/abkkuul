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
        const { id, name, organization, status, tagline, highlight } = project;
        return (
          <article
            key={id}
            id={projectStop(id)}
            className="chapter"
            data-stop={projectStop(id)}
            data-view={`object:${id}`}
            aria-labelledby={`${projectStop(id)}-title`}
          >
            <div className="panel">
              <header>
                <p className="meta">{[organization, status].filter(Boolean).join(" · ")}</p>
                <h3 id={`${projectStop(id)}-title`} className="stop-name">
                  {name}
                </h3>
                <p className="tagline">{tagline}</p>
              </header>
              {highlight ? (
                <p className="highlight">
                  {highlight.figure ? <strong>{highlight.figure}</strong> : null}{" "}
                  <span>{highlight.text}</span>
                </p>
              ) : null}
              <div>
                <h4 className="meta">Skills, shown as moons</h4>
                <ProjectSkills project={project} />
              </div>
              <a className="pill" href={`#${projectPanel(id)}`}>
                Open {name}
              </a>
            </div>
          </article>
        );
      })}
    </section>
  );
}
