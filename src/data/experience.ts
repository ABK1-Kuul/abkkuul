import type { Job } from "@/types/portfolio";

/** Most recent first. */
export const experience: readonly Job[] = [
  {
    id: "mission-bitlabs",
    organization: "BitLabs Technology",
    role: "Co-founder, Technical Product Manager",
    period: "Nov 2025 – present",
    summary: "Building consumer and education products, from user research to released software.",
    points: [],
    projectIds: ["tankua", "sinq-authoring-tool", "mescott", "redfox"],
  },
  {
    id: "mission-dev-sync",
    organization: "Dev-Sync",
    role: "Co-founder, Technical Product Manager",
    period: "Jul 2025 – present",
    summary:
      "Co-founded with my BitLabs partner. It began as a side project, was licensed in March 2026 and launched publicly in September 2026.",
    points: [],
    projectIds: ["dev-sync"],
  },
  {
    id: "mission-sinq",
    organization: "Sinq Technologies PLC",
    role: "Technical Product Lead",
    period: "Mar 2023 – Sep 2025",
    summary: "Joined as an intern, became an engineer in July 2023 and Technical Product Lead in June 2024.",
    points: [
      "Worked with 27+ client teams.",
      "Led rotating teams of five interns through 15-day review cycles, with each leaver writing the handoff for the next.",
      "Packaged and shipped an Electron stock-tracking app that replaced paper records at pharmacies in Addis Ababa.",
      "Led the team that delivered the Azzeman Hotel management system and its booking assistant.",
    ],
    projectIds: ["sinq-health", "ecwc", "ehtda", "redfox"],
  },
];
