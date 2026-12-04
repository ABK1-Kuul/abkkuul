import * as THREE from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import type { MoonMaterial } from "@/types/celestial";
import { moonDistance, moonPeriod } from "./orbits";
import { bodyVertex, planetFragment } from "./shaders";
import { SurfaceMap, type Pattern } from "./SurfaceMap";

/** The most moons that can cast shadows on a planet. */
export const MAX_MOONS = 4;

interface Look {
  pattern: Pattern;
  relief: number;
  /** Haze at the edge, for the one kind of moon that has air. */
  air?: string;
}

const LOOKS: Record<MoonMaterial, Look> = {
  rock: {
    pattern: { style: "cratered", palette: ["#3d3b3a", "#77736f", "#b4afa8", "#ece8e0"], seed: 61 },
    relief: 2,
  },
  ice: {
    pattern: {
      style: "cracked",
      palette: ["#c9d6e0", "#b4c3cf", "#8a8583", "#5f4c44"],
      seed: 72,
      fine: true,
    },
    relief: 0.8,
  },
  grooved: {
    pattern: { style: "cracked", palette: ["#37312d", "#5b5048", "#a59a8c", "#e6ddcf"], seed: 94 },
    relief: 2,
  },
  twoFaced: {
    pattern: {
      style: "cratered",
      palette: ["#8d867c", "#bdb6aa", "#dcd6cb", "#f5f1e9"],
      seed: 83,
      twoFaced: true,
    },
    relief: 2,
  },
  haze: {
    pattern: {
      style: "banded",
      palette: ["#7a4312", "#955a1c", "#a96c28", "#bd8340"],
      seed: 55,
      contrast: 0.18,
    },
    relief: 0.2,
    air: "#d98a3a",
  },
};

export type MoonMaps = Readonly<Record<MoonMaterial, SurfaceMap>>;

/** One map per kind of moon, shared by the whole system. */
export const createMoonMaps = () =>
  Object.fromEntries(
    Object.entries(LOOKS).map(([material, { pattern }]) => [material, new SurfaceMap(pattern, 512)]),
  ) as Record<MoonMaterial, SurfaceMap>;

