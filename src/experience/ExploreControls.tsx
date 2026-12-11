"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { missionPanel, projectPanel } from "@/data/anchors";
import { experience as jobs } from "@/data/experience";
import { projects } from "@/data/projects";
import { HORIZON, infallSpeed, LAST_STABLE_ORBIT } from "@/engine/blackhole/freefall";
import {
  ArrowIcon,
  MinusIcon,
  MouseCue,
  PlusIcon,
  ResetIcon,
  SwipeCue,
  SystemIcon,
} from "./ExploreIcons";
import { KEY_TURN, ZOOM_STEP } from "./exploreInput";
import { SystemChart } from "./SystemChart";
import type { ExperienceAPI, ExplorePlace } from "./types";

interface Destination {
  id: string;
  name: string;
  detail: string;
  link: { href: string; text: string };
}

const destinations: readonly Destination[] = [
  ...projects.map(({ id, name, tagline }) => ({
    id,
    name,
    detail: tagline,
    link: { href: `#${projectPanel(id)}`, text: "Open project" },
  })),
  ...jobs.map(({ id, organization, role }) => ({
    id,
    name: organization,
    detail: role,
    link: { href: `#${missionPanel(id)}`, text: "Open experience" },
  })),
];

const TURNS = [
  ["Turn left", -90, KEY_TURN, 0],
  ["Turn right", 90, -KEY_TURN, 0],
  ["Look from above", 0, 0, KEY_TURN],
  ["Look from below", 180, 0, -KEY_TURN],
] as const;

/** "returning" is the way out of the solar system, until the hole is in view. */
type Phase = "returning" | "orbit" | "falling" | "inside";

interface ExploreControlsProps {
  api: ExperienceAPI;
  place: ExplorePlace;
  /** Gives the keyboard back to the 3D view. */
  focusView: () => void;
}

/** Where the explorer is, and buttons for everything a drag or pinch can do. */
export function ExploreControls({ api, place, focusView }: ExploreControlsProps) {
  const [phase, setPhase] = useState<Phase>("returning");
  const distanceRef = useRef<HTMLElement>(null);
  const speedRef = useRef<HTMLElement>(null);
  const lastDistance = useRef<number | null>(null);

  /** True values, written directly: they change many times a second. */
  const showReadings = useCallback(() => {
    const distance = lastDistance.current;
    if (distance === null || !distanceRef.current || !speedRef.current) return;
    distanceRef.current.textContent = distance.toFixed(1);
    speedRef.current.textContent =
      distance > HORIZON ? `${Math.round(infallSpeed(distance) * 100)}%` : "None";
  }, []);
  // A value can arrive before the instruments are on the page.
  useEffect(showReadings, [place, showReadings]);

  useEffect(
    () =>
      api.on("fall", ({ distance }) => {
        lastDistance.current = distance;
        showReadings();
        setPhase(
          distance <= HORIZON ? "inside" : distance < LAST_STABLE_ORBIT ? "falling" : "orbit",
        );
      }),
    [api, showReadings],
  );

  useEffect(() => api.on("place", () => setPhase("returning")), [api]);

  useEffect(() => {
    // A control that was used may be gone in the new place.
    if (document.activeElement === document.body) focusView();
  }, [place, focusView]);

  const destination = place.hole ? undefined : destinations.find(({ id }) => id === place.id);
  const level = place.hole ? "hole" : destination ? "object" : "system";

  return (
    <section className="explore-tools" data-level={level} aria-label="Explore controls">
      <div className="explore-side">
        {place.hole ? (
          <dl className="reading" data-hidden={phase === "returning" || undefined}>
            <dt>Distance</dt>
            <dd>
              <b ref={distanceRef}>–</b> <span>horizon radii</span>
            </dd>
          </dl>
        ) : null}
        <div className="control-pill" role="group" aria-label="Turn">
          {TURNS.map(([label, turn, right, down]) => (
            <Control
              key={label}
              label={label}
              disabled={place.hole && phase !== "orbit"}
              onPress={() => api.look(right, down)}
            >
              <ArrowIcon turn={turn} />
            </Control>
          ))}
        </div>
      </div>

