# Engine Audit

Phase 0 deliverable. Audit date: 2026-12-16.

| Repository | Role | Commit audited |
| --- | --- | --- |
| [ibra-kdbra/black-hole](https://github.com/ibra-kdbra/black-hole) | Black-hole engine | `e32213d` (v2.7.0) |
| [KyleGough/solar-system](https://github.com/KyleGough/solar-system) | Solar-system foundation | `ac4b49a` (v1.0.0) |

**Method.** Source reading, git history, and comparison against the published Three.js 0.153.0 and 0.185.1 packages. Neither app was installed, built, or run, so performance and visual statements below are predictions from code, not measurements. No upstream code or assets have been copied into this project.

## 1. Summary

- **Both engines can share one renderer, one loop, and one Three.js version.** Neither can be dropped in: each creates its own renderer, loop, controls, and DOM UI at startup.
- **Black hole: good fit.** Its scene modules depend on a small host object, so most can be reused nearly unchanged once `Experience.js` is replaced by our adapter.
- **Solar system: useful, but a real port.** It targets Three.js r153. Against r185, three of its shader files fail to compile and its lighting goes almost black. It has no teardown and breaks server rendering on import.
- **Blocker: the solar-system license is PolyForm Noncommercial 1.0.0.** Whether this portfolio qualifies is doubtful (section 2). Get written permission before copying anything.
- **Most solar-system textures should not ship.** Several have unknown or unverifiable terms. Project planets are fictional, so we do not need real planet maps.

### Decisions needed from the owner

| # | Decision | Recommendation | Blocks |
| --- | --- | --- | --- |
| 1 | Solar-system license | Ask Kyle Gough for written permission to use and adapt the code in this portfolio | Phase 3 |
| 2 | Black-hole provenance | Ask ibra-kdbra to confirm authorship of the 2023 code (section 2) | Not obtainable, per the owner (2026-12-16); recorded in `THIRD_PARTY_NOTICES.md` |
| 3 | Planet surfaces | Our own procedural textures, plus CC BY maps where useful | Phase 3 visuals |

Phases 1 and 2 can start without decision 1.

## 2. Licensing

This is a technical reading, not legal advice.

### Solar system: PolyForm Noncommercial 1.0.0

- Use, modification, and distribution are allowed only for a *permitted purpose*, meaning a noncommercial one. Personal use qualifies only "without any anticipated commercial application".
- `PROJECT_VISION.md` ends the site with an invitation to collaborate. A portfolio meant to win jobs or clients can plausibly be read as commercial. The license text does not address portfolios.
- Deploying the site distributes the code to every visitor's browser, so this is not only about a public repository.
- Any copy must carry the license (or its URL) and this line: `Required Notice: Copyright Kyle Gough (https://kylegough.github.io/solar-system/)`.
- The terms cannot be sublicensed, so ported files could not be relicensed under MIT.
- **Older commits are not a workaround.** The license was added in `ed49058` on 2026-09-06. Earlier commits have no license, which grants no reuse rights.

**License gate: cleared on 2026-12-16 (ADR-006).** The options were to clear it in one of these ways, then record it in `ARCHITECTURE_DECISIONS.md`:

1. **Written permission** from Kyle Gough covering this portfolio (recommended). 103 of the 112 commits are theirs and the rest are bots, so one person can grant it.
2. **An owner decision** that the site is noncommercial, accepting the risk and keeping it true over time.
3. **Independent implementation**: keep the repository as a behavior and design reference, and write our own code from documented techniques, without copying or translating its source.

If permission is refused, option 3 still delivers the same experience. The architecture in section 6 is the same either way.

### Black hole: MIT, with an open provenance question

The current `LICENSE` is MIT and allows our use with the copyright notice retained. Two facts are worth resolving:

- The first code commits (2023-05-13) declared `"license": "UNLICENSED"`. MIT was added on 2026-12-04, with no mention of other authors.
- That first version resembles Bruno Simon's 2022 black-hole material: the same noise bake, disc, distortion, and composition design, and the same `package.json` conventions. His [webgl-black-hole](https://github.com/brunosimon/webgl-black-hole) predates it, is marked `UNLICENSED`, and has no license file.

Direct comparison found **little shared text** with that repository (for example, 2 of 23 distinct disc-shader lines, and those are generic). So this is not evidence of copying from it. Bruno Simon also ran a [2022 workshop](https://brunosimon.notion.site/Awwwards-2022-Workshop-Bruno-Simon-add300a6b00b42fb958ce3722666912c) with downloadable starter and final files; we could not read that page or compare those files.

An MIT grant only covers what its author owns, so ask ibra-kdbra about the origin. Most of the engine (physics, geodesics, jets, tidal disruption) was written in 2026. The files with 2023 origins are the disc, stars, noises, distortion, and composition.

### Solar-system assets

Credits come from the upstream README. "Verified" means we read the terms at the source.

| Asset | Credited source | Terms | Ship? |
| --- | --- | --- | --- |
| Sun, Jupiter, Saturn, Uranus, Neptune maps | Solar System Scope | Verified: CC BY 4.0, commercial use allowed | Yes, with attribution |
| Saturn ring strip | Not named separately | Probably Solar System Scope, unconfirmed | Get it from the source |
| Ganymede | Askaniy (DeviantArt) | Verified: CC BY 3.0 | Yes, with attribution |
| Mercury, Moon, Earth night lights, Phobos, Deimos | NASA and partners | NASA media is generally free to use, but we did not confirm terms per item | After checking each item |
| Venus, Earth, Mars maps, including bump and cloud maps | Planet Pixel Emporium | Site unreachable during the audit | No |
| Io | A phys.org news article | No license stated upstream | No |
| Callisto, Europa, Titan, Triton | Hobby and reference sites | No terms found, or page unreachable | No |
| Background cubemap (6 PNGs) | **No credit at all** | Unknown | No |
| Point-of-interest photos | NASA and partners | Not checked | Not needed |

## 3. Current project

As audited, before Phase 1: the project contained documentation only. There was no `package.json`, source code, or git repository, so there was no build status to report. Local tools: Node 25.1.0, npm 9.9.4. Node 25 is not an LTS release; use an LTS version for the project.

## 4. Black-hole engine

### Structure and dependencies

JavaScript ES modules, about 15 classes and 30 GLSL files. The only runtime dependency is `three` (locked at 0.185.1). It builds with Vite 8 and `vite-plugin-glsl`. All textures are generated at runtime, so there is no asset loading.

### Rendering lifecycle

`new Experience(canvas)` does everything: it creates the renderer, bakes the noise, builds the scenes, UI, and listeners, compiles shaders, and starts its own `requestAnimationFrame` loop.

Each frame:

1. World scene → color target.
2. Deflection masks → single-channel target.
3. Composition pass bends and color-shifts the image around the hole.
4. `UnrealBloomPass`, then a film pass (grain and vignette), to the screen.

In geodesic mode, one full-screen ray-marching quad replaces steps 1–3, with up to 320 steps per pixel. Treat it as a short cinematic moment on strong GPUs, never the default.

### Camera and input

| Source | Behavior | Conflict |
| --- | --- | --- |
| `CameraRig` → `OrbitControls` | Drag and wheel zoom on the canvas | **Captures wheel and touch, so the page cannot scroll** |
| `CameraRig` | Presets, drift, shake, roll, field of view | Competes with `CameraDirector` |
| `UI` | 10+ single-letter global shortcuts, auto-starting tour | Conflicts with our navigation and keyboard access |
| `Inspector` | Hover raycasting | Not needed |
| `Experience` | Reads and writes the URL hash | Conflicts with chapter links |

### Cleanup

`destroy()` exists and covers most GPU resources. From reading the code, it misses:

- the global `keydown` listener and several timers in `UI.js`;
- the `pointerdown` listener in `CameraRig`;
- the composer itself and the film pass material.

Context restoration also looks incomplete. The noise texture is baked once in the constructor and is not re-baked afterwards, so the disc would probably lose its texture. Our adapter must re-bake it.

### What to reuse

| Module | Plan |
| --- | --- |
| `Physics`, `Noises`, `Stars`, `Nebula`, `Disc`, `BlackHole`, `Jets`, `Distortion` | Reuse, keeping logic and GLSL unchanged |
| `TidalDisruption` | Reuse. `Disc`, `Jets`, and bloom read its flare value; triggering is optional |
| `GeodesicView` | Reuse, off by default |
| Composition, bloom, and film setup in `Experience.js` | Move into the adapter, rendering to a target instead of the screen |
| `Experience.js` renderer, loop, listeners, share links, screenshots | Replace with the adapter |
| `CameraRig` | Replace with `CameraDirector`; keep the preset values as waypoint references |
| `UI`, `Inspector`, `style.css` | Leave out |
| `AmbientAudio` | Leave out for now; possible opt-in later |

The last three rows remove upstream features on purpose. They are listed here so that nothing is dropped silently.

**Why this is low risk:** the modules only read `scene`, `renderer`, `params`, `physics`, `noises`, `disc`, `tidal`, and `cameraRig.camera` from the `experience` object they are given. The adapter can supply an object of that shape.

### Phase 2 result (2026-12-16)

The engine now runs behind `BlackHoleEngineAdapter`. With matching settings, image statistics matched the live upstream demo: identical for the ray-traced mode, and within 0.2% for the standard mode. On an Intel Iris Xe at 1280×800 it ran at 60 fps, and the ray-traced mode at 13 fps. It has not been tested on a real phone.

Destroying the engine after a lost-and-restored context logs harmless "object does not belong to this context" warnings from Three.js.

### Phase 3 result (2026-12-16)

- The solar system runs behind `SolarSystemAdapter` on the same renderer and loop. It loads after the black hole is visible.
- Planets come from `src/data/projects.ts`. Surfaces are painted once on the GPU by our own shader, so no image files ship.
- Tested in headless Chrome on Intel Iris Xe: about 60 fps at 1280×800 and 390×844. One 20 fps reading at phone size did not recur.
- Destroying the manager after use, or at any point while loading, leaves 0 geometries and 0 textures.
- Context loss, reduced motion, no WebGL, no JavaScript, keyboard links, and planet clicks were checked.
- Not tested on a real phone.

### Phase 5 result (2026-12-16)

- `TransitionManager` runs the passage on one `progress` value, so it can stop or reverse anywhere. The scenes swap at 0.5 behind a black screen with light streaks, so only one scene is ever rendered.
- Shaders now compile in the background before they are used. On a cold load in headless Chrome, the opening scene appears after about 1 s instead of 6.5 s, and the longest main-thread block fell from about 4.1 s to 0.14 s.
- Three.js makes separate programs for geometry with and without normals, and for canvas and off-screen output. `compileMaterials()` must match the real draw, or the early compile is wasted.
- The passage runs at 60 fps at 1280×800 on Intel Iris Xe, with a worst frame of 25 ms.
- Fixed a bug from Phase 3: camera flights did not turn until their last frame.
- Reduced motion swaps the scenes at once, without the passage.

