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

## Mandatory due diligence before reuse

For each repository, Claude must inspect:
- license file and license compatibility;
- package dependencies and exact Three.js version;
- module format and bundler assumptions;
- renderer ownership and animation loop;
- scene/camera/control architecture;
- asset sources and asset licenses;
- whether code is modular enough to extract;
- whether it introduces a second renderer or conflicting controls;
- maintenance status and known issues.

Do not infer a license from a repository description or assume that public GitHub code is automatically reusable.

## Preferred integration approach

1. Keep the black-hole engine isolated in `src/engine/blackhole/`.
2. Create a small adapter that exposes initialization, update/render coordination, resize, input enable/disable, and destruction.
3. Adapt the selected solar-system source into `src/engine/solar-system/` behind its own adapter, on the same renderer, loop, and Three.js version.
4. Take only useful, license-compatible techniques from the repositories that were not selected.
5. Reimplement small pieces cleanly when copying would create tight coupling or incompatible dependencies.
6. Keep a record of reused code, upstream URL, license, and required attribution in `THIRD_PARTY_NOTICES.md`.

## Avoid

- importing a complete second app into the Next.js app;
- running two full-screen WebGL canvases;
- copying large minified files without understanding them;
- mixing incompatible Three.js versions;
- adding a large dependency solely for a small helper;
- using third-party textures without checking redistribution terms.

## Expected outcome

The portfolio owns its scene composition, camera choreography, UI, and content model. Upstream projects contribute selected reusable techniques or isolated modules where technically and legally appropriate.
