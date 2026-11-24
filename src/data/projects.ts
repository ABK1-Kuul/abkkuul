import type { Project } from "@/types/portfolio";

/** In orbit order, from the star outward. */
export const projects: readonly Project[] = [
  {
    id: "dev-sync",
    name: "Dev-Sync",
    tagline: "Database change control for engineering teams",
    organization: "Dev-Sync",
    status: "Launched September 2026",
    problem: "Code and live databases drift apart, and teams find out when something breaks.",
    contribution:
      "I built the core algorithm, the CLI, the VS Code extension and the web dashboard; my co-founder built the database, API and MCP integration. It shows the exact SQL, lock estimate and rollback plan before anything runs, and needs explicit approval to apply.",
    outcomes: [
      "3,900+ installs and sign-ups so far",
      "Surfaces chosen by surveying 25+ developers at two hackathons",
    ],
    skills: ["cli", "vs-code-extension", "web-dashboard"],
    planet: {
      radius: 0.42,
      style: "cracked",
      palette: ["#23262f", "#363f50", "#506c8f", "#8fb3da"],
      accent: "#7db4ff",
      seed: 3,
      orbit: { distance: 5.2, eccentricity: 0.06, inclination: 4, start: 285 },
      spin: { period: "locked", tilt: 0 },
    },
  },
  {
    id: "tankua",
    name: "Tankua",
    tagline: "Travel and ticketing inside Telegram",
    organization: "BitLabs Technology",
    problem: "People stayed with rival apps because downloading another one felt like a hassle.",
