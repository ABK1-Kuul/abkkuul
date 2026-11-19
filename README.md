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

