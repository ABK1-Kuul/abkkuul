# Third-Party Notices

Update this file in the same change that adds any third-party code or asset. The audit behind these entries is in [`docs/ENGINE_AUDIT.md`](./docs/ENGINE_AUDIT.md).

npm packages (Next.js, React, Three.js: all MIT) and the Instrument Sans and IBM Plex Mono fonts (SIL Open Font License) are installed or downloaded at build time.

The local `solar-system-master/` folder is a reference copy. It is excluded from git, linting, and the build.

## Included components

| Our path | Upstream path and commit | License | Changes made |
| --- | --- | --- | --- |
| `src/engine/blackhole/upstream/*.js` (10 modules) | ibra-kdbra/black-hole `sources/experience/`, `e32213d` | MIT | Shader import paths. `Noises.js` can also use half-float textures |
| `src/engine/blackhole/upstream/shaders/` | ibra-kdbra/black-hole `sources/shaders/`, `e32213d` | MIT | GLSL wrapped in TypeScript modules. Star opacity no longer turns negative at the corners (`stars/fragment.ts`); other shader code unchanged |
| `src/engine/blackhole/upstream/shaders/partials/perlin3dPeriodic.ts` | Originally [webgl-noise](https://github.com/stegu/webgl-noise), via black-hole | MIT | Same wrapping |
| `src/engine/blackhole/BlackHoleEngineAdapter.ts` | Adapted from `Experience.js`, same repository | MIT | Rewritten for our shared renderer |
| `src/engine/blackhole/FallView.ts` | Extends upstream `shaders/geodesic/fragment` | MIT | Patches the ray tracer when it starts: falling observer, thermal light, view from inside the horizon. The upstream file itself is unchanged |
| `src/experience/CameraDirector.ts` (viewpoint and drift values) | Adapted from `CameraRig.js`, same repository | MIT | Rewritten |
| `src/engine/solar-system/PlanetBody.ts` (object nesting), `OrbitLine.ts` (fading orbit trails) and `SolarSystemAdapter.ts` (scene structure, focus framing) | Adapted from KyleGough/solar-system `src/`, `ac4b49a` | Used by direct permission | Rewritten for our renderer and data. Shaders and planet surfaces are our own; no upstream images or models are used |

Models, all from [nasa/NASA-3D-Resources](https://github.com/nasa/NASA-3D-Resources), downloaded 2026-12-17:

| Our path | NASA model |
| --- | --- |
| `public/models/tdrs.glb` | TDRS (E), a Tracking and Data Relay Satellite |
| `public/models/cloudsat.glb` | CloudSat (A) |
| `public/models/eo-1.glb` | Earth Observing-1 (EO-1) |

Changes made: merged into one mesh, simplified to about 15,000 triangles, textures turned into vertex colors, scaled to one unit. Credit: NASA. Under [NASA's media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) such material is generally not copyrighted and may be used on personal web pages. Do not show the NASA logo, or suggest that NASA endorses this site, its owner, or the companies the satellites stand for.

`src/app/opengraph-image.jpg` is a screenshot of this site, including the black-hole scene above.

## License notices

### ibra-kdbra/black-hole

- Source: https://github.com/ibra-kdbra/black-hole (audited at `e32213d`)
- License: MIT
- Status: in use under the repository's MIT license. The origin of the 2023 code is unconfirmed: on 2026-12-16 the owner said they do not expect to get an answer from the author. If another author comes forward, review the disc, stars, noises, distortion, and composition files.

```text
MIT License

Copyright (c) 2026 ibra-kdbra

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### webgl-noise

```text
Copyright (C) 2011 by Ashima Arts (Simplex noise)
Copyright (C) 2011-2016 by Stefan Gustavson (Classic noise and others)

