import { missionPanel } from "@/data/anchors";
import { experience } from "@/data/experience";

export function ExperienceSection() {
  return (
    <section
      id="experience"
      className="chapter"
      data-view="missions"
      data-stop="experience"
      aria-labelledby="experience-title"
    >
      <div className="panel">
        <h2 id="experience-title">Experience</h2>
        <p>Each satellite is a place I have worked, linked to the projects I built there.</p>
        <ol className="link-list">
          {experience.map(({ id, organization, role, period }) => (
            <li key={id}>
              <a href={`#${missionPanel(id)}`} data-highlight={id}>
                {organization}
                <span>
                  {role}
                  <br />
                  {period}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
