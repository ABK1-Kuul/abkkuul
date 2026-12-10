import { openPanelFor, selectedFocus } from "@/components/overlays/panelNavigation";
import type { ExperienceAPI, View } from "./types";

/** Waits for scrolling to settle, so a long jump doesn't visit every planet. */
const SETTLE_MS = 120;
/** How often to check that an object is still under a resting pointer. */
const HOVER_CHECK_MS = 200;

/**
 * Connects the page to the 3D scene. Elements opt in through attributes:
 * - `data-view="blackhole | star | overview | missions | object:<id>"` sets the
 *   camera while the element crosses the middle of the screen;
 * - `data-highlight="<id>"` emphasizes that object on hover or keyboard focus.
 *
 * Scrolling within a `data-view` element also moves the camera slightly.
 *
 * An open panel overrides the scroll position, and closing it returns there.
 */
export function bindPage(api: ExperienceAPI) {
  const abort = new AbortController();
  const { signal } = abort;
  let stop: Element | null = null;
  let scrollView: View = { scene: "blackhole" };
  let currentView = "";
  let hoveredId: string | null = null;
  let settleTimer = 0;
  let hoverTimer = 0;

  const highlight = (id: string | null) => {
    if (id === hoveredId) return;
    hoveredId = id;
    api.setHighlight(id);
  };

  /** Objects move, so one can drift away from a pointer that stays still. */
  const point = (id: string | null, x: number, y: number) => {
    window.clearTimeout(hoverTimer);
    setCursor(id !== null);
    highlight(id);
    if (id === null) return;
    hoverTimer = window.setTimeout(() => point(api.pickAt(x, y), x, y), HOVER_CHECK_MS);
  };

  const applyView = () => {
    const focus = selectedFocus();
    const view: View = focus ? { scene: "solar", focus, selected: true } : scrollView;
    const key = JSON.stringify(view);
    if (key === currentView) return;
    currentView = key;
    point(null, 0, 0);
    api.setView(view);
  };
