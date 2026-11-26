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

