import * as THREE from "three";
import type { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

/** The parts of Three.js's internal WebGLProgram used here. */
interface Program {
  isReady(): boolean;
  getUniforms(): unknown;
}

/**
 * Waits for the driver to finish compiling, so the first frame doesn't stall.
 * Unlike WebGLRenderer.compileAsync, this can be cancelled.
 */
export async function waitForPrograms(renderer: THREE.WebGLRenderer, signal: AbortSignal) {
  const programs = () => (renderer.info.programs ?? []) as unknown as Program[];
  while (!signal.aborted && programs().some((program) => !program.isReady())) {
    await nextTask();
  }
