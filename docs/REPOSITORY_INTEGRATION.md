# Repository Integration Strategy

## Existing black-hole engine

Selected repository:
https://github.com/ibra-kdbra/black-hole

The repository describes a Three.js / GLSL black-hole experience with real-time and geodesic rendering paths, an accretion disc, lensing effects, camera controls, and a guided experience.

Treat this as an upstream engine to audit and adapt—not as a complete portfolio application.

## Solar-system foundation

Selected repository:
https://github.com/KyleGough/solar-system

Adapt its source (body hierarchy, scale model, orbit trails, atmosphere and ring shaders, focus flights) into `src/engine/solar-system/`. Do not embed its Vite app or carry over its DOM UI.

Its public license is PolyForm Noncommercial 1.0.0; the owner has direct permission from the author (ADR-006). Its textures come from many sources with separate terms, so check each one in `THIRD_PARTY_NOTICES.md`.

## Candidates considered and not selected

Audit notes are in `docs/ENGINE_AUDIT.md`. These remain references only:

1. https://github.com/OG-Dhai/solar-system-simulator
   - Useful to inspect: modular planet/moon organization, orbital calculations, GLSL materials.
2. https://github.com/anujyadav-dev/solar-system-3d
   - Useful to inspect: procedural planet texture techniques and compact Three.js implementation.
3. https://github.com/CKret/SOL-Solar-System-Simulation
   - Useful to inspect: scene organization, trajectories, mobile controls, and broader simulation features.

Official Three.js examples:
https://threejs.org/examples/

