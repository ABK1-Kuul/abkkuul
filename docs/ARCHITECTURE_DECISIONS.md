# Architecture Decisions

Record major technical decisions here. Add a date and rationale when a decision is made.

## ADR-001 — React owns UI; Three.js owns the 3D world

**Decision:** React renders semantic DOM and UI. Three.js manages scene objects and rendering.

**Reason:** Keeps UI accessible and maintainable while preserving imperative control of the 3D engine.

## ADR-002 — One primary renderer

**Decision:** Use one primary WebGL renderer/canvas and a coordinated render loop.

**Reason:** Makes the black-hole-to-solar-system transition, camera coordination, and performance management more predictable.

## ADR-003 — Keep the black-hole engine isolated

**Decision:** Adapt the selected black-hole repository behind an adapter rather than rewriting it immediately.

**Reason:** Preserves its specialized shaders and rendering logic while creating a stable integration boundary.

## ADR-004 — Art-directed solar-system scale

**Decision:** Use visually meaningful, non-astronomical scale and spacing.

**Reason:** The portfolio must be explorable and legible. Projects need to be visible and selectable.

## ADR-005 — Data-driven portfolio objects

**Decision:** Project, skill, profile, and experience content lives in typed data files.

**Reason:** Separates content from rendering and allows the owner to update portfolio information without rewriting scene logic.

## ADR-006 — KyleGough/solar-system is the solar-system foundation (2026-12-16)

**Decision:** Adapt https://github.com/KyleGough/solar-system into `src/engine/solar-system/`. Do not embed its Vite app. The black-hole engine remains https://github.com/ibra-kdbra/black-hole.

**Reason:** Owner's selection. Its body hierarchy, focus flights, orbit trails, and atmosphere shaders match the planned experience.

**License gate status:** CLEARED on 2026-12-16 by the owner.

- The owner states that they contacted Kyle Gough personally, and that Kyle granted full permission and sent the updated license now in the local `solar-system-master/LICENSE`. The owner accepts the risk.
- The public repository still showed PolyForm Noncommercial 1.0.0 on that date. Keep Kyle's original message as the record of the grant.
- The permission covers Kyle's own work. Textures made by others keep their own terms; see `THIRD_PARTY_NOTICES.md`.

## ADR-007 — Integration architecture (2026-12-16)

**Decision:** Approved by the owner, as described in `docs/ENGINE_AUDIT.md`, section 7:

- Pin Three.js 0.185.1 for both engines and port the solar-system code to it.
- Use separate `THREE.Scene` objects, each rendered to a target by one renderer and mixed in a final pass.
- Keep Three.js color management enabled globally.
- Store shaders as TypeScript string modules instead of adding a GLSL bundler plugin.
- Use procedural or self-made planet surfaces, plus CC BY textures where useful.

## ADR-008 — Panel selection lives in the URL

**Decision:** Each discovery panel is a server-rendered `<dialog>`, and the URL fragment names the open one. The panel and the camera both follow the fragment; neither keeps its own copy of the selection.

**Reason:** They cannot get out of step, Back closes a panel, panels can be shared as links, and `<dialog>` provides focus trapping and Escape. All content is in the HTML, and shows in the page when JavaScript is off.

**Consequence:** Open a panel by changing the fragment, through a link or `openPanelFor()`. Never call `showModal()` directly.

## ADR-009 — Native scrolling with settled camera stops (2026-12-16)

**Decision:** The page scrolls natively, without a scroll library. Each page section is a stop, and reaching it starts a timed camera flight. Within a stop, scrolling only turns and moves the camera slightly.

**Reason:** A camera tied directly to scroll position could be left in an unfinished state, such as the dark middle of the black-hole passage. Timed flights always finish, can be interrupted, and never hold up scrolling.

**Consequence:** There is no separate `ScrollDirector`. `pageBinding.ts` reports the current stop, and `CameraDirector` moves the camera.

## ADR-010 — Our own free camera instead of OrbitControls (2026-12-16)

**Decision:** `ExploreCamera` is one more shot for `CameraDirector`. `exploreInput.ts` turns pointer, wheel, and keyboard input into calls such as `drag()` and `zoom()`, and only exists while exploring.

**Reason:** `OrbitControls` writes to the camera itself, which breaks the rule that only `CameraDirector` does. It also can't follow an orbiting planet or handle the upside-down opening view without workarounds.

## ADR-011 — No contact form for now (2026-12-16)

**Decision:** The owner chose to launch without a form. The contact section lists email, phone, LinkedIn, GitHub, and location as normal links.

**Consequence:** The site is fully static and needs no server, API keys, or database. Adding a form later needs an email or form provider, spam protection, and a privacy note.

## ADR-012 — A small system that obeys real laws (2026-12-17)

**Decision:** Approved by the owner, as described in `docs/SOLAR_SYSTEM_STUDY.md`. Sizes, distances, and time stay compressed (ADR-004), but the relationships between them follow physics: Kepler's laws, planet types that suit their distance, and one light that casts every shadow.

**Reason:** The earlier system moved and was lit in ways that looked wrong, and its planets were too alike.

**Consequence:** Planet values live in `src/data/projects.ts`. Orbital periods are calculated, never set by hand. After changing an orbit, a radius, or a project's number of skills, run `npm test`: it fails if a planet's moons could reach a neighbor. Planets have room for four moons that cast shadows. Describe the system as "inspired by real orbital mechanics", not as accurate.

## ADR-013 — Skills are places, and scene time can slow (2026-12-17)

**Decision:** Approved by the owner, as described in `docs/MOONS_EXPLORE_STUDY.md`. Each skill is recorded once, in `src/data/skills.ts`, with a family that decides its moon's material. A moon's size shows how many projects use the skill, never a skill level.

Each skill has one panel. Inside it, every project that uses the skill is a *place*: an element with its own ID and `data-focus`. Its fragment, such as `#skill-postgresql-at-ecwc`, opens the panel and moves the camera to that project's moon. This extends ADR-008, and the links also work without JavaScript or WebGL.

`ExperienceManager` controls the speed of scene time: 1 normally, and 0.15 while a moon is being reached for. (A pause button was removed at the owner's request; see ADR-014.)

**Consequence:** Anything that moves by itself must follow `frame.elapsed` or `frame.step`. Use `frame.delta` only to ease responses to the visitor, which keep their own pace. After changing skills, run `npm test`.

## ADR-014 — Explore begins with a fall into the black hole (2026-12-17)

**Decision:** Requested by the owner. Explore always starts at the black hole. Zooming in leads through the event horizon into the solar system, where the visitor travels between places. "Skip the fall" and the list of places are always available.

- **Computed from physics:** the speed of the fall (a free fall from rest far away), the bending of light, the size of the shadow, and the shift in the gas's color and brightness. `freefall.ts` holds the equations and `freefall.test.ts` checks them against known values. `FallView.ts` draws them.
- **Chosen for the eye:** the gas temperature, the exposure, the widening lens, the extra pull while zooming, and the pace.
- **Fiction:** coming out into a solar system. Never describe that part as physics.

The last stable orbit, at 3 horizon radii, is where the hole takes over. Zooming out can still escape until the horizon, and not after it. With reduced motion, the fall is a cut.

**Also decided by the owner:**

- Orbits are drawn only for a planet that is pointed at or chosen. Otherwise each planet has a tail that shows 30 seconds of its path.
- There is no pause button. This leaves WCAG 2.2.2 (Pause, Stop, Hide) unmet for visitors who have not turned on reduced motion in their system settings.

**Consequence:** `FallView.ts` finds its places in the upstream shader by text, and fails with a clear error if an update moves them.

## ADR-015 — Jobs are satellites (2026-12-17)

**Decision:** Requested by the owner. Each job is a satellite, replacing the mission route. The models are existing NASA models, not our own. Connection lines lead to the projects of that job.

**Reason:** Three satellites on equal circular orbits, evenly spaced in angle and tilted alike, form a Walker constellation, the pattern that real fleets such as Galileo use. Their solar panels turn to face the star. Their size is exaggerated, like everything else here (ADR-004).

**Consequence:** A fourth job needs a model in `Satellites.ts`, with the direction its panels face. Record any new model in `THIRD_PARTY_NOTICES.md`.

## ADR-016 — Explore has levels, and the lens follows the shadow (2026-12-17)

**Decision:** From the owner's review; the reasoning is in `docs/EXPLORE_REFINEMENT_GUIDE.md`.

- The black hole, the whole system and a single object are three levels. Zooming out past a limit goes up one level. Leaving the system plays the passage backward, which is as fictional as arriving.
- One scroll never crosses two levels. `ExploreCamera` holds the limit until a new gesture, and `ExperienceManager` ignores what is left of a scroll after arriving.
- The lens for the fall is calculated from the size the shadow should have on screen, which always grows. `fallLens` in `freefall.ts` replaces hand-set angles.
- Destinations are a chart of the system (`SystemChart.tsx`), not a menu.
- Escape goes up one level, then leaves Explore.
- At the hole, an upward swipe moves closer. Elsewhere, one finger turns the view.

**Consequence:** Never widen the lens by hand near the hole: `npm test` fails if the shadow shrinks on screen anywhere on the way in.

## ADR-017 — Lead with choices and proof (2026-12-21)

**Decision:** Approved by the owner. The intro offers two actions, "See my work" and "Fall into the black hole", with a scroll hint. Each project stop shows its strongest fact before the panel is opened. Contact begins with an invitation and an email button.

**Consequence:** `highlight` in `src/data/projects.ts` may only repeat what that project's problem or outcomes already say. A project without a recorded result has no highlight. The button for the black hole appears only where 3D runs; the link to the work is always there.

## ADR-018 — Guided views can be turned, and the opening never starts empty (2026-12-23)

**Decision:** From the owner's plan, points 4 and 6.

- At any stop in the solar system, a mouse drag on open space turns the view around its subject. `CameraDirector.turnBy()` adds the turn to the composed shot; it eases back when the stop changes or Explore starts. Touch is left alone, so a finger still scrolls the page.
- Panels are more solid (88%), so moons passing behind them do not compete with the text.
- `public/poster-wide.webp` and `poster-tall.webp` are stills of the opening view, placed exactly as the camera frames the hole. The live scene fades in over them. Without WebGL they remain as the backdrop.

**Rejected:** bringing in each card's text as the camera arrives. Holding text back to stage it makes skimming slower.

**Consequence:** after changing the opening shot, the black hole's look, or the intro layout, capture both stills again from the built site with the page's text hidden, and crop the scrollbar's strip.

## Pending decisions

- Hosting provider.
