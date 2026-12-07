import { PROFILE_PANEL } from "@/data/anchors";
import { profile } from "@/data/profile";

export function ProfileSection() {
  return (
    <section
      id="profile"
      className="chapter"
      data-view="star"
      data-stop="profile"
      aria-labelledby="profile-title"
    >
      <div className="panel">
        <h2 id="profile-title">Profile</h2>
        <p>{profile.introduction}</p>
        <a className="pill" href={`#${PROFILE_PANEL}`} data-highlight="star">
          Skills and education
        </a>
      </div>
    </section>
  );
}
