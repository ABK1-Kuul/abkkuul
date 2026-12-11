"use client";

import type { CSSProperties, ReactNode } from "react";
import { experience as jobs } from "@/data/experience";
import { projects } from "@/data/projects";
import { SatelliteIcon, SystemIcon } from "./ExploreIcons";
import type { ExperienceAPI } from "./types";

interface SystemChartProps {
  api: ExperienceAPI;
  /** The place in view, or null for the whole system. */
  current: string | null;
}

/** Every destination, drawn as a small chart of the system in orbit order. */
export function SystemChart({ api, current }: SystemChartProps) {
  const stop = (id: string | null, name: string, symbol: ReactNode) => (
    <li key={id}>
      <button
        type="button"
        className="chart-stop"
        aria-current={id === current || undefined}
        data-highlight={id ?? ""}
        onClick={() => api.travel(id)}
        // Pointing at a symbol lights up the real thing.
        onPointerEnter={() => api.setHighlight(id)}
        onPointerLeave={() => api.setHighlight(null)}
        onFocus={(event) => {
          if (event.target.matches(":focus-visible")) api.setHighlight(id);
        }}
        onBlur={() => api.setHighlight(null)}
      >
        {symbol}
        <span>{name}</span>
      </button>
    </li>
  );

  return (
    <nav className="system-chart" aria-label="Destinations">
      <ul>
        <li>
          <button type="button" className="chart-stop" onClick={() => api.pullOut()}>
            <i className="chart-hole" />
            <span>Black hole</span>
          </button>
        </li>
        {stop(null, "Whole system", <SystemIcon />)}
      </ul>
      <ul aria-label="Projects">
        {projects.map(({ id, name, planet }) => {
          const [low, middle, high, highest] = planet.palette;
          const style = {
            width: `${0.8 + planet.radius * 0.65}rem`,
            "--light": highest,
            "--surface": high,
            "--shade": middle,
            "--night": low,
            "--ring": planet.ring,
          } as CSSProperties;
          return stop(
            id,
            name,
            <i className="chart-planet" data-ring={planet.ring ? "" : undefined} style={style} />,
          );
        })}
      </ul>
      <ul aria-label="Experience" className="chart-satellites">
        {jobs.map(({ id, organization }) => stop(id, organization, <SatelliteIcon />))}
      </ul>
    </nav>
  );
}
