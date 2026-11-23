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

