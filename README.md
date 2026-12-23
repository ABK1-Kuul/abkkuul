# Cosmic Portfolio

An interactive portfolio built with Next.js, React, and Three.js.

The experience opens on a real-time black-hole scene (including an optional general-relativistic free-fall view backed by a per-pixel null-geodesic ray tracer), transitions into an art-directed solar system where every planet, moon, and satellite obeys Keplerian / Walker-delta orbital math, and keeps all portfolio content accessible in semantic DOM panels without requiring 3D interaction.

## Current status

All seven phases are complete, except the contact form, which the owner chose to leave out for now (ADR-011). Content lives in `src/data/`, and remaining launch items are tracked in [`docs/OWNER_TODO.md`](./docs/OWNER_TODO.md).

## What is physics vs. cinematic staging

This project mixes exact/numerical physics with explicit art-directed staging. Nothing below is overstated:

- **Physics & numerical solvers:** black-hole Schwarzschild/Kerr geometry, per-pixel null-geodesic ray tracing, the Gullstrand–Painlevé ("river") free-fall model, Planck thermal disc emission, Newtonian tidal-disruption particles, Keplerian orbits (Newton–Raphson solver + 2nd/3rd laws), Walker-delta satellite constellation geometry, and GPU-baked procedural surface noise.
- **Explicitly cinematic / compressed:** geometric scales and orbital periods are compressed for legibility; the tidal-disruption event uses a stronger `GM = 2.5` so it plays out in ~30 s; `CameraDirector` uses timed cubic ease-in-out flights (`1.2–2.8 s`) and `THREE.MathUtils.damp` smoothing between stops; and `TransitionManager` (black hole → solar system passage) is explicitly documented in source as *"a cinematic metaphor, not physics."*

## Mathematical models & algorithms

### 1. Black-hole physical model (`src/engine/blackhole/upstream/Physics.js`)

The scene operates in geometric units where the Schwarzschild radius is $r_s = 0.5$ world units ($M = r_s / 2$), deriving proportional radii and HUD readouts from $r_s$:

- **Photon sphere:** $r_{\text{ph}} = 1.5\,r_s$
- **Outer disc radius:** $12\,r_s$
- **Mean apparent shadow radius:** $r_{\text{sh}} = \frac{\sqrt{27}}{2}\,r_s\,(1 - 0.13\,a)$ (Schwarzschild value $\approx 2.598\,r_s$, with a first-order spin factor for Kerr spin $a$)
- **Prograde Kerr ISCO (Bardeen–Press–Teukolsky):**
  - $z_1 = 1 + (1 - a^2)^{1/3}\bigl((1 + a)^{1/3} + (1 - a)^{1/3}\bigr)$
  - $z_2 = \sqrt{3a^2 + z_1^2}$
  - $r_{\text{isco}} = M\bigl(3 + z_2 - \sqrt{(3 - z_1)(3 + z_1 + 2z_2)}\bigr)$ (equals $6M = 3\,r_s$ at $a = 0$)
- **Circular geodesic speed:** $\beta = v/c = \sqrt{r_s / (2r)}$
- **Gravitational time dilation (static observer):** $d\tau/dt = \sqrt{1 - r_s/r}$
- **Real-unit conversions & thin-disc peak temperature (Shakura–Sunyaev):** $r_s = 2GM / c^2$ (default `massSolar = 4.3e6`), $T_{\text{peak}} = 6.3\times 10^7\,m_{\odot}^{-1/4}\text{ K}$

### 2. Per-pixel null-geodesic ray tracer (`src/engine/blackhole/upstream/shaders/geodesic/fragment.ts`)

In geodesic mode (and in the free-fall overlay), every pixel integrates a light ray backwards from the camera using **semi-implicit (symplectic) Euler**:

- **Schwarzschild ($a = 0$, `MAX_STEPS = 320`):**
  $$\frac{d^2\mathbf{x}}{d\lambda^2} = -\frac{3}{2}\,r_s\,h^2\,\frac{\mathbf{x}}{r^5}, \qquad h = |\mathbf{x} \times \mathbf{v}|$$
  Step size $\Delta\lambda = \mathrm{clamp}(0.08\,r, 0.025, 0.55)$ (lower clamp tightened to `0.0005` for $r < 8$ by `FallView.ts`).
- **Kerr ($a > 0.002$, `KERR_STEPS = 260`):** Kerr–Schild metric $g_{\mu\nu} = \eta_{\mu\nu} + f\,l_\mu l_\nu$ integrated in Hamiltonian form:
  $$H = \frac{1}{2}\bigl[\mathbf{p}\cdot\mathbf{p} - E^2 - f(\mathbf{l}\cdot\mathbf{p} + E)^2\bigr], \quad \frac{d\mathbf{x}}{d\lambda} = \frac{\partial H}{\partial \mathbf{p}}, \quad \frac{d\mathbf{p}}{d\lambda} = -\frac{\partial H}{\partial \mathbf{x}}$$
  The conserved energy $E = -p_t$ is solved from the quadratic null condition $H = 0$, and $\partial H / \partial \mathbf{x}$ is evaluated by central differences ($\varepsilon = 2\times 10^{-3}$), with step size $\Delta\lambda = \mathrm{clamp}(0.09\,r, 0.02, 0.5)$.
- **Accretion disc crossings:** Detects sign flips in $y$ (`previousY * position.y < 0`), linearly interpolates the equatorial crossing point, and evaluates:
  - Keplerian angular velocity with frame-dragging term: $\Omega(r) = \sqrt{M / r^3} + 2aM / r^3$ (bounded 36 s dual-phase crossfade to prevent shear wrap-around)
  - Relativistic Doppler factor: $\delta = \bigl[\gamma(1 - \beta\,\hat{\mathbf{t}}\cdot\hat{\mathbf{o}})\bigr]^{-1}$ with beaming $\mathrm{clamp}(\delta^3, 0, 2.2)$ and spectral shift $(\delta^{-1.2}, 1, \delta^{1.2})$
  - Gravitational redshift factor: $\sqrt{\max(0, 1 - 1.5\,r_s / r)}$

### 3. Free-fall observer & thermal emission (`src/engine/blackhole/freefall.ts`, `src/engine/blackhole/FallView.ts`)

Uses the **Gullstrand–Painlevé ("river") model** (Hamilton & Lisle, `arXiv:gr-qc/0411060`) in units of $r_s = 1$, $c = 1$:

- **Infall speed:** $\beta(r) = \sqrt{1/r}$ (equals $c$ at the horizon $r = 1$, exceeds $c$ inside)
- **Proper-time radial plunge:** $r(\tau) = \max\bigl(r_0^{3/2} - \frac{3}{2}\tau,\,0\bigr)^{2/3}$ (horizon to singularity takes $\frac{2}{3}\,r_s/c$)
- **Back-traced ray transformation:** For viewing cosine `outward` $= \cos\theta$, radial velocity $= \cos\theta + \beta$, transverse velocity $= \sin\theta$, and conserved energy $E = 1 + \beta\cos\theta$. Rays with $E \le 0$ terminate dark; rays inside $r < r_s$ continue if still outward-directed ($\mathbf{x}\cdot\mathbf{v} \ge 0$).
- **Displayed speed easing (`shownSpeed`):** Cubic smoothstep blends infall speed from $0$ at `LET_GO_FROM = 13.2` to the true $\beta(r)$ by `LAST_STABLE_ORBIT = 3`.
- **Exact apparent shadow half-angle (`shadowAngle`):** With critical impact parameter $b_c = \sqrt{27}/2$, drift $\alpha = \mathrm{atan2}(b_c\beta, r)$, and $\delta = \arcsin\!\bigl(\min(1, b_c / \sqrt{r^2 + (b_c\beta)^2})\bigr)$:
  $$\theta_{\text{sh}} = \begin{cases} \delta - \alpha & r > 1.5 \\ \pi - \delta - \alpha & r \le 1.5 \end{cases}$$
  At the horizon ($r = 1$, $\beta = 1$), $\theta_{\text{sh}} \approx 42.1^\circ$ rather than filling the sky.
- **Monotonic FOV widening (`fallLens`):** Logarithmically widens the vertical lens (up to `140°`) as the observer approaches so surroundings stay visible while ensuring the angular shadow never shrinks on screen.
- **Planck thermal disc emission (`FallView.ts`):** Patches the upstream shader at runtime without modifying it on disk:
  - RGB blackbody approximation at wavelengths $(0.61, 0.55, 0.465)\,\mu\text{m}$ normalized to white at `6500 K`
  - Thin-disc temperature profile $T(r) \propto r^{-3/4}$ (`4700 K` scale) shifted by $\sqrt{\max(0, 1 - 1.5 r_s/r)} / \max(E + \Omega_{\text{circ}} L_y, 0.02)$
  - Adaptive exposure `mix(3.0, 22.0, smoothstep(2.5, 13.0, r/r_s))`, peak compression `0.66 / (1 + maxRGB)`, and gamma $1/2.2$
  - Starlight shift: `clamp(1 / E, 0.4, 2.5)` raised to `(0.6, 1.2, 1.8)`
  - Pixel budgets: `high: 320,000`, `medium: 210,000`, `low: 120,000`

### 4. Tidal disruption event (`src/engine/blackhole/upstream/TidalDisruption.js`)

Simulates a star on a parabolic orbit (`GM = 2.5`, `spawnRadius = 8`, `periapsis = 2.0`, `tidalRadius = 3.4`) disrupted into `4,500` Newtonian debris particles stored directly in GPU-bound `Float32Array` buffers. Absorbed particles feed a decaying accretion flare driving disc/jet/bloom intensity.

### 5. Solar system & Walker-delta constellation (`src/engine/solar-system/orbits.ts`)

Pure TypeScript module decoupled from Three.js so `node --test` verifies it directly:

- **Kepler's third law:** $T = T_1\,a^{3/2}$ with $T_1 = 120 / 5.2^{3/2}$ seconds per unit semi-major axis.
- **Kepler's equation ($M = E - e\sin E$):** Solved via **5 Newton–Raphson iterations**:
  $$E_{k+1} = E_k - \frac{E_k - e\sin E_k - M}{1 - e\cos E_k}$$
- **3D orbital ellipse (`positionAt`):** Evaluates planar ellipse coordinates $(a(\cos E - e),\; a\sqrt{1 - e^2}\sin E)$, then rotates by periapsis, inclination, and ascending node (`node = index * 2.1`, `periapsis = index * 1.7`).
- **Skill moons:** Orbit distance $d_i = (2.5 \text{ if ringed else } 2.1)\cdot 1.15^i$ planet radii (always clearing rings), radius $0.09 + 0.02\,n_{\text{projects}}$ planet radii, and Keplerian period $60 \cdot 1.15^{1.5 i}\text{ s}$.
- **Experience satellites (`satelliteAt`):** Placed in a **Walker delta constellation** at `SATELLITE_DISTANCE = 16.4` (between planet bands), `55°` inclination, with evenly spaced orbital nodes and phase offsets.

### 6. Procedural surface synthesis (`src/engine/solar-system/SurfaceMap.ts`, `src/engine/solar-system/shaders.ts`)

Planet and moon textures are baked once on the GPU into equirectangular `HalfFloatType` render targets (RGB albedo, alpha height) with zero external planet image files:

- 3D gradient noise (`gnoise`) and fractal Brownian motion (`fbm`, frequency factor `2.03`, offset `17.1`, gain `0.5`)
- Four style modes: domain-warped `terrain`, swirling cloud belts with an oval Gaussian storm (`banded`), ridged `cracked`, and 3×3×3 cell-hashed `cratered` spheres with Gaussian rims

### 7. Camera, free exploration & scene transition

- **`CameraDirector.ts`:** Single owner of the camera matrix. Uses timed cubic ease-in-out flights (`1.2–2.8 s`), cylindrical `swing()` interpolation around the star with sinusoidal vertical lift (`ARC = 0.16`), exponential damping (`THREE.MathUtils.damp`) for intra-stop scroll lean and mouse drag-to-turn (`turnBy` / `resetTurn`, `MAX_TIP = 0.5 rad`), and multi-frequency sinusoidal handheld drift.
- **`ExploreCamera.ts`:** Spherical orbit rig with roll-compensated drag (`cos/sin(roll)`), pixel-locked surface dragging (`radiansPerPixel`), exponential glide decay ($e^{-4\Delta t}$), rubber-band limit resistance (`factor ** 0.3`), and logarithmic pull-past-limit exit (`LEAVE_PULL = 0.42`).
- **`TransitionManager.ts` & `transitionShaders.ts`:** Single-parameter (`progress ∈ [0, 1]`) passage swapping scenes at `0.5`. Uses logarithmic distance blending $d_0(d_1/d_0)^t$, 12-tap jittered zoom blur, exponential rim glow, and radial starlight streaks (`FALL_SECONDS = 2`, `ARRIVE_SECONDS = 2.4`).

## Automated verification (`npm test`)

All 16 tests pass under Node's built-in test runner (`node --test "src/**/*.test.ts"`):

- **`src/data/skills.test.ts` (4 tests):** skill/project mapping integrity, max 4 moons per planet, shared-skill consistency, unique URL fragments.
- **`src/engine/blackhole/freefall.test.ts` (6 tests):** infall speed reaches $c$ at $r = 1$; horizon-to-center fall takes $\frac{2}{3}\,r_s/c$; exact river-model energy conservation across radii and angles; analytical `shadowAngle` matches ray-traced captures (including $42.1^\circ$ at $r = 1$); and `fallLens` guarantees the shadow strictly grows on screen throughout the fall.
- **`src/engine/solar-system/orbits.test.ts` (6 tests):** Kepler's third law ($T^2/a^3$ invariant), orbit closure and periapsis/apoapsis bounds, Kepler's second law (equal areas in equal times), no planet-moon collisions over 12 simulated hours, moon-to-moon / moon-to-planet clearance, and Walker-delta orthogonality and separation.

## Commands

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint
npm run typecheck
npm test           # data integrity, free-fall physics, and orbit clearance (Node 22.18+)
npm run build
```

## References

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
