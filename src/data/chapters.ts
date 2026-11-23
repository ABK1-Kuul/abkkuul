export interface Chapter {
  id: string;
  label: string;
}

/** Chapters in the navigation, in page order. The brand links to the intro. */
export const chapters = [
  { id: "profile", label: "Profile" },
  { id: "projects", label: "Projects" },
  { id: "experience", label: "Experience" },
  { id: "contact", label: "Contact" },
] as const satisfies readonly Chapter[];
