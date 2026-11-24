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
    contribution:
      "We delivered the web version and a Telegram Mini App from one React Native codebase. I wrote the UI and the backend, including the destination and mapping algorithms and user handling.",
    outcomes: [
      "37 people booked the first trip (Meskel, Guraghe)",
      "150+ bookings and 100+ on a waitlist for the next event",
    ],
    skills: ["react-native", "telegram-mini-apps"],
    planet: {
      radius: 0.56,
      style: "terrain",
      palette: ["#0d3550", "#1f6f86", "#4f8a4b", "#d9c48f"],
      accent: "#86d3e8",
      seed: 11,
      orbit: { distance: 7.7, eccentricity: 0.02, inclination: 1.8, start: 165 },
      spin: { period: 90, tilt: 23 },
      atmosphere: { color: "#7cc4f5", height: 0.06 },
    },
  },
  {
    id: "sinq-authoring-tool",
    name: "Sinq Authoring Tool",
    tagline: "Course authoring in one Windows app",
    organization: "BitLabs Technology",
    status: "Free to download",
    problem:
      "Educators could not use Adapt, an open-source course authoring tool, because it needed a command-line setup.",
    contribution:
      "Building on a fork of Adapt, I wrote an embedded SQLite data layer to replace its MongoDB dependency, the Electron packaging, a setup wizard and a React editor.",
    outcomes: ["Used by Iman College", "Used to author RedFox's awareness training"],
    skills: ["electron", "sqlite", "react"],
    planet: {
      radius: 0.5,
      style: "cratered",
      palette: ["#3c2a4d", "#6d4d86", "#a68cd7", "#e9dcff"],
