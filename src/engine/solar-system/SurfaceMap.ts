import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import type { PlanetAppearance, SurfaceStyle } from "@/types/celestial";
import { bakeFragment, screenVertex } from "./shaders";

const STYLE_INDEX: Record<SurfaceStyle, number> = { terrain: 0, banded: 1, cracked: 2, cratered: 3 };

export interface Pattern
  extends Pick<
    PlanetAppearance,
    "style" | "palette" | "seed" | "contrast" | "storm" | "polarIce"
  > {
  /** Cratered worlds: one side is nearly black. */
  twoFaced?: boolean;
  /** Cracked worlds: thin lines on smooth ground. */
  fine?: boolean;
}

/** A generated map of color (rgb) and height (a), painted once on the GPU. */
export class SurfaceMap {
  /** Compile this before calling paint(). */
  readonly material: THREE.ShaderMaterial;
  /** Distance between the samples used to find slopes. */
  readonly texel: THREE.Vector2;
  private readonly target: THREE.WebGLRenderTarget;
  private readonly quad: FullScreenQuad;

  constructor(pattern: Pattern, width: number) {
    this.texel = new THREE.Vector2(1.5 / width, 3 / width);
    this.target = new THREE.WebGLRenderTarget(width, width / 2, {
      type: THREE.HalfFloatType,
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      wrapS: THREE.RepeatWrapping,
      anisotropy: 4,
    });
    this.material = new THREE.ShaderMaterial({
      defines: { STYLE: STYLE_INDEX[pattern.style] },
      vertexShader: screenVertex,
      fragmentShader: bakeFragment,
      uniforms: {
        uSeed: { value: pattern.seed },
        uPalette: { value: pattern.palette.map((hex) => new THREE.Color(hex)) },
        uContrast: { value: pattern.contrast ?? 1 },
        uStorm: { value: pattern.storm ? 1 : 0 },
        uPolarIce: { value: pattern.polarIce ? 1 : 0 },
        uFine: { value: pattern.fine ? 1 : 0 },
        uTwoFaced: { value: pattern.twoFaced ? 1 : 0 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.material);
  }

  get texture() {
    return this.target.texture;
  }

  /** Call again after a lost context. */
  paint(renderer: THREE.WebGLRenderer) {
    renderer.setRenderTarget(this.target);
    this.quad.render(renderer);
    renderer.setRenderTarget(null);
  }

  dispose() {
    this.target.dispose();
    this.material.dispose();
    this.quad.dispose();
  }
}
