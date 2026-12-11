"use client";

import { journey } from "@/data/journey";
import { useCurrentStop } from "./useCurrentStop";

/** Where the visitor is on the journey: a rail of links, or a bar on phones. */
export function JourneyProgress() {
  const current = useCurrentStop();
  return (
    <>
      <nav className="journey" aria-label="Journey">
        <ol>
          {journey.map(({ id, label }, index) => (
            <li key={id}>
              <a
                href={`#${id}`}
                data-passed={index <= current}
                aria-current={index === current ? "step" : undefined}
              >
                <span>{label}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div
        className="journey-bar"
        style={{ scale: `${current / (journey.length - 1)} 1` }}
        aria-hidden="true"
      />
    </>
  );
}
