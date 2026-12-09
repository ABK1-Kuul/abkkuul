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
    for (const [id, element] of ordered) {
      if (!scene.locateLabel(id, camera, point)) {
        show(element, false);
        continue;
      }
      point.project(camera);
      const x = (point.x * 0.5 + 0.5) * width;
      const y = (0.5 - point.y * 0.5) * height;
      const wide = width > height;
      const left = covered && wide ? contentEdge(width) : 0;
      const bottom = wide || !covered ? height : height * CLEAR_HEIGHT;
      const inView = point.z < 1 && x > left && x < width && y > 0 && y < bottom;
      const half = this.halfWidthOf(element);
      // Slide labels near an edge inward, so none are cut off.
      const clamped = THREE.MathUtils.clamp(x, left + half, width - half);
      const visible =
        inView &&
        !taken.some(
          (other) =>
            Math.abs(other.x - clamped) < other.half + half &&
            Math.abs(other.y - y) < LABEL_HEIGHT,
        );
      if (visible) {
        taken.push({ x: clamped, y, half });
        element.style.translate = `${clamped.toFixed(1)}px ${y.toFixed(1)}px`;
      }
      show(element, visible);
    }
  }

  /** Measured once, because reading layout every frame is slow. */
  private halfWidthOf(element: HTMLElement) {
    let half = this.halfWidths.get(element);
    if (half === undefined) {
      half = element.offsetWidth / 2 + 4;
      this.halfWidths.set(element, half);
    }
    return half;
  }

  /** Brightens one object's name. */
  highlight(id: string | null) {
    delete this.highlighted?.dataset.highlighted;
    this.highlighted = id === null ? undefined : this.labels.get(id);
    if (this.highlighted) this.highlighted.dataset.highlighted = "";
  }

  hide() {
    for (const element of this.labels.values()) show(element, false);
  }
}

function show(element: HTMLElement, visible: boolean) {
  const value = String(visible);
  if (element.dataset.visible !== value) element.dataset.visible = value;
}
