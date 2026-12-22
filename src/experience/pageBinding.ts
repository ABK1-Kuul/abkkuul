import { openPanelFor, selectedFocus } from "@/components/overlays/panelNavigation";
import type { ExperienceAPI, View } from "./types";

/** Waits for scrolling to settle, so a long jump doesn't visit every planet. */
const SETTLE_MS = 120;
/** How often to check that an object is still under a resting pointer. */
const HOVER_CHECK_MS = 200;
/** Pointer travel, in pixels, that makes a press a drag and not a click. */
const DRAG_THRESHOLD = 6;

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
  /** A mouse drag that turns the view, and how far it has gone. */
  let drag: { x: number; y: number; travel: number } | null = null;
  let dragged = false;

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
    // A planet, the star or the system can be turned with a mouse.
    const turnable = view.scene === "solar" && !view.selected;
    document.documentElement.toggleAttribute("data-turnable", turnable);
    api.setView(view);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      const current = entries.findLast((entry) => entry.isIntersecting);
      if (!current) return;
      stop = current.target;
      scrollView = parseView((current.target as HTMLElement).dataset.view);
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(applyView, SETTLE_MS);
    },
    { rootMargin: "-50% 0px -50% 0px" },
  );
  for (const element of document.querySelectorAll("[data-view]")) observer.observe(element);
  window.addEventListener("hashchange", applyView, { signal });
  applyView();

  // How far the middle of the screen is through the current stop.
  const followScroll = () => {
    if (!stop) return;
    const { top, height } = stop.getBoundingClientRect();
    api.setScroll((window.innerHeight / 2 - top) / height - 0.5);
  };
  window.addEventListener("scroll", followScroll, { signal, passive: true });

  /** Finds an object, unless page content is on top of it. */
  const objectUnder = (event: MouseEvent) => {
    const covered =
      event.target instanceof Element && event.target.closest(".panel, .site-header, a, button");
    return covered ? null : api.pickAt(event.clientX, event.clientY);
  };

  /** Empty space: not text, a control, a panel, or the 3D view in Explore. */
  const isOpenSpace = (target: EventTarget | null) =>
    target instanceof Element &&
    !target.closest(".panel, .site-header, .journey, a, button, dialog, .explore-surface");

  document.addEventListener(
    "pointerdown",
    (event) => {
      dragged = false;
      // On touch screens a drag scrolls the page, as it should.
      if (event.pointerType === "touch" || event.button !== 0) return;
      const turnable = document.documentElement.hasAttribute("data-turnable");
      if (!turnable || !isOpenSpace(event.target)) return;
      drag = { x: event.clientX, y: event.clientY, travel: 0 };
      event.preventDefault();
    },
    { signal },
  );
  const endDrag = () => {
    drag = null;
    document.documentElement.removeAttribute("data-turning");
  };
  document.addEventListener("pointerup", endDrag, { signal });
  document.addEventListener("pointercancel", endDrag, { signal });

  document.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      if (drag) {
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        drag = { x: event.clientX, y: event.clientY, travel: drag.travel + Math.hypot(dx, dy) };
        if (drag.travel > DRAG_THRESHOLD) {
          dragged = true;
          document.documentElement.setAttribute("data-turning", "");
          api.turnView(dx, dy);
        }
        return;
      }
      // Links and skills highlight their own object.
      if (event.target instanceof Element && event.target.closest("[data-highlight]")) return;
      point(objectUnder(event), event.clientX, event.clientY);
    },
    { signal, passive: true },
  );
  document.addEventListener(
    "click",
    (event) => {
      // The browser still sends a click after a drag; it must not open a planet.
      if (dragged) {
        dragged = false;
        event.stopPropagation();
        return;
      }
      const id = objectUnder(event);
      if (!id) return;
      // Otherwise an open panel would treat this as a click outside and close.
      event.stopPropagation();
      if (!api.choose(id)) openPanelFor(id);
    },
    { signal, capture: true },
  );

  for (const element of document.querySelectorAll<HTMLElement>("[data-highlight]")) {
    const show = () => {
      point(null, 0, 0);
      highlight(element.dataset.highlight ?? null);
    };
    const hide = () => highlight(null);
    element.addEventListener("pointerenter", show, { signal });
    element.addEventListener("pointerleave", hide, { signal });
    element.addEventListener(
      "focus",
      () => {
        // A click or a closing panel also moves focus. Only the keyboard points.
        if (element.matches(":focus-visible")) show();
      },
      { signal },
    );
    element.addEventListener("blur", hide, { signal });
  }

  return () => {
    abort.abort();
    observer.disconnect();
    window.clearTimeout(settleTimer);
    window.clearTimeout(hoverTimer);
    setCursor(false);
    document.documentElement.removeAttribute("data-turnable");
  };
}

function setCursor(pointing: boolean) {
  document.documentElement.toggleAttribute("data-pointing", pointing);
}

function parseView(value = ""): View {
  if (value === "blackhole") return { scene: "blackhole" };
  if (value === "star" || value === "missions") return { scene: "solar", focus: value };
  if (value.startsWith("object:")) return { scene: "solar", focus: value.slice(7) };
  return { scene: "solar", focus: null };
}
