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

      <div className="explore-center">
        {place.hole ? (
          <FallGuide api={api} phase={phase} />
        ) : (
          <>
            <EdgeHint api={api} level={destination ? "object" : "system"} />
            {destination ? <DestinationCard api={api} {...destination} /> : null}
            <SystemChart api={api} current={place.id} />
          </>
        )}
      </div>

      <div className="explore-side">
        {place.hole ? (
          <dl className="reading" data-hidden={phase === "returning" || undefined}>
            <dt>Escape speed</dt>
            <dd>
              <b ref={speedRef}>–</b>{" "}
              <span>{phase === "inside" ? "fast enough" : "of light"}</span>
            </dd>
          </dl>
        ) : null}
        <div className="control-pill" role="group" aria-label="Zoom">
          <Control label="Zoom out" onPress={() => api.zoom(1 / ZOOM_STEP)}>
            <MinusIcon />
          </Control>
          <Control label="Zoom in" onPress={() => api.zoom(ZOOM_STEP)}>
            <PlusIcon />
          </Control>
          <Control
            label="Reset the view"
            disabled={place.hole && phase !== "orbit"}
            onPress={() => api.recenter()}
          >
            <ResetIcon />
          </Control>
        </div>
      </div>
    </section>
  );
}

interface ControlProps {
  label: string;
  disabled?: boolean;
  onPress: () => void;
  children: ReactNode;
}

const Control = ({ label, disabled = false, onPress, children }: ControlProps) => (
  <button
    type="button"
    aria-label={label}
    // Stays focusable, so the keyboard is not lost during the fall.
    aria-disabled={disabled}
    title={label}
    onClick={disabled ? undefined : onPress}
  >
    {children}
  </button>
);

/** Shows the one thing to do at the hole, and then what is happening. */
function FallGuide({ api, phase }: { api: ExperienceAPI; phase: Phase }) {
  return (
    <>
      {phase === "orbit" ? (
        <button type="button" className="fall-cue" onClick={() => api.zoom(ZOOM_STEP)}>
          <MouseCue />
          <SwipeCue />
          <span className="for-pointer">Scroll up to fall in</span>
          <span className="for-touch">Swipe up to fall in</span>
        </button>
      ) : null}
      <p role="status" className="fall-status">
        {phase === "returning" ? "Back to the black hole" : null}
        {phase === "falling" ? "Past the last stable orbit. Falling." : null}
        {phase === "inside" ? "Inside the event horizon. Nothing can turn back." : null}
      </p>
      {phase === "returning" ? null : (
        <button type="button" className="quiet-button" onClick={() => api.travel(null)}>
          Skip the fall
        </button>
      )}
    </>
  );
}

function DestinationCard({ api, name, detail, link }: Destination & { api: ExperienceAPI }) {
  return (
    <div className="destination-card">
      <button type="button" className="pill" onClick={() => api.travel(null)}>
        <SystemIcon /> Whole system <kbd aria-hidden="true">Esc</kbd>
      </button>
      <p>
        <strong>{name}</strong> <span>{detail}</span>
      </p>
      <a className="pill" href={link.href}>
        {link.text}
      </a>
    </div>
  );
}

/** Says that zooming out further leaves, and shows how close that is. */
function EdgeHint({ api, level }: { api: ExperienceAPI; level: "system" | "object" }) {
  const [edge, setEdge] = useState({ reached: false, pulled: 0 });
  useEffect(() => api.on("edge", setEdge), [api]);
  if (!edge.reached) {
    return level === "system" ? <p className="edge-hint">Choose a destination</p> : null;
  }
  return (
    <p className="edge-hint" data-reached style={{ "--pulled": edge.pulled } as CSSProperties}>
      {level === "system"
        ? "Keep zooming out to leave through the black hole"
        : "Keep zooming out to see the whole system"}
    </p>
  );
}
