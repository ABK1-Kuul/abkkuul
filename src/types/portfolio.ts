import type { SkillId } from "@/data/skills";
import type { PlanetAppearance } from "./celestial";

export interface Link {
  label: string;
  href: string;
}

export interface Profile {
  name: string;
  brand: string;
  role: string;
  headline: string;
  introduction: string;
  location: string;
  email: string;
  phone: string;
  links: readonly Link[];
  skills: readonly { group: string; items: readonly string[] }[];
  education: readonly { school: string; study: string; period: string; note: string }[];
  talks: readonly string[];
  languages: readonly string[];
}

export interface Project {
  id: string;
  name: string;
  tagline: string;
  organization: string;
  client?: string;
  status?: string;
  problem: string;
  contribution: string;
  outcomes: readonly string[];
  /**
   * The strongest fact, shown before the panel is opened. It must repeat what
   * the problem or the outcomes already say. Leave it out if there is none.
   */
  highlight?: { figure?: string; text: string };
  /** Each skill is drawn as a moon. */
  skills: readonly SkillId[];
  planet: PlanetAppearance;
}

export interface Job {
  /** Starts with "mission-", so it can never match a project. */
  id: string;
  organization: string;
  role: string;
  period: string;
  summary: string;
  points: readonly string[];
  projectIds: readonly string[];
}
