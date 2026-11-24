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
  { id: "ubuntu-packaging", name: "Ubuntu packaging", family: "infrastructure" },
  { id: "gradle", name: "Gradle", family: "infrastructure" },
  { id: "telegram-mini-apps", name: "Telegram Mini Apps", family: "integrations" },
  { id: "biometric-devices", name: "Biometric devices", family: "integrations" },
  { id: "active-directory", name: "Active Directory/LDAP", family: "integrations" },
  { id: "cli", name: "CLI", family: "surfaces" },
  { id: "vs-code-extension", name: "VS Code extension", family: "surfaces" },
  { id: "web-dashboard", name: "Web dashboard", family: "surfaces" },
] as const satisfies readonly SkillRecord[];

export type Skill = (typeof skills)[number];
export type SkillId = Skill["id"];

const byId = new Map<SkillId, Skill>(skills.map((skill) => [skill.id, skill]));
export const skillById = (id: SkillId) => byId.get(id)!;
