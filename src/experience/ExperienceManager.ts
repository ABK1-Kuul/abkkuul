import * as THREE from "three";
import {
  fallFor,
  fallLens,
  HORIZON,
  LAST_STABLE_ORBIT,
  shownSpeed,
} from "@/engine/blackhole/freefall";
import { nextTask } from "@/engine/shared";
import { CameraDirector, createShot, openingShot, type ShotSource } from "./CameraDirector";
import { ExperienceEmitter } from "./ExperienceEvents";
import { ExploreCamera, GESTURE_GAP_MS, HOLD_MS } from "./ExploreCamera";
import { LabelLayer } from "./LabelLayer";
import { QualityMonitor } from "./QualityMonitor";
import { TransitionManager } from "./TransitionManager";
import type {
  ExperienceAPI,
  ExperienceEvents,
  ExplorableScene,
  ExplorePlace,
  FallingScene,
  FrameContext,
  Quality,
  View,
} from "./types";

const MAX_DELTA = 0.1;
/** Speed of time while a moon is being reached for, so it is easy to catch. */
const SLOW_TIME = 0.15;
/** Radians per pixel when the visitor drags a guided view. */
const GUIDED_TURN = 0.006;

/** Angles for the free camera: from straight above to straight below. */
const ALL_AROUND = { minPolar: 0.04, maxPolar: Math.PI - 0.04 };
/** Around the hole, stay off the poles, where the jets would fill the view. */
const AROUND_HOLE = { minPolar: 0.35, maxPolar: Math.PI - 0.35 };

/** The black-hole scene's Schwarzschild radius, in scene units. */
const HOLE_RADIUS = 0.5;
/**
 * Speed of the final fall, in Schwarzschild radii per light speed, per second.
 * From the last stable orbit to the center takes about five and a half seconds.
 */
const FALL_RATE = 0.62;
/** Where the fall ends and the solar system begins. */
const FALL_END = 0.05;
/** The traced view of the fall fades in between these distances. */
const TRACE_FROM = 14.8;
const TRACE_FULL = 13.2;
/** How much the hole helps someone who zooms in. It grows as they get closer. */
const PULL = 2.5;
/** Milliseconds to fade out before a cut. Matches globals.css. */
const BLINK_MS = 350;

const PIXEL_RATIO_CAP: Record<Quality, number> = { high: 2, medium: 1.5, low: 1 };

export interface ExperienceOptions {
  container: HTMLElement;
  blackHole: FallingScene;
  solarSystem: ExplorableScene;
  /** Label elements by object ID. */
  labels: ReadonlyMap<string, HTMLElement>;
  quality: Quality;
  reducedMotion: boolean;
}

/** Owns the only canvas, renderer, and animation loop. */
export class ExperienceManager implements ExperienceAPI {
  private readonly events = new ExperienceEmitter();
  private readonly abort = new AbortController();
  private readonly container: HTMLElement;
  private readonly blackHole: FallingScene;
  private readonly solarSystem: ExplorableScene;
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly labels: LabelLayer;
  private readonly director = new CameraDirector();
  private readonly monitor = new QualityMonitor();
  private readonly frame: FrameContext;
  private readonly resizeObserver: ResizeObserver;
  private readonly pointer = new THREE.Vector2();
  private readonly transition = new TransitionManager();
  private readonly explore: ExploreCamera;

  private quality: Quality;
  private reducedMotion: boolean;
  private reachingMoon = false;
  /** Current speed of scene time. Always eases, so nothing jumps. */
  private timeScale = 1;
  private started = false;
  private ready = false;
  private solarReady = false;
  /** Loading causes pauses that say nothing about the device's speed. */
  private loading = true;
  private view: View = { scene: "blackhole" };
  /** Focus the camera is arriving at, or leaving from, in the solar system. */
  private arrivalFocus: string | null = null;
  private lastFocus: string | null = null;
  /** The passage now under way leads to the free camera. */
  private arrivalSteering = false;
  private exploring = false;
  private place: ExplorePlace = { hole: true };
  /** What the free camera circles. Follows `place` once the visitor is there. */
  private around: ExplorePlace = { hole: true };
  /** Set on arriving somewhere, so one scroll never crosses two places. */
  private arrivedAt = 0;
  private lastZoom = 0;
  private lastEdge = "";
  /** The hole has taken over: too close to orbit it. */
  private falling = false;
  private lastFallReport = -1;
  /** Set while the screen is dark between two places. */
  private blinkTimer = 0;
  private contextLost = false;
  private destroyed = false;
  private frameId = 0;
  private lastTime = 0;

  /** Throws when WebGL is unavailable. */
  constructor(options: ExperienceOptions) {
    const { container, blackHole, solarSystem, quality, reducedMotion } = options;
    this.container = container;
    this.blackHole = blackHole;
    this.solarSystem = solarSystem;
    this.labels = new LabelLayer(options.labels);
    this.explore = new ExploreCamera((position) => {
      if (!this.around.hole) solarSystem.keepClear(position);
    });
    this.quality = quality;
    this.reducedMotion = reducedMotion;

    // A fresh canvas per instance: a canvas whose context was released on
    // teardown cannot be reused by the next mount.
    this.canvas = document.createElement("canvas");
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.frame = { delta: 0, step: 0, elapsed: 0, camera: this.director.camera };

    this.resizeObserver = new ResizeObserver(this.resize);
  }

  async start() {
    if (this.started || this.destroyed) return;
    this.started = true;

    this.container.appendChild(this.canvas);
    this.canvas.addEventListener("webglcontextlost", this.handleContextLost);
    this.canvas.addEventListener("webglcontextrestored", this.handleContextRestored);
    document.addEventListener("visibilitychange", this.updateLoop);

    try {
      await this.blackHole.init(this.renderer, this.abort.signal);
    } catch (cause) {
      if (this.destroyed) return;
      const error = cause instanceof Error ? cause : new Error(String(cause));
      this.events.emit("error", error);
      return;
    }
    if (this.destroyed) {
      // destroy() ran while init was pending, so release what init created.
      this.blackHole.dispose();
      return;
    }

    this.ready = true;
    this.transition.compile(this.renderer);
    this.blackHole.setQuality(this.quality);
    this.resize();
    this.resizeObserver.observe(this.container);
    this.updateLoop();
    this.events.emit("ready", undefined);
    // Let the opening scene appear before loading the next one.
    await nextTask();
    if (this.destroyed) return;
    await this.startSolarSystem();
    if (!this.destroyed) await this.blackHole.prepareFall(this.renderer, this.abort.signal);
    this.loading = false;
    this.monitor.reset();
  }

  /** Runs after the opening scene is visible, so it never delays it. */
  private async startSolarSystem() {
    try {
      this.solarSystem.setQuality(this.quality);
      await this.solarSystem.init(this.renderer, this.abort.signal);
    } catch (error) {
      // The opening scene still works, so keep it as the backdrop.
      if (!this.destroyed) console.warn("Solar system unavailable:", error);
      this.solarSystem.dispose();
      return;
    }
    if (this.destroyed) {
      this.solarSystem.dispose();
      return;
    }
    this.solarSystem.setQuality(this.quality);
    this.solarReady = true;
    this.resize();
    if (!this.contextLost) this.transition.preload(this.solarSystem, this.director.camera);
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;

    this.abort.abort();
    window.clearTimeout(this.blinkTimer);
    this.stopLoop();
    this.resizeObserver.disconnect();
    document.removeEventListener("visibilitychange", this.updateLoop);
    this.canvas.removeEventListener("webglcontextlost", this.handleContextLost);
    this.canvas.removeEventListener(
      "webglcontextrestored",
      this.handleContextRestored,
    );
    this.events.clear();
    this.labels.hide();

    this.blackHole.dispose();
    this.solarSystem.dispose();
    this.transition.dispose();
    this.renderer.dispose();
    // Browsers cap live contexts, so release this one without waiting for GC.
    if (!this.contextLost) this.renderer.forceContextLoss();
    this.canvas.remove();
  }

  setQuality(quality: Quality) {
    if (this.destroyed || quality === this.quality) return;
    this.quality = quality;
    if (!this.ready) return;
    this.blackHole.setQuality(quality);
    if (this.solarReady) this.solarSystem.setQuality(quality);
    this.resize();
  }

  setView(view: View) {
    const previous = this.view;
    this.view = view;
    if (view.scene === "solar") this.lastFocus = view.focus;
    this.updateFocus();
    if (this.destroyed || !this.ready) return;
    // Opening the panel of the object already in view needs no new flight.
    const sameShot =
      !this.exploring &&
      previous.scene === view.scene &&
      (view.scene === "blackhole" || (previous as typeof view).focus === view.focus);
    if (!sameShot) {
      this.director.resetTurn();
      this.moveCamera();
    }
    this.drawStill();
  }

  setScroll(position: number) {
    if (this.destroyed || this.reducedMotion) return;
    this.director.setLean(position);
  }

  setExploring(exploring: boolean) {
    if (this.destroyed || exploring === this.exploring) return;
    this.exploring = exploring;
    this.director.resetTurn();
    this.goTo({ hole: true });
  }

  turnView(right: number, down: number) {
    if (this.destroyed || this.exploring || this.view.scene !== "solar") return;
    this.director.turnBy(right * GUIDED_TURN, down * GUIDED_TURN);
    this.drawStill();
  }

  look(right: number, down: number) {
    if (!this.canSteer) return;
    this.explore.look(right, down);
    this.drawStill();
  }

  drag(right: number, down: number) {
    if (!this.canSteer) return;
    this.explore.drag(right, down);
    this.drawStill();
  }

  grab() {
    this.explore.grab();
  }

  release(right: number, down: number) {
    if (this.canSteer && !this.reducedMotion) this.explore.release(right, down);
  }

  recenter() {
    if (!this.canSteer) return;
    this.explore.recenter();
    this.drawStill();
  }

  zoom(factor: number) {
    if (this.destroyed || !this.steering || this.blinkTimer !== 0) return;
    const now = performance.now();
    const sameGesture = now - this.lastZoom < GESTURE_GAP_MS;
    this.lastZoom = now;
    if (this.arrivedAt !== 0) {
      if (sameGesture && now - this.arrivedAt < HOLD_MS) return;
      this.arrivedAt = 0;
    }
    if (this.place.hole) {
      if (this.transition.progress === 0) this.zoomAtHole(factor);
    } else if (this.transition.progress === 1 && this.explore.zoom(factor)) {
      // Pulling away always leads one level up.
      if (this.place.id === null) this.pullOut();
      else this.travel(null);
    }
    this.drawStill();
  }

  travel(id: string | null) {
    if (!this.steering || !this.solarReady) return;
    if (!this.place.hole && this.place.id === id) return;
    this.goTo({ hole: false, id });
  }

  pullOut() {
    if (!this.canSteer || this.place.hole) return;
    // Without motion there is no way to show it, so cut.
    if (this.reducedMotion || this.transition.progress < 1) return this.goTo({ hole: true });
    this.enter({ hole: true });
  }

  choose(id: string) {
    if (!this.canSteer || this.place.hole) return false;
    // Moons and the star open their card. So does the place already in view.
    if (id === "star" || id.includes("/") || id === this.place.id) return false;
    this.travel(id);
    return true;
  }

  pickAt(clientX: number, clientY: number) {
    if (this.destroyed || this.transition.progress < 1 || this.blinkTimer !== 0) return null;
    const rect = this.container.getBoundingClientRect();
    this.pointer.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((clientY - rect.top) / rect.height) * 2,
    );
    return this.solarSystem.pick(this.pointer, this.director.camera);
  }

  setHighlight(id: string | null) {
    if (this.destroyed) return;
    this.solarSystem.setHighlight(id);
    this.labels.highlight(id);
    this.reachingMoon = id?.includes("/") ?? false;
    this.drawStill();
  }

  /** Reduced motion draws still frames on demand instead of looping. */
  setReducedMotion(reduced: boolean) {
    if (this.destroyed || reduced === this.reducedMotion) return;
    this.reducedMotion = reduced;
    // Finish any flight at once; without a loop it would stop halfway.
    if (reduced) {
      this.director.setLean(0);
      this.moveCamera();
    }
    this.updateLoop();
    this.drawStill();
  }

  on<K extends keyof ExperienceEvents>(
    type: K,
    listener: (payload: ExperienceEvents[K]) => void,
  ) {
    return this.events.on(type, listener);
  }

  private readonly resize = () => {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (!this.ready || width === 0 || height === 0) return;

    const pixelRatio = Math.min(
      window.devicePixelRatio,
      PIXEL_RATIO_CAP[this.quality],
    );
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height);
    this.director.setSize(width, height);
    this.explore.setHeight(height);
    this.transition.setSize(width, height, pixelRatio);
    this.blackHole.setSize(width, height, pixelRatio);
    if (this.solarReady) this.solarSystem.setSize(width, height, pixelRatio);
    // Resizing clears the canvas; redraw now so it never flashes empty.
    this.draw(0);
  };

  private readonly updateLoop = () => {
    const shouldRun =
      this.ready &&
      !this.contextLost &&
      !this.reducedMotion &&
      document.visibilityState === "visible";

    if (!shouldRun) {
      this.stopLoop();
    } else if (this.frameId === 0) {
      this.lastTime = performance.now();
      this.monitor.reset();
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private stopLoop() {
    cancelAnimationFrame(this.frameId);
    this.frameId = 0;
  }

  private readonly tick = (now: number) => {
    this.frameId = requestAnimationFrame(this.tick);
    const seconds = Math.max((now - this.lastTime) / 1000, 0);
    this.lastTime = now;
    this.draw(Math.min(seconds, MAX_DELTA));

    if (this.loading) return;
    const lowerQuality = this.monitor.sample(seconds, this.quality);
    if (lowerQuality) this.setQuality(lowerQuality);
  };

  private draw(delta: number) {
    if (this.contextLost) return;
    this.frame.delta = delta;
    const speed = this.reachingMoon ? SLOW_TIME : 1;
    this.timeScale = THREE.MathUtils.damp(this.timeScale, speed, 6, delta);
    this.frame.step = delta * this.timeScale;
    this.frame.elapsed += this.frame.step;
    if (this.blinkTimer === 0) this.updatePassage(delta);
    this.explore.update(delta);
    this.updateFall(delta);
    this.reportEdge();

    const { transition, director } = this;
    const inSolar = transition.scene === "solar";
    const scene = inSolar ? this.solarSystem : this.blackHole;
    // Planets move before the camera, which follows them. The black hole reads
    // the camera, so there the order is reversed.
    if (inSolar) scene.update(this.frame);
    director.update(this.frame.elapsed, delta);
    if (!inSolar) scene.update(this.frame);

    if (transition.active) transition.render(this.renderer, scene, director.camera);
    else scene.render(null, director.camera);

    if (transition.progress === 1) {
      const { clientWidth, clientHeight } = this.container;
      const size = { width: clientWidth, height: clientHeight };
      const covered = !this.steering;
      this.labels.update(this.solarSystem, director.camera, size, covered);
    } else {
      this.labels.hide();
    }
  }

  /** Moves the passage along and gives the camera the shot for each part. */
  private updatePassage(delta: number) {
    const { transition, director } = this;
    const before = transition.progress;
    // Until the solar system has loaded, stay with the black hole.
    const toSolar = this.wantsSolar;
    if (this.reducedMotion) transition.progress = toSolar ? 1 : 0;
    else transition.advance(delta, toSolar);
    const after = transition.progress;
    if (after === before) return;

    if (after === 0 || after === 1) this.arrivedAt = performance.now();
    if (after === 0) {
      this.moveCamera(true);
    } else if (after === 1) {
      // The visitor may have scrolled on during the passage.
      const moved =
        before >= 0.5 &&
        (this.steering !== this.arrivalSteering ||
          (!this.steering && this.lastFocus !== this.arrivalFocus));
      this.moveCamera(this.reducedMotion || !moved);
    } else if (before === 1) {
      // Leaving: join the passage smoothly, even in the middle of a flight.
      director.flyTo(this.arrival());
    } else if (after >= 0.5 && before < 0.5) {
      director.cutTo(this.arrival());
    } else if (after < 0.5 && (before === 0 || before >= 0.5)) {
      // Out of the solar system, the visitor comes to rest before the hole.
      if (this.steering) this.beginPlace();
      director.cutTo(transition.fallShot(this.steering ? this.steeredShot : openingShot));
    }
  }

  /** Whether the visitor's own camera applies. An open panel takes over. */
  private get steering() {
    const selected = this.view.scene === "solar" && this.view.selected;
    return this.exploring && !selected;
  }

  /** Whether the visitor can turn the view right now. */
  private get canSteer() {
    const between = this.place.hole && this.transition.progress > 0;
    return (
      !this.destroyed && this.steering && !this.falling && !between && this.blinkTimer === 0
    );
  }

  /** Whether the current view is in the solar system. */
  private get wantsSolar() {
    if (!this.solarReady) return false;
    return this.steering ? !this.place.hole : this.view.scene === "solar";
  }

  /** The shot that rushes into the solar system, to wherever it leads now. */
  private arrival() {
    this.arrivalFocus = this.lastFocus;
    this.arrivalSteering = this.steering;
    const shot = this.steering ? this.steeredShot : this.solarShot(this.arrivalFocus);
    return this.transition.arrivalShot(shot);
  }

  /** Goes to a place to explore, or back to the page's own view. */
  private goTo(place: ExplorePlace) {
    this.enter(place);
    if (!this.ready) return;
    const { progress } = this.transition;
    if (progress === (this.wantsSolar ? 1 : 0)) {
      this.beginPlace();
      this.moveCamera();
      this.drawStill();
    } else {
      this.blink();
    }
  }

  private enter(place: ExplorePlace) {
    this.place = place;
    this.falling = false;
    this.lastFallReport = -1;
    this.arrivedAt = performance.now();
    this.updateFocus();
    this.events.emit("place", place);
  }

  /** Cuts to the other scene behind a short fade. */
  private blink() {
    const cut = () => {
      this.blinkTimer = 0;
      this.canvas.style.opacity = "";
      this.transition.progress = this.wantsSolar ? 1 : 0;
      this.beginPlace();
      this.moveCamera(true);
      this.drawStill();
    };
    window.clearTimeout(this.blinkTimer);
    if (this.reducedMotion) return cut();
    this.canvas.style.opacity = "0";
    this.blinkTimer = window.setTimeout(cut, BLINK_MS);
  }

  /** Points the free camera at the current place. */
  private beginPlace() {
    if (!this.exploring) return;
    const { place } = this;
    this.around = place;
    const limits = place.hole
      ? this.holeLimits()
      : { ...ALL_AROUND, ...this.solarSystem.getSurroundings(place.id) };
    this.explore.begin(
      place.hole ? openingShot : this.solarShot(place.id ?? "system"),
      limits,
      createShot(),
    );
  }

  private holeLimits() {
    const { clientWidth, clientHeight } = this.container;
    const start = 10.5 * THREE.MathUtils.clamp(clientHeight / clientWidth, 1, 1.8);
    return { ...AROUND_HOLE, min: 0, max: start * 1.25, start, surface: 0 };
  }

  private zoomAtHole(factor: number) {
    const { explore } = this;
    const radius = explore.distance / HOLE_RADIUS;
    if (!this.falling) {
      explore.zoom(factor < 1 ? factor ** (1 + PULL / radius) : factor);
    } else if (factor < 1 || radius > HORIZON) {
      // Engines can still win, up to the horizon. Past it, nothing can.
      explore.setDistance(radius * factor ** 1.5 * HOLE_RADIUS);
    }
  }

  /** Runs the fall into the hole, and shows it as a falling observer sees it. */
  private updateFall(delta: number) {
    const { explore, blackHole } = this;
    const atHole = this.exploring && this.place.hole && this.blinkTimer === 0;
    if (!atHole || this.transition.progress > 0) {
      blackHole.setFall(0, 0);
      return;
    }
    let radius = explore.distance / HOLE_RADIUS;
    if (radius >= LAST_STABLE_ORBIT) this.falling = false;
    else if (!this.solarReady) explore.setDistance(LAST_STABLE_ORBIT * HOLE_RADIUS);
    else if (this.reducedMotion) return this.goTo({ hole: false, id: null });
    else this.falling = true;

    if (this.falling) {
      radius = fallFor(radius, delta * FALL_RATE);
      if (radius < FALL_END) return this.emerge();
      explore.setDistance(radius * HOLE_RADIUS);
    }
    const mix = 1 - THREE.MathUtils.smoothstep(radius, TRACE_FULL, TRACE_FROM);
    blackHole.setFall(mix, shownSpeed(radius));

    const report = Math.round(radius * 10);
    if (report !== this.lastFallReport) {
      this.lastFallReport = report;
      this.events.emit("fall", { distance: radius });
    }
  }

  /** Out of the hole and into the solar system. This part is fiction. */
  private emerge() {
    this.enter({ hole: false, id: null });
    this.blackHole.setFall(0, 0);
    this.beginPlace();
    this.transition.progress = 0.5;
    this.director.cutTo(this.arrival());
  }

  private reportEdge() {
    const atEdge = this.steering && !this.place.hole && this.transition.progress === 1;
    const { reached, pulled } = this.explore.edge;
    const edge = { reached: atEdge && reached, pulled: atEdge ? Math.round(pulled * 20) / 20 : 0 };
    const key = `${edge.reached} ${edge.pulled}`;
    if (key === this.lastEdge) return;
    this.lastEdge = key;
    this.events.emit("edge", edge);
  }

  /** The free camera's shot. Near the hole, the lens widens to take it in. */
  private readonly steeredShot: ShotSource = (shot) => {
    this.explore.shot(shot);
    if (!this.around.hole) return;
    const radius = this.explore.distance / HOLE_RADIUS;
    const { clientWidth, clientHeight } = this.container;
    const { degToRad, radToDeg } = THREE.MathUtils;
    const fit = Math.min(1, clientWidth / clientHeight);
    shot.fov = radToDeg(fallLens(radius, fit, degToRad(shot.fov)));
  };

  /** Sends the camera to the current view. During a passage, it waits. */
  private moveCamera(cut = this.reducedMotion) {
    if (this.blinkTimer !== 0 || this.transition.progress !== (this.wantsSolar ? 1 : 0)) return;
    const guided = this.view.scene === "solar" ? this.solarShot(this.view.focus) : openingShot;
    const shot = this.steering ? this.steeredShot : guided;
    if (cut) this.director.cutTo(shot);
    else this.director.flyTo(shot);
  }

  private updateFocus() {
    if (this.steering) {
      this.solarSystem.setFocus(this.place.hole ? null : (this.place.id ?? "system"), false);
    } else if (this.view.scene === "solar") {
      this.solarSystem.setFocus(this.view.focus, this.view.selected ?? false);
    } else {
      this.solarSystem.setFocus(null, false);
    }
  }

  private solarShot(focus: string | null): ShotSource {
    return (shot) => this.solarSystem.getShot(focus, shot);
  }

  /** Shows a change right away when no loop is running to pick it up. */
  private drawStill() {
    if (this.ready && this.frameId === 0) this.draw(0);
  }

  private readonly handleContextLost = (event: Event) => {
    // Without this the browser never offers the context back.
    event.preventDefault();
    this.contextLost = true;
    this.updateLoop();
    this.events.emit("contextlost", undefined);
  };

  private readonly handleContextRestored = () => {
    this.contextLost = false;
    if (this.ready) {
      this.blackHole.restoreContext();
      // Also while it is still loading, or its planets would stay unpainted.
      this.solarSystem.restoreContext();
      this.resize();
    }
    this.updateLoop();
    this.events.emit("contextrestored", undefined);
  };
}
