"use client";

import { useEffect, useState } from "react";
import { journey } from "@/data/journey";

/** Index in `journey` of the stop in the middle of the screen. */
export function useCurrentStop() {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.findLast(({ isIntersecting }) => isIntersecting);
        const id = (entry?.target as HTMLElement | undefined)?.dataset.stop;
        const index = journey.findIndex((stop) => stop.id === id);
        if (index >= 0) setCurrent(index);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const element of document.querySelectorAll("[data-stop]")) observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return current;
}
