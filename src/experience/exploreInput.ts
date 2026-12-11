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
