"use client";

import { chapters } from "@/data/chapters";
import { journey } from "@/data/journey";
import { useCurrentStop } from "./useCurrentStop";

export function ChapterNavigation() {
  const current = journey[useCurrentStop()].chapter;
  return (
    <nav className="chapter-nav" aria-label="Chapters">
      <ul>
        {chapters.map(({ id, label }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={id === current ? "true" : undefined}>
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
