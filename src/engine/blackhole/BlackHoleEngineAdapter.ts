import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { bloomMaterials, compileMaterials, waitForPrograms } from "@/engine/shared";
import type { FallingScene, FrameContext, Quality } from "@/experience/types";
import { FallView } from "./FallView";
import BlackHole from "./upstream/BlackHole";
import Disc from "./upstream/Disc";
import Distortion from "./upstream/Distortion";
import GeodesicView from "./upstream/GeodesicView";
import Jets from "./upstream/Jets";
import Nebula from "./upstream/Nebula";
import Noises from "./upstream/Noises";
import Physics from "./upstream/Physics";
import Stars from "./upstream/Stars";
import TidalDisruption from "./upstream/TidalDisruption";
import compositionFragment from "./upstream/shaders/composition/fragment";
import compositionVertex from "./upstream/shaders/composition/vertex";
import filmFragment from "./upstream/shaders/film/fragment";
import filmVertex from "./upstream/shaders/film/vertex";
import noisesFragment from "./upstream/shaders/noises/fragment";
import noisesVertex from "./upstream/shaders/noises/vertex";

/** Upstream defaults, minus settings for its UI, camera, and audio. */
const DEFAULT_PARAMS = {
  massSolar: 4.3e6,
  spin: 0,
  discSpeed: 1,
  doppler: 1,
  redshift: 1,
  turbulence: 1,
  brightness: 1,
  hotSpot: 0,
  palette: "quasar",
  jets: true,
  jetIntensity: 0.7,
  nebula: 0.6,
  geodesic: false,
  lensing: 1,
  aberration: 0.8,
  bloomStrength: 0.5,
  bloomRadius: 0.8,
  bloomThreshold: 0.68,
  grain: 0.65,
  vignette: 0.5,
  timeScale: 1,
};

/**
 * Upstream colors are display values, authored with color management off. We
 * keep it on, so undo the conversion Three.js applies to them.
 */
const displayColor = (hex: string) => new THREE.Color(hex).convertLinearToSRGB();

const SPACE_COLOR = displayColor("#130e16");
const NO_DEFLECTION = new THREE.Color(0, 0, 0);

/** The `experience` object that upstream modules read from. */
interface UpstreamHost {
  params: typeof DEFAULT_PARAMS;
  physics: Physics;
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  noiseTextureType: THREE.TextureDataType;
  cameraRig: { camera: THREE.PerspectiveCamera };
  noises: Noises;
  disc: Disc;
  tidal: TidalDisruption;
}

/** Everything created on the GPU, built once by `init`. */
interface Engine {
  host: UpstreamHost;
  stars: Stars;
  nebula: Nebula;
  blackHole: BlackHole;
  jets: Jets;
  distortion: Distortion;
  geodesic: GeodesicView;
  fall: FallView;
  colorTarget: THREE.WebGLRenderTarget;
  distortionTarget: THREE.WebGLRenderTarget;
  composition: THREE.ShaderMaterial;
  compositionScene: THREE.Scene;
  compositionCamera: THREE.OrthographicCamera;
  composer: EffectComposer;
  renderPass: RenderPass;
  bloomPass: UnrealBloomPass;
  film: THREE.ShaderMaterial;
  filmQuad: FullScreenQuad;
}

/**
 * Runs the upstream black-hole scene on the shared renderer. It replaces the
 * upstream `Experience.js`; its camera rig, UI, inspector, and audio are not
 * included. Output is display-ready: do not color-convert it again.
 *
 * The hole sits at the origin, and the camera must be a direct child of the
 * world (upstream reads its local position).
 */
export class BlackHoleEngineAdapter implements FallingScene {
  private engine: Engine | null = null;
  private time = 0;
  private quality: Quality = "high";
  private width = 1;
  private height = 1;
  private pixelRatio = 1;
  private readonly center = new THREE.Vector3();

  async init(renderer: THREE.WebGLRenderer, signal: AbortSignal) {
    // Upstream bakes its noise while it is being constructed. Compiling that
    // shader first keeps the page responsive.
    const noises = new THREE.ShaderMaterial({
      vertexShader: noisesVertex,
      fragmentShader: noisesFragment,
    });
    const target = new THREE.WebGLRenderTarget(1, 1);
    compileMaterials(renderer, target, [noises], true);
    await waitForPrograms(renderer, signal);

    if (!signal.aborted) {
      const engine = createEngine(renderer);
      this.engine = engine;
      warmUp(engine);
    }
    noises.dispose();
    target.dispose();
    await waitForPrograms(renderer, signal);
  }

  update({ step, camera }: FrameContext) {
    const { engine } = this;
    if (!engine) return;
    const { host } = engine;
    const { params, tidal } = host;

    this.time += step * params.timeScale;
    host.cameraRig.camera = camera;

    engine.stars.update(this.time);
    engine.nebula.update(this.time);
    tidal.update(step, this.time);
    host.disc.update(this.time);
    engine.blackHole.update(camera, this.time);
    engine.jets.update(this.time);
    engine.distortion.update(camera);

    // Lensing bends the image toward the hole's position on screen.
    camera.updateMatrixWorld();
    this.center.set(0, 0, 0).project(camera);
    engine.composition.uniforms.uConvergencePosition.value.set(
      this.center.x * 0.5 + 0.5,
      this.center.y * 0.5 + 0.5,
    );
    // Up close the disc fills the view, so its glow and the grain must ease off.
    const near = engine.fall.ready ? engine.fall.mix : 0;
    engine.bloomPass.strength =
      (params.bloomStrength + tidal.flare * 0.25) * THREE.MathUtils.lerp(1, 0.2, near);
    engine.film.uniforms.uGrain.value = params.grain * THREE.MathUtils.lerp(1, 0.35, near);
    engine.film.uniforms.uTime.value = this.time;
  }

  render(target: THREE.WebGLRenderTarget | null, camera: THREE.PerspectiveCamera) {
    const { engine } = this;
    if (!engine) return;
    const { host, composer, renderPass, fall } = engine;
    const { renderer } = host;

    if (host.params.geodesic) {
      engine.geodesic.update(this.time);
      renderPass.scene = engine.geodesic.scene;
      renderPass.camera = engine.geodesic.camera;
    } else {
      renderPass.scene = engine.compositionScene;
      renderPass.camera = engine.compositionCamera;

      fall.render(renderer, this.time);
      const covered = fall.overlay.visible && fall.mix === 1;
      if (!covered) {
        renderer.setRenderTarget(engine.colorTarget);
        renderer.setClearColor(SPACE_COLOR, 1);
        renderer.render(host.scene, camera);

        renderer.setRenderTarget(engine.distortionTarget);
        renderer.setClearColor(NO_DEFLECTION, 1);
        renderer.render(engine.distortion.scene, camera);
      }
    }

    composer.render();

    engine.film.uniforms.tDiffuse.value = composer.readBuffer.texture;
    renderer.setRenderTarget(target);
    engine.filmQuad.render(renderer);
    renderer.setRenderTarget(null);
  }

  setSize(width: number, height: number, pixelRatio: number) {
    this.width = width;
    this.height = height;
    this.pixelRatio = pixelRatio;
    this.applySize();
  }

  setQuality(quality: Quality) {
    this.quality = quality;
    this.applySize();
  }

  restoreContext() {
    if (!this.engine) return;
    const { noises, renderer } = this.engine.host;
    // The noise is baked once into a render target, which the loss wiped.
    renderer.setRenderTarget(noises.renderTarget);
    renderer.render(noises.scene, noises.camera);
    renderer.setRenderTarget(null);
    warmUp(this.engine);
  }

  async prepareFall(renderer: THREE.WebGLRenderer, signal: AbortSignal) {
    if (!this.engine) return;
    const { fall } = this.engine;
    fall.compile(renderer);
    await waitForPrograms(renderer, signal);
    if (!signal.aborted) fall.ready = true;
  }

  setFall(mix: number, speed: number) {
    if (!this.engine) return;
    this.engine.fall.mix = mix;
    this.engine.fall.speed = speed;
  }

  /** Ray-traced view. Very heavy: use for short moments on strong GPUs. */
  setGeodesic(enabled: boolean) {
    if (this.engine) this.engine.host.params.geodesic = enabled;
  }

  /** Sends in a star that is torn apart and makes the disc flare. */
  triggerTidalDisruption() {
    this.engine?.host.tidal.trigger();
  }

  dispose() {
    const { engine } = this;
    if (!engine) return;
    this.engine = null;

    const { host } = engine;
    const scenes = [
      host.scene,
      engine.distortion.scene,
      engine.geodesic.scene,
      engine.compositionScene,
      host.noises.scene,
    ];
    for (const scene of scenes) {
      scene.traverse((node) => {
        if (node instanceof THREE.Mesh || node instanceof THREE.Points) {
          node.geometry.dispose();
          node.material.dispose();
        }
      });
    }
    // Upstream fills `gradient` in step by step, so its inferred type is empty.
    (host.disc.gradient as unknown as { texture: THREE.Texture }).texture.dispose();
    host.noises.renderTarget.dispose();
    engine.colorTarget.dispose();
    engine.distortionTarget.dispose();
    engine.fall.dispose();
    engine.bloomPass.dispose();
    engine.composer.dispose();
    engine.film.dispose();
    engine.filmQuad.dispose();
  }

  private applySize() {
    if (!this.engine) return;
    const { colorTarget, distortionTarget, composer, bloomPass, fall } = this.engine;
    const width = Math.max(1, Math.floor(this.width * this.pixelRatio));
    const height = Math.max(1, Math.floor(this.height * this.pixelRatio));

    colorTarget.setSize(width, height);
    distortionTarget.setSize(width, height);
    fall.setSize(width, height, this.quality);
    composer.setPixelRatio(this.pixelRatio);
    composer.setSize(this.width, this.height);
    // Bloom is blurry by nature, so low quality can compute it at half size.
    if (this.quality === "low") bloomPass.setSize(width / 2, height / 2);
  }
}

function createEngine(renderer: THREE.WebGLRenderer): Engine {
  const params = { ...DEFAULT_PARAMS };
  // Many mobile GPUs can't render to or smoothly sample 32-bit float textures.
  const canUseFloat =
    renderer.extensions.has("EXT_color_buffer_float") &&
    renderer.extensions.has("OES_texture_float_linear");

  // Upstream modules read each other through the host, so they are attached in
  // the same order as upstream creates them.
  const host = {
    params,
    physics: new Physics(params),
    scene: new THREE.Scene(),
    renderer,
    noiseTextureType: canUseFloat ? THREE.FloatType : THREE.HalfFloatType,
    cameraRig: { camera: new THREE.PerspectiveCamera() },
  } as UpstreamHost;

  host.noises = new Noises(host);
  const stars = new Stars(host);
  const nebula = new Nebula(host);
  host.disc = new Disc(host);
  const blackHole = new BlackHole(host);
  const jets = new Jets(host);
  const distortion = new Distortion(host);
  host.tidal = new TidalDisruption(host);
  host.tidal.star.material.color.convertLinearToSRGB();
  const geodesic = new GeodesicView(host);
  const fall = new FallView(geodesic);

  const colorTarget = new THREE.WebGLRenderTarget(1, 1, { generateMipmaps: false });
  const distortionTarget = new THREE.WebGLRenderTarget(1, 1, {
    generateMipmaps: false,
    format: THREE.RedFormat,
  });
  const composition = new THREE.ShaderMaterial({
    vertexShader: compositionVertex,
    fragmentShader: compositionFragment,
    uniforms: {
      uDefaultTexture: { value: colorTarget.texture },
      uDistortionTexture: { value: distortionTarget.texture },
      uConvergencePosition: { value: new THREE.Vector2(0.5, 0.5) },
      uLensing: { value: params.lensing },
      uAberration: { value: params.aberration },
    },
  });
  const compositionScene = new THREE.Scene();
  compositionScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), composition), fall.overlay);
  const compositionCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  compositionCamera.position.z = 5;

  const composer = new EffectComposer(renderer);
  composer.renderToScreen = false;
  const renderPass = new RenderPass(compositionScene, compositionCamera);
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(1, 1),
    params.bloomStrength,
    params.bloomRadius,
    params.bloomThreshold,
  );
  composer.addPass(renderPass);
  composer.addPass(bloomPass);

  const film = new THREE.ShaderMaterial({
    vertexShader: filmVertex,
    fragmentShader: filmFragment,
    uniforms: {
      tDiffuse: { value: null },
      uTime: { value: 0 },
      uGrain: { value: params.grain },
      uVignette: { value: params.vignette },
    },
    depthTest: false,
    depthWrite: false,
  });

  return {
    host,
    stars,
    nebula,
    blackHole,
    jets,
    distortion,
    geodesic,
    fall,
    colorTarget,
    distortionTarget,
    composition,
    compositionScene,
    compositionCamera,
    composer,
    renderPass,
    bloomPass,
    film,
    filmQuad: new FullScreenQuad(film),
  };
}

/** Compiles shaders up front, except the ray tracer: see prepareFall(). */
function warmUp(engine: Engine) {
  const { host, fall, distortion, compositionScene, compositionCamera, colorTarget } = engine;
  const { renderer, scene, tidal } = host;
  const { camera } = host.cameraRig;

  tidal.points.visible = true;
  tidal.star.visible = true;
  // Programs depend on the output target, so compile with one bound.
  renderer.setRenderTarget(colorTarget);
  renderer.compile(scene, camera);
  renderer.compile(distortion.scene, camera);
  fall.overlay.visible = true;
  renderer.compile(compositionScene, compositionCamera);
  fall.overlay.visible = false;
  compileMaterials(renderer, colorTarget, [...bloomMaterials(engine.bloomPass), engine.film]);
  compileMaterials(renderer, null, [engine.film]);
  tidal.points.visible = !tidal.starAlive && tidal.active;
  tidal.star.visible = tidal.starAlive;
}
