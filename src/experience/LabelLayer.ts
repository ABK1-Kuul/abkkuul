import * as THREE from "three";
import type { ExplorableScene } from "./types";

/** Right edge of the panels on wide screens, in pixels. Mirrors globals.css. */
function contentEdge(width: number) {
  const gutter = THREE.MathUtils.clamp(width * 0.05, 20, 80);
  return gutter + (width <= 1024 ? width * 0.5 : 576);
}

/** Room one name needs, in pixels. */
const LABEL_HEIGHT = 24;

/** Share of the height left above the page content on tall screens. */
const CLEAR_HEIGHT = 0.46;

/**
 * Keeps HTML labels next to the objects they name. Labels are decorative
 * duplicates of page content, so screen readers skip them.
 */
