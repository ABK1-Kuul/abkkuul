import type { Quality } from "./types";

const SAMPLE_SECONDS = 1;
const MIN_FPS = 28;
const SLOW_SAMPLES = 3;
const NEXT_LOWER: Record<Quality, Quality | null> = {
  high: "medium",
  medium: "low",
  low: null,
};

/**
 * Suggests a lower quality after several slow seconds in a row. It never raises
 * quality again, which avoids switching back and forth.
 */
export class QualityMonitor {
  private frames = 0;
  private seconds = 0;
  private slowSamples = 0;

  /** Call when the loop starts, so time spent paused isn't counted. */
  reset() {
    this.frames = 0;
    this.seconds = 0;
    this.slowSamples = 0;
  }

  /** Returns the quality to switch to, or null to keep the current one. */
  sample(frameSeconds: number, current: Quality): Quality | null {
    this.frames++;
    this.seconds += frameSeconds;
    if (this.seconds < SAMPLE_SECONDS) return null;

    const fps = this.frames / this.seconds;
    this.frames = 0;
    this.seconds = 0;
    this.slowSamples = fps < MIN_FPS ? this.slowSamples + 1 : 0;
    if (this.slowSamples < SLOW_SAMPLES) return null;
    this.slowSamples = 0;
    return NEXT_LOWER[current];
  }
}
