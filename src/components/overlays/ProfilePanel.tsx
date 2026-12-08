import { PROFILE_PANEL } from "@/data/anchors";
import { profile } from "@/data/profile";
import { DiscoveryPanel } from "./DiscoveryPanel";

export function ProfilePanel() {
  return (
    <DiscoveryPanel id={PROFILE_PANEL} focus="star" home="#profile">
      <header>
        <p className="meta">{profile.role}</p>
        <h2 id={`${PROFILE_PANEL}-title`}>{profile.name}</h2>
      </header>
      <h3>Skills</h3>
      <dl className="facts">
        {profile.skills.map(({ group, items }) => (
          <div key={group}>
            <dt>{group}</dt>
            <dd>{items.join(", ")}</dd>
          </div>
        ))}
      </dl>
      <h3>Education</h3>
      <ul className="facts">
        {profile.education.map(({ school, study, period, note }) => (
          <li key={school}>
            <p className="meta">{period}</p>
            <p>{study}</p>
            <p>{school}</p>
            <p>{note}</p>
          </li>
        ))}
      </ul>
      <dl className="facts">
        <div>
          <dt>Talks</dt>
          <dd>{profile.talks.join(", ")}</dd>
        </div>
        <div>
          <dt>Spoken languages</dt>
          <dd>{profile.languages.join(", ")}</dd>
        </div>
      </dl>
    </DiscoveryPanel>
  );
}
