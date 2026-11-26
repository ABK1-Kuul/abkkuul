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
  // The first read of a program waits for the GPU, so spread those reads out.
  for (const program of [...programs()]) {
    if (signal.aborted) return;
    const start = performance.now();
    program.getUniforms();
    if (performance.now() - start > 4) await nextTask();
  }
}

/** Lets the page paint and respond before more work. */
export const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 16));

/**
 * Starts compiling full-screen materials, which WebGLRenderer.compile can't
 * find by itself. Programs depend on where they draw, so pass the target they
 * will be used with (`null` for the canvas). They also depend on whether the
 * geometry has normals: FullScreenQuad has none, which is the default here.
 */
