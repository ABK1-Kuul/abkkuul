import { chapters } from "./chapters";
import { projects } from "./projects";

export interface Stop {
  /** Element ID on the page. */
  id: string;
  label: string;
  /** Navigation entry this stop belongs to, if any. */
  chapter?: string;
}
