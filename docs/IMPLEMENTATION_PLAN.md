# Implementation Plan

Implement sequentially. Do not skip directly to the full cinematic experience.

## Phase 0 — Repository and engine audit

Deliver:
- inspect the Next.js app and package scripts;
- inspect the structure and license of both selected repositories (black hole and KyleGough/solar-system);
- audit solar-system textures, models, and their attribution;
- identify renderer creation, render loop, camera rig, input handlers, post-processing, asset loading, resize behavior, teardown, and context-loss handling;
- identify browser-only APIs and any assumptions that conflict with Next.js;
- create `docs/ENGINE_AUDIT.md` and `THIRD_PARTY_NOTICES.md`;
- recommend an adapter boundary and list integration risks.

Acceptance:
- no production code changes before the audit is reported;
- upstream license and attribution requirements are documented;
- build and current app status are known.

## Phase 1 — Application foundation

Deliver:
- Next.js App Router and TypeScript baseline;
- page shell and global styles;
- client-only `ExperienceCanvas`;
- basic accessible DOM navigation and fallback;
- lifecycle-safe placeholder experience manager.

Acceptance:
- app builds;
- no server-side access to `window`, `document`, or WebGL;
- engine mount/unmount is clean;
- reduced-motion preference can be detected.

## Phase 2 — Black-hole engine integration

Deliver:
- adapt selected engine behind `BlackHoleEngineAdapter`;
- preserve upstream shaders and physics modules where practical;
- ensure one render loop;
- resolve conflicting controls;
- connect engine lifecycle and error events to React.

Acceptance:
- black-hole scene renders inside the Next.js page;
- resize, teardown, and route lifecycle work;
- no duplicate canvas or animation loop;
- no console errors in normal use.

## Phase 3 — Solar-system foundation

Precondition (met, ADR-006): the solar-system license gate is cleared.

Deliver:
- adapt the selected KyleGough/solar-system source behind `SolarSystemAdapter`, without its Vite app, DOM UI, or controls;
- port its shader patches and lighting to the project's Three.js version;
- star, planets, orbit paths, and optional moons;
- art-directed scale and spacing;
- material/shader strategy;
- typed project-to-planet data mapping;
- raycast selection and hover/focus state.

Acceptance:
- celestial bodies are generated from typed portfolio data;
- only assets with a verified license are shipped, each listed in `THIRD_PARTY_NOTICES.md`;
- repeated mount/unmount leaves no GPU resources or listeners behind;
- planets are selectable by pointer and keyboard-accessible DOM controls;
- camera can focus a selected body;
- scene remains readable at desktop and mobile sizes.

## Phase 4 — Discovery UI

Deliver:
- profile panel for central star;
- project discovery panel;
- skill/moon association;
- separate experience/mission representation;
- close/back behavior.

Acceptance:
- panel content comes from typed data;
- selection and panel state stay synchronized;
- all important information is available in DOM, not only in WebGL.

## Phase 5 — Cinematic transition

Deliver:
- authored transition from black-hole environment to solar system;
- transition timing coordinated with camera and scene state;
- loading/preparation to avoid visible pop-in.

Acceptance:
- transition reads as one continuous cinematic sequence;
- no abrupt renderer/canvas replacement;
- reduced-motion alternative skips or shortens the transition.

## Phase 6 — Guided journey

Deliver:
- scroll progress and chapter waypoints;
- guided/free camera modes;
- direct chapter navigation;
- progress indicator;
- selection behavior that does not fight scroll input.

Acceptance:
- scrolling is stable and predictable;
- visitor can escape or navigate directly;
- free exploration can return to guided mode smoothly;
- touch interaction is supported.

## Phase 7 — Contact, responsive behavior, and polish

Deliver:
- contact section and accessible form;
- mobile quality profile;
- loading states and graceful fallback;
- performance profiling;
- keyboard and screen-reader review;
- final visual polish.

Acceptance:
- contact works without 3D;
- no essential interaction requires hover;
- reduced motion is respected;
- mobile layout and performance are acceptable;
- production build succeeds.

## Suggested first Claude Code task

"Read CLAUDE.md and all docs. Do not implement features yet. Inspect the current project and both selected repositories. Produce docs/ENGINE_AUDIT.md and THIRD_PARTY_NOTICES.md with the actual architecture, lifecycle, render loop, controls, dependencies, license, and a safe integration plan. Do not modify upstream engine files."
