import type { MoonMaterial } from "@/types/celestial";

/** Kinds of skill. Each has its own kind of moon. */
export const skillFamilies = {
  languages: { label: "Languages and frameworks", moon: "rock" },
  data: { label: "Data", moon: "ice" },
  infrastructure: { label: "Infrastructure", moon: "grooved" },
  integrations: { label: "Integrations", moon: "twoFaced" },
  surfaces: { label: "Product surfaces", moon: "haze" },
} as const satisfies Record<string, { label: string; moon: MoonMaterial }>;

interface SkillRecord {
  id: string;
  name: string;
  family: keyof typeof skillFamilies;
}
