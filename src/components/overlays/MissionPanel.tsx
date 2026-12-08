import { missionPanel, projectPanel } from "@/data/anchors";
import { projects } from "@/data/projects";
import type { Job } from "@/types/portfolio";
import { DiscoveryPanel } from "./DiscoveryPanel";

export function MissionPanel({ job }: { job: Job }) {
  const id = missionPanel(job.id);
  return (
    <DiscoveryPanel id={id} focus={job.id} home="#experience">
      <header>
        <p className="meta">{job.period}</p>
        <h2 id={`${id}-title`}>{job.organization}</h2>
        <p className="tagline">{job.role}</p>
      </header>
      <p>{job.summary}</p>
      {job.points.length > 0 ? (
        <ul className="bullets">
          {job.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
