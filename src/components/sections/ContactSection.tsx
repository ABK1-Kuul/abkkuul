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
