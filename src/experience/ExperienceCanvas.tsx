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
