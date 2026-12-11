"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EXPLORE_SLOT } from "@/data/anchors";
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
