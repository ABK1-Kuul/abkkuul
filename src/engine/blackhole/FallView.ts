import * as THREE from "three";
import { compileMaterials } from "@/engine/shared";
import type GeodesicView from "./upstream/GeodesicView";

/**
 * Changes to the upstream ray tracer, as [find, replace]. It stays unmodified
 * on disk. With `uInfall` and `uThermal` at 0 it draws the same image as before.
 */
const PATCHES: readonly [string, string][] = [
  // What a falling observer sees. See freefall.ts for the physics.
  [
    "uniform float uSpinA; ",
    "uniform float uInfall;\nuniform float uThermal;\nfloat rayEnergy;\nfloat raySpin;\nuniform float uSpinA; ",
  ],
  // The gas glows as hot matter does. Shifted thermal light is still thermal
  // light, only hotter or cooler, so one temperature gives color and strength.
  [
    "vec4 discSample(vec3 point, vec3 photonDirection) {",
    `/** Planck's law for red, green and blue, where 6500 K is white. */
vec3 thermal(float kelvin) {
  const vec3 k = 14388.0 / vec3(0.61, 0.55, 0.465);
  return (exp(k / 6500.0) - 1.0) / (exp(min(k / max(kelvin, 400.0), 60.0)) - 1.0);
}

vec4 discSample(vec3 point, vec3 photonDirection) {`,
  ],
  [
    "  color.rgb *= uBrightness;",
    `  color.rgb *= uBrightness;

  if(uThermal > 0.5) {
    // Exact shift from gas on a circular orbit to the falling observer.
    float turning = sqrt(0.5 * uRs / r3);
    float shift = sqrt(max(1.0 - 1.5 * uRs / radius, 0.0)) / max(rayEnergy + turning * raySpin, 0.02);
    // A thin disc cools outward as r^(-3/4). The scale is chosen for the eye.
    float kelvin = 4700.0 * pow(uInnerRadius / radius, 0.75) * (0.5 + 0.5 * noiseLength);
    // The exposure adapts to the growing light, as eyes do.
    float exposure = mix(3.0, 22.0, smoothstep(2.5, 13.0, length(uCameraPosition) / uRs));
    vec3 light = thermal(kelvin * shift) * exposure;
    light *= 0.66 / (1.0 + max(light.r, max(light.g, light.b)));
    color.rgb = pow(light, vec3(1.0 / 2.2));
  }`,
  ],
  [
    "vec4 marchSchwarzschild(vec3 position, vec3 velocity) {",
    `vec4 marchSchwarzschild(vec3 position, vec3 velocity) {
  vec3 up = normalize(position);
  float energy = 1.0 + uInfall * dot(velocity, up);
  // No light reaches the observer from here: it would come out of the hole.
  if (energy <= 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
  velocity += uInfall * up;
  rayEnergy = energy;
  raySpin = cross(position, velocity).y;`,
  ],
  // From inside the horizon, light from outside can still be traced back out.
  [
    `    if(r < uRs) break;

    if(r > uEscapeRadius) {
      escaped = true;
      break;
    }

    float dl = clamp(r * 0.08, 0.025, 0.55);`,
    `    if(r < uRs && dot(position, velocity) < 0.0) break;

    if(r > uEscapeRadius) {
      escaped = true;
      break;
    }

    float dl = r < 8.0 ? clamp(r * 0.08, 0.0005, 0.55) : r * 0.08;`,
  ],
  // Falling shifts starlight too.
  [
    `    accumulated += transmittance * background(normalize(velocity));

  return vec4(accumulated, 1.0);
}

void main() {`,
    `{
    float shift = clamp(1.0 / energy, 0.4, 2.5);
    vec3 sky = background(normalize(velocity));
    accumulated += transmittance * sky * pow(vec3(shift), vec3(0.6, 1.2, 1.8));
  }

  return vec4(min(accumulated, 1.0), 1.0);
}

void main() {`,
  ],
];

/** The ray tracer is heavy, so it draws at most this many pixels. */
const MAX_PIXELS = { high: 320_000, medium: 210_000, low: 120_000 };

/**
 * The view while falling in, computed by tracing light through curved space.
 * It is drawn small and laid over the ordinary scene.
 */
export class FallView {
  /** Set once its shader is ready. */
  ready = false;
  /** 0 hides it, 1 covers the ordinary scene. */
  mix = 0;
  readonly overlay: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
  });

  constructor(private readonly tracer: GeodesicView) {
    const { material } = tracer;
    for (const [find, replace] of PATCHES) {
      if (!material.fragmentShader.includes(find)) {
        throw new Error(`The black hole's ray tracer has changed: ${find.slice(0, 60)}`);
      }
      material.fragmentShader = material.fragmentShader.replace(find, replace);
    }
    Object.assign(material.uniforms, { uInfall: { value: 0 }, uThermal: { value: 0 } });

    this.overlay = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader:
          "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: `uniform sampler2D tView; uniform float uMix; varying vec2 vUv;
          void main() {
            gl_FragColor = vec4(texture2D(tView, vUv).rgb, uMix);
          }`,
        uniforms: { tView: { value: this.target.texture }, uMix: { value: 0 } },
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.overlay.frustumCulled = false;
    this.overlay.renderOrder = 1;
    this.overlay.visible = false;
  }

  /** Speed of the fall, where 1 is light speed. */
  set speed(value: number) {
    this.uniforms.uInfall.value = value;
  }

  private get uniforms() {
    return this.tracer.material.uniforms as Record<string, THREE.IUniform>;
  }

  compile(renderer: THREE.WebGLRenderer) {
    compileMaterials(renderer, this.target, [this.tracer.material], true);
  }

  setSize(width: number, height: number, quality: keyof typeof MAX_PIXELS) {
    const scale = Math.min(1, Math.sqrt(MAX_PIXELS[quality] / (width * height)));
    this.target.setSize(
      Math.max(1, Math.round(width * scale)),
      Math.max(1, Math.round(height * scale)),
    );
  }

  render(renderer: THREE.WebGLRenderer, time: number) {
    this.overlay.visible = this.ready && this.mix > 0;
    if (!this.overlay.visible) return;
    this.overlay.material.uniforms.uMix.value = this.mix;
    this.tracer.update(time);
    this.uniforms.uThermal.value = 1;
    renderer.setRenderTarget(this.target);
    renderer.render(this.tracer.scene, this.tracer.camera);
    this.uniforms.uThermal.value = 0;
    renderer.setRenderTarget(null);
  }

  dispose() {
    this.target.dispose();
  }
}
