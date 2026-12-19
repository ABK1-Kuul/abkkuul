"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EXPLORE_SLOT, INTRO_EXPLORE_SLOT } from "@/data/anchors";
import { ExploreControls } from "./ExploreControls";
import { bindExploreInput } from "./exploreInput";
import type { ExperienceAPI, ExplorePlace } from "./types";

interface ExploreModeProps {
  api: ExperienceAPI;
  exploring: boolean;
  onChange: (exploring: boolean) => void;
}

/** The free-exploration toggle, and its controls while it is on. */
export function ExploreMode({ api, exploring, onChange }: ExploreModeProps) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [place, setPlace] = useState<ExplorePlace>({ hole: true });
  const atObject = !place.hole && place.id !== null;
  const placeRef = useRef(place);
  const focusView = useCallback(() => surfaceRef.current?.focus({ preventScroll: true }), []);
  const slot = document.getElementById(EXPLORE_SLOT);
  const introSlot = document.getElementById(INTRO_EXPLORE_SLOT);

  useEffect(
    () =>
      api.on("place", (next) => {
        placeRef.current = next;
        setPlace(next);
      }),
    [api],
  );

  useEffect(() => {
    const surface = surfaceRef.current;
    if (!exploring || !surface) return;

    api.setExploring(true);
    document.documentElement.dataset.exploring = "";
    // Hidden content must not be reachable with Tab either.
    const sections = document.querySelectorAll<HTMLElement>("main > section, .journey");
    for (const section of sections) section.inert = true;
    const unbindInput = bindExploreInput(surface, api);
    surface.focus({ preventScroll: true });

    const abort = new AbortController();
    const { signal } = abort;
    window.addEventListener(
      "keydown",
      (event) => {
        // With a panel open, Escape only closes the panel.
        if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
        // Up one level: from an object to the system, and then to the page.
        const { current } = placeRef;
        if (!current.hole && current.id !== null) return api.travel(null);
        onChange(false);
        toggleRef.current?.focus();
      },
      { signal },
    );
    window.addEventListener(
      "hashchange",
      () => {
        // After a panel closes, the keyboard steers the view again.
        if (!document.querySelector("dialog[open]")) surface.focus({ preventScroll: true });
      },
      { signal },
    );
    document.addEventListener(
      "click",
      (event) => {
        // Going to a chapter resumes the guided journey.
        if (event.target instanceof Element && event.target.closest(".site-header a")) {
          onChange(false);
        }
      },
      { signal },
    );

    return () => {
      abort.abort();
      unbindInput();
      for (const section of sections) section.inert = false;
      delete document.documentElement.dataset.exploring;
      api.setExploring(false);
    };
  }, [api, exploring, onChange]);

  return (
    <>
      {slot &&
        createPortal(
          <button
            ref={toggleRef}
            type="button"
            className="pill"
            aria-pressed={exploring}
            onClick={() => onChange(!exploring)}
          >
            {exploring ? "Exit explore" : "Explore"}
            {exploring && !atObject ? <kbd aria-hidden="true">Esc</kbd> : null}
          </button>,
          slot,
        )}
      {introSlot &&
        createPortal(
          <button type="button" className="pill" onClick={() => onChange(true)}>
            Fall into the black hole
          </button>,
          introSlot,
        )}
      {exploring ? (
        <>
          <div
            ref={surfaceRef}
            className="explore-surface"
            tabIndex={0}
            role="application"
            aria-label="3D view. Arrow keys turn the view, plus and minus zoom, 0 resets it. Escape goes from a planet to the whole system, and from there back to the page."
          />
          <ExploreControls api={api} place={place} focusView={focusView} />
        </>
      ) : null}
    </>
  );
}
