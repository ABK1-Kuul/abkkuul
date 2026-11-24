import { chapters } from "./chapters";
import { projects } from "./projects";

export interface Stop {
  /** Element ID on the page. */
  id: string;
  label: string;
  /** Navigation entry this stop belongs to, if any. */
  chapter?: string;
}

export const projectStop = (projectId: string) => `stop-${projectId}`;

/** Every place the guided camera visits, in page order. */
export const journey: readonly Stop[] = [
  { id: "intro", label: "Intro" },
  ...chapters.flatMap(({ id, label }): Stop[] => [
    { id, label, chapter: id },
    ...(id === "projects"
      ? projects.map((project) => ({
          id: projectStop(project.id),
          label: project.name,
          chapter: id,
        }))
      : []),
  ]),
];
