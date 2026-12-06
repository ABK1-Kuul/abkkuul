import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import Stars from "@/engine/blackhole/upstream/Stars";
import { bloomMaterials, compileMaterials, nextTask, waitForPrograms } from "@/engine/shared";
import type { CameraShot } from "@/experience/CameraDirector";
import type { ExplorableScene, FrameContext, Quality, Surroundings } from "@/experience/types";
import type { PlanetSource } from "@/types/celestial";
import { MoonMarker } from "./MoonMarker";
import { createMoonMaps, type MoonMaps } from "./MoonSystem";
import { createOrbit, SATELLITE_SPAN } from "./orbits";
import { PlanetBody } from "./PlanetBody";
import { Satellites } from "./Satellites";
import { bodyVertex, outputFragment, screenVertex, starFragment } from "./shaders";
import { ConnectionLines } from "./ConnectionLines";

const STAR_RADIUS = 2.2;
const SATELLITE_RADIUS = SATELLITE_SPAN / 2;
/** Smallest clickable radius, as a fraction of the distance to the camera. */
const MIN_PICK_SIZE = 0.022;
/**
 * How near a moon the pointer must come, in pixels. Moons are small and move,
 * so the area is generous, but smaller where it would cover its planet.
 */
const MOON_PICK_RADIUS = 44;
const MOON_PICK_RADIUS_ON_PLANET = 28;
/** Distance from the camera to a chosen moon, in planet radii. */
const MOON_SHOT_DISTANCE = 1.3;
/** Closest that shot may come to the planet's center, in planet radii. */
const MOON_SHOT_CLEARANCE = 1.5;
/** Below this width, only the highlighted planet is named. */
const LABEL_ALL_WIDTH = 576;
/** How close the camera must be to name moons, in planet radii. */
const MOON_LABEL_RANGE = 18;
const FOV = 35;
