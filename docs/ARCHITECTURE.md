# Architecture

## High-level ownership

### Next.js / React

Owns:
- route and page shell;
- semantic content and accessible DOM;
- intro, discovery, navigation, and contact UI;
- form validation and submission integration;
- application state that is meaningful to the interface.

### Three.js experience layer

Owns:
- renderer, scene, camera, lights;
- black-hole and solar-system scene objects;
- animation/update loop;
- materials, shaders, particles, and post-processing;
- raycasting and 3D selection;
- camera transitions and scene transitions.

React must not own individual meshes or other mutable Three.js objects.

## Target directory layout

```text
src/
  app/
    layout.tsx
    page.tsx
    globals.css

  experience/
    ExperienceCanvas.tsx
    ExperienceManager.ts
    ExperienceState.ts
    ExperienceEvents.ts
    CameraDirector.ts
    ScrollDirector.ts
    TransitionManager.ts
    types.ts

  engine/
    blackhole/
      BlackHoleEngineAdapter.ts
      [adapted upstream modules]
    solar-system/
      SolarSystemAdapter.ts
      SolarSystem.ts
      SolarSystemFactory.ts
      CelestialBody.ts
      Star.ts
      Planet.ts
      Moon.ts
      Orbit.ts
      PlanetMaterials.ts
      SolarSystemInteraction.ts
    shared/
      Renderer.ts
      SceneManager.ts
      AssetManager.ts
      QualityManager.ts

  components/
    overlays/
      IntroOverlay.tsx
      DiscoveryPanel.tsx
      ProfilePanel.tsx
      ContactPanel.tsx
    navigation/
      JourneyProgress.tsx
      ChapterNavigation.tsx
    ui/
      GlassPanel.tsx
      ActionButton.tsx

  data/
    profile.ts
    projects.ts
    skills.ts
    experience.ts

  types/
    celestial.ts
    portfolio.ts
```

This is a target, not a requirement to create empty files in advance. Add files when their responsibilities are implemented.

## Engine lifecycle

`ExperienceCanvas.tsx` should be a client component. It should:
1. create the experience after the DOM container is mounted;
2. pass the container and configuration to `ExperienceManager`;
3. subscribe to typed experience events;
4. clean up subscriptions and call `destroy()` on unmount;
5. avoid creating a second engine during React development remounts without cleaning up the first.

`ExperienceManager` coordinates the renderer, scene modules, camera director, scroll director, and transition manager. It should expose a small public API to React rather than leaking internal Three.js objects.

## Suggested public bridge

```ts
export interface ExperienceAPI {
  start(): void;
  destroy(): void;
  setGuidedProgress(progress: number): void;
  setCameraMode(mode: "guided" | "free"): void;
  focusObject(id: string): void;
  clearSelection(): void;
  resize(): void;
  setQuality(quality: "high" | "medium" | "low"): void;
}
```

Both upstream engines sit behind this API. `docs/ENGINE_AUDIT.md` defines the internal scene-module contract that each adapter implements.

## State and events

Use React state for visible UI state, such as:
- current chapter;
- selected object ID;
- whether a discovery panel is open;
- guided/free mode;
- loading/error/fallback status.

Use imperative engine state for:
- camera transforms;
- mesh transforms;
- shader uniforms;
- particle buffers;
- animation clocks.

Use typed events to bridge the two. Example event names:
- `chapterchange`
- `objectselect`
- `objectdeselect`
- `transitionstart`
- `transitionend`
- `qualitychange`
- `engineerror`

