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

