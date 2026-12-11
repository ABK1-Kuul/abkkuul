import type { ExperienceAPI } from "./types";

export const KEY_TURN = 0.14;
export const ZOOM_STEP = 0.8;
/** Pointer travel, in pixels, that makes a press a drag and not a click. */
const DRAG_THRESHOLD = 6;
/** A pointer that rests this long before letting go leaves no glide. */
const REST_MS = 80;
/** At the hole, how much closer one pixel of an upward swipe brings a visitor. */
const SWIPE_ZOOM = 0.003;
/** Touchpads send stray opposite steps. Two in a row within this time count. */
const REVERSAL_MS = 140;

/**
 * Turns mouse, touch, pen, wheel, and keyboard input on one element into
 * camera movement. Only used while exploring, so the page scrolls normally
 * otherwise. Returns a cleanup function.
 */
export function bindExploreInput(surface: HTMLElement, api: ExperienceAPI) {
  const abort = new AbortController();
  const { signal } = abort;
  const pointers = new Map<number, { x: number; y: number }>();
  let travel = 0;
  /** Smoothed pointer speed, in pixels per second. */
  let speed = { x: 0, y: 0, at: 0 };

  /** Set once a one-finger swipe at the hole has a direction. */
  let swipe: "turn" | "zoom" | null = null;
  let start = { x: 0, y: 0 };
  let atHole = true;
  const stopFollowing = api.on("place", (place) => {
    atHole = place.hole;
  });
  let wheel = { direction: 0, at: 0, reversals: 0 };

  const spread = () => {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  surface.addEventListener(
    "pointerdown",
    (event) => {
      if (pointers.size === 0) {
        travel = 0;
        start = { x: event.clientX, y: event.clientY };
        // A mouse has a wheel. A finger swipes up to fall in.
        swipe = atHole && event.pointerType === "touch" ? null : "turn";
      }
      speed = { x: 0, y: 0, at: event.timeStamp };
      api.grab();
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      surface.setPointerCapture(event.pointerId);
    },
    { signal },
  );
  surface.addEventListener(
    "pointermove",
    (event) => {
      const pointer = pointers.get(event.pointerId);
      if (!pointer) return;
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      const before = spread();
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      travel += Math.hypot(dx, dy);

      if (pointers.size === 1) {
        const seconds = Math.max(event.timeStamp - speed.at, 1) / 1000;
        speed = {
          x: speed.x * 0.6 + (dx / seconds) * 0.4,
          y: speed.y * 0.6 + (dy / seconds) * 0.4,
          at: event.timeStamp,
        };
        if (travel <= DRAG_THRESHOLD) return;
        swipe ??=
          Math.abs(event.clientY - start.y) > Math.abs(event.clientX - start.x) ? "zoom" : "turn";
        if (swipe === "turn") api.drag(dx, dy);
        else api.zoom(Math.exp(dy * SWIPE_ZOOM));
      } else if (before > 0) {
        swipe = "turn";
        api.zoom(before / Math.max(spread(), 1));
      }
    },
    { signal },
  );
  const release = (event: PointerEvent) => {
    const last = pointers.delete(event.pointerId) && pointers.size === 0;
    if (last && swipe === "turn" && travel > DRAG_THRESHOLD && event.timeStamp - speed.at < REST_MS) {
      api.release(speed.x, speed.y);
    }
    // After a pinch, the finger that stays should not throw the view.
    speed = { x: 0, y: 0, at: event.timeStamp };
  };
  surface.addEventListener("pointerup", release, { signal });
  surface.addEventListener("pointercancel", release, { signal });

  // The browser still sends a click after a drag; it must not open a planet.
  window.addEventListener(
    "click",
    (event) => {
      if (event.target === surface && travel > DRAG_THRESHOLD) event.stopPropagation();
    },
    { signal, capture: true },
  );

  // Everywhere, so it also works while the pointer rests on the controls.
  window.addEventListener(
    "wheel",
    (event) => {
      if (event.target instanceof Element && event.target.closest("dialog")) return;
      // Sideways scrolling belongs to the chart.
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      const direction = Math.sign(event.deltaY);
      if (direction === 0) return;
      const soon = event.timeStamp - wheel.at < REVERSAL_MS;
      if (soon && direction !== wheel.direction && wheel.reversals === 0) {
        wheel.reversals = 1;
        return;
      }
      wheel = { direction, at: event.timeStamp, reversals: 0 };
      // Browsers report a touchpad pinch as a wheel with Ctrl, in hundredths.
      const perPixel = event.ctrlKey ? 0.01 : 0.0015;
      const limit = event.ctrlKey ? 20 : 120;
      const pixels = event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1);
      api.zoom(Math.exp(Math.max(-limit, Math.min(limit, pixels)) * perPixel));
    },
    { signal, passive: false },
  );

  surface.addEventListener(
    "keydown",
    (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const actions: Record<string, () => void> = {
        ArrowLeft: () => api.look(KEY_TURN, 0),
        ArrowRight: () => api.look(-KEY_TURN, 0),
        ArrowUp: () => api.look(0, KEY_TURN),
        ArrowDown: () => api.look(0, -KEY_TURN),
        "+": () => api.zoom(ZOOM_STEP),
        "=": () => api.zoom(ZOOM_STEP),
        "-": () => api.zoom(1 / ZOOM_STEP),
        "0": () => api.recenter(),
      };
      const action = actions[event.key];
      if (!action) return;
      event.preventDefault();
      action();
    },
    { signal },
  );

  return () => {
    abort.abort();
    stopFollowing();
  };
}
