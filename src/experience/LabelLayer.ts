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
export class LabelLayer {
  private readonly point = new THREE.Vector3();
  private readonly halfWidths = new Map<HTMLElement, number>();
  private highlighted: HTMLElement | undefined;
  /** Where names have gone this frame, as centers and half widths. */
  private readonly taken: { x: number; y: number; half: number }[] = [];

  /** Maps object IDs to label elements. */
  constructor(private readonly labels: ReadonlyMap<string, HTMLElement>) {}

  update(
    scene: ExplorableScene,
    camera: THREE.PerspectiveCamera,
    { width, height }: { width: number; height: number },
    /** Whether page content covers part of the screen. */
    covered: boolean,
  ) {
    const { point, taken } = this;
    taken.length = 0;
    // Earlier names win when two would overlap. The highlighted one always does.
    const ordered = [...this.labels].sort(
      ([, a], [, b]) => Number(b === this.highlighted) - Number(a === this.highlighted),
    );
