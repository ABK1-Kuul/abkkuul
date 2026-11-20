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
