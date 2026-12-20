import { JourneyProgress } from "@/components/navigation/JourneyProgress";
import { ChapterNavigation } from "@/components/navigation/ChapterNavigation";
import { DiscoveryPanels } from "@/components/overlays/DiscoveryPanels";
import { ContactSection } from "@/components/sections/ContactSection";
import { ExperienceSection } from "@/components/sections/ExperienceSection";
import { ProfileSection } from "@/components/sections/ProfileSection";
import { ProjectsSection } from "@/components/sections/ProjectsSection";
import { EXPLORE_SLOT, INTRO_EXPLORE_SLOT } from "@/data/anchors";
import { profile } from "@/data/profile";
import { ExperienceCanvas } from "@/experience/ExperienceCanvas";
import { MouseCue, SwipeCue } from "@/experience/ExploreIcons";

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <ExperienceCanvas />
      <header className="site-header">
        <a className="brand" href="#intro">
          {profile.brand}
        </a>
        <ChapterNavigation />
        <div id={EXPLORE_SLOT} />
      </header>
      <JourneyProgress />
      <main id="main" tabIndex={-1}>
        <section
          id="intro"
          className="chapter chapter-intro"
          data-view="blackhole"
          data-stop="intro"
          aria-labelledby="intro-title"
        >
          <h1 id="intro-title">{profile.name}</h1>
          <p className="role">{profile.role}</p>
          <p className="headline">{profile.headline}</p>
          <div className="intro-actions">
            <a className="pill pill-primary" href="#projects">
              See my work
            </a>
            <div id={INTRO_EXPLORE_SLOT} />
          </div>
          <a className="scroll-cue" href="#profile">
            <MouseCue />
            <SwipeCue />
            <span className="for-pointer">Scroll to begin</span>
            <span className="for-touch">Swipe up to begin</span>
          </a>
        </section>
        <ProfileSection />
        <ProjectsSection />
        <ExperienceSection />
        <ContactSection />
        <DiscoveryPanels />
      </main>
    </>
  );
}
