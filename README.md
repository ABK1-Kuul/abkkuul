# Cosmic Portfolio

A cinematic, interactive portfolio built with Next.js, React, and Three.js.

The experience begins with a real-time black-hole scene, transitions into an art-directed solar-system environment, and uses a central star, project planets, and skill moons to make portfolio content explorable.

## Current status

All seven phases are complete, except the contact form, which the owner chose to leave out for now (ADR-011). The site has the page shell, the black-hole scene, the solar system with one planet per project, the discovery panels and experience route, the passage from the black hole into the solar system, and the guided journey with free exploration. Content lives in `src/data/`. Before launch, test it on a real phone.

Implement in phases; do not attempt to build the entire experience in one pass.

## Commands

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint
npm run typecheck
npm test           # orbit physics and clearance (Node 22.18 or newer)
npm run build
```

## Before coding

1. Read [`CLAUDE.md`](./CLAUDE.md).
2. Read all files in [`docs/`](./docs/).
3. Know the two selected upstream repositories:
   - Black hole: https://github.com/ibra-kdbra/black-hole
   - Solar system: https://github.com/KyleGough/solar-system
4. Read the integration audit, [`docs/ENGINE_AUDIT.md`](./docs/ENGINE_AUDIT.md), and [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md) before changing or copying engine code. The solar-system code is used with its author's direct permission (ADR-006).
5. Follow [`docs/IMPLEMENTATION_PLAN.md`](./docs/IMPLEMENTATION_PLAN.md) in order.

## Core principles

- One primary Three.js renderer and canvas.
- React owns accessible website UI; Three.js owns 3D scene objects and rendering.
- The black-hole engine remains an isolated module behind an adapter.
- The solar-system source is adapted into our architecture behind its own adapter; its Vite app is never embedded.
- Solar-system content is data-driven.
- Guided scroll navigation and optional free exploration coexist.
- The site remains usable without 3D interaction.
- Performance, reduced motion, keyboard access, and mobile fallback are requirements, not polish tasks.
