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

