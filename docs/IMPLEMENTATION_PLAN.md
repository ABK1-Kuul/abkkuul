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

