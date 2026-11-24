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

/** Every skill a project uses, named once. Projects refer to them by ID. */
export const skills = [
  { id: "typescript", name: "TypeScript", family: "languages" },
  { id: "react", name: "React", family: "languages" },
  { id: "react-native", name: "React Native", family: "languages" },
  { id: "electron", name: "Electron", family: "languages" },
  { id: "php", name: "PHP", family: "languages" },
  { id: "python", name: "Python", family: "languages" },
  { id: "postgresql", name: "PostgreSQL", family: "data" },
  { id: "mysql", name: "MySQL", family: "data" },
  { id: "sqlite", name: "SQLite", family: "data" },
  { id: "windows-server", name: "Windows Server", family: "infrastructure" },
