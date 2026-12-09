import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { compileMaterials } from "@/engine/shared";
import type { CameraShot, ShotSource } from "./CameraDirector";
import { transitionFragment, transitionVertex } from "./transitionShaders";
import type { SceneModule } from "./types";

/** Seconds from the opening view until the shadow fills the screen. */
const FALL_SECONDS = 2;
/** Seconds from the first point of light to the final view. */
const ARRIVE_SECONDS = 2.4;
/** Just outside the shadow, whose radius is 1.3. */
const FALL_END_DISTANCE = 1.5;
const ARRIVE_START_DISTANCE = 170;

const { clamp, lerp, smoothstep } = THREE.MathUtils;
/** Blends distances so the approach looks equally fast at every scale. */
const lerpDistance = (from: number, to: number, t: number) => from * (to / from) ** t;

