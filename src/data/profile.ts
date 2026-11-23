import type { Profile } from "@/types/portfolio";

export const profile: Profile = {
  name: "Abdselam Kedir Nuredin",
  brand: "ABKKUUL",
  role: "Technical Product Manager",
  headline: "I start from the person using the software, and write the code when the team needs it.",
  introduction:
    "I surveyed hospital staff before writing a bid, and moved a travel product into Telegram because people would not install another app. I have led product work on enterprise, government and consumer software, from discovery and proposals to the algorithms, interfaces and infrastructure behind them.",
  location: "Addis Ababa, Ethiopia",
  email: "abk1.kul@outlook.com",
  phone: "+251 934 455 338",
  links: [
    { label: "LinkedIn", href: "https://linkedin.com/in/abdselamkedir" },
    { label: "GitHub", href: "https://github.com/ABK1-Kuul" },
  ],
  skills: [
    {
      group: "Languages and frameworks",
      items: ["TypeScript", "Node.js", "React", "React Native", "Electron", "Go", "PHP", "Python", "Kotlin", "Java", "C++"],
    },
    { group: "Data", items: ["PostgreSQL", "MySQL", "SQLite", "Offline-first sync"] },
    { group: "Infrastructure", items: ["AWS", "Linux/Ubuntu", "Windows Server", "cPanel", ".deb packaging"] },
    {
      group: "Integrations",
      items: ["REST APIs", "MCP", "Telegram Mini Apps", "Biometric devices", "Active Directory/LDAP"],
    },
    { group: "E-learning", items: ["SCORM", "H5P", "xAPI"] },
    { group: "Security", items: ["ISO-aligned practices", "Role-based access design", "Phishing simulation"] },
  ],
  education: [
    {
      school: "BITS College",
      study: "B.Eng. Software Engineering",
      period: "2025 – expected 2028",
      note: "GPA 3.8/4.0",
    },
    {
      school: "Addis Ababa Science and Technology University",
      study: "Mechanical Engineering coursework",
      period: "2022 – 2024",
      note: "Three years completed in two; no degree awarded",
    },
  ],
  talks: ["Creative Hub Ethiopia", "WeVenture", "ALX Ethiopia", "Tefer.io", "Timbuktoo UniPods"],
  languages: ["Amharic (native)", "English (fluent)", "Arabic (basic)"],
};
