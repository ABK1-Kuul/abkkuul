"use client";

import { useEffect, useRef, useState } from "react";
import { experience as jobs } from "@/data/experience";
import { profile } from "@/data/profile";
import { moonId } from "@/data/moons";
import { projects } from "@/data/projects";
import { skillById, skillFamilies } from "@/data/skills";
import { ExploreMode } from "./ExploreMode";
import { bindPage } from "./pageBinding";
import type { ExperienceAPI } from "./types";

type Status = "loading" | "ready" | "unavailable";

/** One label per object in the solar system, by object ID. */
const labels = [
  { id: "star", kind: "star", text: profile.brand },
  ...projects.map(({ id, name }) => ({ id, kind: "project", text: name })),
  ...projects.flatMap(({ id, skills }) =>
    skills.map((skill, index) => ({
      id: moonId(id, index),
      kind: "skill",
      text: skillById(skill).name,
    })),
  ),
  ...jobs.map(({ id, organization }) => ({ id, kind: "job", text: organization })),
];

/** Mounts the 3D background. The page stays complete without it. */
export function ExperienceCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [api, setApi] = useState<ExperienceAPI | null>(null);
  const [exploring, setExploring] = useState(false);
  const labelsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const labelLayer = labelsRef.current;
    if (!container || !labelLayer) return;

    let cancelled = false;
    let experience: ExperienceAPI | null = null;
    let unbindPage: (() => void) | null = null;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => experience?.setReducedMotion(motionQuery.matches);

    const fail = (error: unknown) => {
      if (cancelled) return;
      console.warn("3D background unavailable:", error);
      unbindPage?.();
      experience?.destroy();
      experience = null;
      setApi(null);
      setExploring(false);
      setStatus("unavailable");
    };

    const mount = async () => {
      // Loaded on demand so Three.js never runs on the server or delays text.
      const [{ ExperienceManager }, { BlackHoleEngineAdapter }, { SolarSystemAdapter }] =
        await Promise.all([
          import("./ExperienceManager"),
          import("@/engine/blackhole/BlackHoleEngineAdapter"),
          import("@/engine/solar-system/SolarSystemAdapter"),
        ]);
      if (cancelled) return;

      const manager = new ExperienceManager({
        container,
        blackHole: new BlackHoleEngineAdapter(),
        solarSystem: new SolarSystemAdapter(
          projects.map(({ id, planet, skills }) => ({
            id,
            appearance: planet,
            moons: skills.map((skill) => ({
              skill,
              material: skillFamilies[skillById(skill).family].moon,
            })),
          })),
          jobs.map(({ id, projectIds }) => ({ id, projectIds })),
        ),
        labels: new Map(
          Array.from(labelLayer.children, (element) => {
            const label = element as HTMLElement;
            return [label.dataset.object ?? "", label];
          }),
        ),
        quality: window.matchMedia("(pointer: coarse)").matches ? "medium" : "high",
        reducedMotion: motionQuery.matches,
      });
      experience = manager;
      manager.on("ready", () => {
        setStatus("ready");
        setApi(manager);
      });
      manager.on("contextlost", () => setStatus("loading"));
      manager.on("contextrestored", () => setStatus("ready"));
      manager.on("error", fail);
      unbindPage = bindPage(manager);
      await manager.start();
    };

    motionQuery.addEventListener("change", onMotionChange);
    mount().catch(fail);

    return () => {
      cancelled = true;
      motionQuery.removeEventListener("change", onMotionChange);
      unbindPage?.();
      experience?.destroy();
      experience = null;
      setApi(null);
    };
  }, []);

  return (
    <>
      <div
        ref={containerRef}
        className="experience"
        data-status={status}
        aria-hidden="true"
      />
      <div ref={labelsRef} className="scene-labels" aria-hidden="true">
        {labels.map(({ id, kind, text }) => (
          <span key={id} data-object={id} data-kind={kind}>
            {text}
          </span>
        ))}
      </div>
      {api ? (
        <ExploreMode api={api} exploring={exploring} onChange={setExploring} />
      ) : null}
      <p className="experience-note" role="status">
        {status === "unavailable"
          ? "The 3D background can’t run in this browser. All content is still available below."
          : ""}
      </p>
    </>
  );
}
