import { profile } from "@/data/profile";

export function ContactSection() {
  return (
    <section
      id="contact"
      className="chapter"
      data-view="overview"
      data-stop="contact"
      aria-labelledby="contact-title"
    >
      <div className="panel">
        <h2 id="contact-title">Contact</h2>
        <p className="invitation">Tell me about the problem you are trying to solve.</p>
        <a className="pill pill-primary" href={`mailto:${profile.email}`}>
          Email me
        </a>
        <dl className="facts">
          <div>
            <dt>Email</dt>
            <dd>
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </dd>
          </div>
          <div>
            <dt>Phone</dt>
            <dd>
              <a href={`tel:${profile.phone.replaceAll(" ", "")}`}>{profile.phone}</a>
            </dd>
          </div>
          {profile.links.map(({ label, href }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                <a href={href}>{href.replace("https://", "")}</a>
              </dd>
            </div>
          ))}
          <div>
            <dt>Location</dt>
            <dd>{profile.location}</dd>
          </div>
        </dl>
        <p className="credits">
          3D scenes adapted from{" "}
          <a href="https://github.com/ibra-kdbra/black-hole">black-hole</a> by ibra-kdbra and{" "}
          <a href="https://github.com/KyleGough/solar-system">solar-system</a> by Kyle Gough.
          Satellite models: <a href="https://github.com/nasa/NASA-3D-Resources">NASA</a>.
        </p>
      </div>
    </section>
  );
}
