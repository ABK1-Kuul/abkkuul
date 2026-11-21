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

