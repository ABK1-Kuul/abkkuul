# Solar System Study

Status: **approved by the owner on 2026-12-17. Steps 1 to 3 are implemented;** steps 4 to 6 await review. Section 2 describes the system before the change. Section 11 lists what was built and where it differs from this plan.

This study compares our planetary system with the real one, then proposes a direction and a plan.

## 1. Findings in brief

1. **The motion is wrong, not only simplified.** Our outer planets move faster through space than our inner ones. In reality they move slower. The outermost planet orbits 3.9 times too fast relative to the innermost.
2. **The spacing is too tight for correct motion.** Neighboring planets pass close enough for a moon of one to touch the other. This is already possible after about 11 minutes on the page. Correcting the speeds alone brings it down to about 4 minutes, so speed and spacing must change together.
3. **The planets do not form a system.** Type has no relation to distance: the lava world is the farthest from the star and the largest ocean world sits where giants belong.
4. **Every planet follows the same recipe.** Same spin, similar tilt, same thick glowing edge, and moons that are tiny copies of their planet.
5. **Light stops at each object.** Planets shade themselves and shadow their rings. Nothing else casts a shadow.
6. **There is a rendering bug.** Background stars have faint dark squares around them (section 2.6).

Some of it already holds up and should stay: the darkening at the star's edge, the ring's proportions, planet shadows on the ring, and how easy the planets are to tell apart.

## 2. What we have now

Measured from `src/engine/solar-system/` and from screenshots of the running site. Distances are scene units; the star's radius is 2.2.

### 2.1 Orbits

| Planet | Distance | Radius | Surface | Moons | Our period | Correct period* | Tilt |
|---|---|---|---|---|---|---|---|
| Dev-Sync | 5.20 | 0.62 | cracked | 3 | 239 s | 239 s | 21° |
| Tankua | 6.79 | 0.78 | ocean and land | 2 | 273 s | 356 s | 14° |
| Sinq Authoring Tool | 8.56 | 0.56 | cratered | 3 | 306 s | 504 s | 21° |
| Mescott | 10.51 | 0.50 | cratered | 4 | 339 s | 686 s | 18° |
| Sinq Health | 12.64 | 0.84 | ocean and land | 3 | 372 s | 905 s | 10° |
| ECWC (ringed) | 14.95 | 1.15 | banded | 4 | 405 s | 1164 s | 21° |
| EHTDA | 17.44 | 0.92 | banded | 2 | 437 s | 1467 s | 25° |
| RedFox | 20.11 | 0.70 | cracked | 3 | 470 s | 1816 s | 14° |

*Kepler's third law, scaled so the innermost planet matches ours.

The cause is one line in `SolarSystemAdapter.ts`: `speed: 0.06 / Math.sqrt(distance)`. One over the square root of distance is the right rule for speed *along the orbit*, but the code uses the value as *angle per second*, which should fall as distance to the power −1.5.

Orbits are perfect circles. All of them tilt around the same axis, by up to 2.9°.

### 2.2 Planets

- Surfaces are procedural, painted once, and never change. There are no separate clouds, storms or night-side features.
- Every planet spins once every 126 seconds in the same direction.
- All are perfect spheres.
- Every planet, cratered ones included, has a glow reaching 16% of its radius. Earth's 100 km of atmosphere is about 1.6% of its radius.
- Sunlight is equally strong at every distance.

### 2.3 Rings (ECWC only)

Rings run from 1.35 to 2.2 planet radii with one gap at 1.89. Saturn's main rings run from 1.24 to 2.27 with the Cassini Division from 1.95 to 2.03, so the proportions are sound. The planet shadows the ring, but the ring does not shadow the planet. Brightness does not depend on the viewing angle.

### 2.4 Moons

- One moon per skill. Moons reuse the planet's own map, so ECWC's moons are visibly striped gas giants.
- The first moon orbits at 1.75 planet radii (2.45 for ECWC). The classical fluid Roche limit at equal density is 2.44.
- Moon speeds do not follow Kepler's law.
- Moons cast no shadows and never enter their planet's shadow.

### 2.5 Star

- Animated surface, with an edge at 34% of central brightness.
- No rotation, sunspots, corona or prominences. The glow is only the bloom effect.

### 2.6 Background

- 12,000 evenly scattered stars, with no Milky Way. The largest show as soft disks rather than points, and they twinkle, which needs an atmosphere.
- **Bug:** in the star shader, opacity turns negative beyond the circle's edge, so the corners of each star's square subtract light. They show as dark squares wherever the sky is not black. The fix is to clamp opacity at zero. The black-hole scene uses the same shader.

## 3. How the real system works

### 3.1 The planets in numbers

From the [NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/index.html). Negative rotation means backward.

| Planet | Distance (10⁶ km) | Diameter (km) | Year (days) | Rotation (h) | Tilt | Orbit tilt | Eccentricity |
|---|---|---|---|---|---|---|---|
| Mercury | 57.9 | 4,879 | 88 | 1407.6 | 0.03° | 7.0° | 0.206 |
| Venus | 108.2 | 12,104 | 224.7 | −5832.5 | 177.4° | 3.4° | 0.007 |
| Earth | 149.6 | 12,756 | 365.2 | 23.9 | 23.4° | 0° | 0.017 |
| Mars | 228.0 | 6,792 | 687 | 24.6 | 25.2° | 1.8° | 0.094 |
| Jupiter | 778.5 | 142,984 | 4,331 | 9.9 | 3.1° | 1.3° | 0.049 |
| Saturn | 1,432 | 120,536 | 10,747 | 10.7 | 26.7° | 2.5° | 0.052 |
| Uranus | 2,867 | 51,118 | 30,589 | −17.2 | 97.8° | 0.8° | 0.047 |
| Neptune | 4,515 | 49,528 | 59,800 | 16.1 | 28.3° | 1.8° | 0.010 |

What makes it look real is the **variety**: rotation differs by a factor of almost 600, two planets turn backward, and tilts run from 0° to 177°.

### 3.2 Rules worth borrowing

| Rule | What it looks like |
|---|---|
| **Kepler's laws.** Orbits are ellipses with the star at one focus, a planet moves fastest when nearest, and period grows as distance^1.5. NASA's values above fit this to within 1.3% for Mercury, Jupiter and Neptune. | The inner system is lively and the outer system stately. |
| **The frost line.** Beyond it ices add solid material, so [giants can form there while small rocky planets form inside](https://en.wikipedia.org/wiki/Frost_line_(astrophysics)). | Small and rocky near the star, large and gaseous far away. |
| **Spacing.** Neighbors in our system sit 1.4 to 3.4 times farther out than the last. In systems found by Kepler, [about 1.5 is typical](https://arxiv.org/abs/1706.06204), usually with at least 10 mutual Hill radii between planets. | Gaps grow outward and planets never crowd each other. |
| **Fast spin flattens giants.** [Saturn](https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturnfact.html) is 9.8% shorter pole to pole, [Jupiter](https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html) 6.5%. | Giants are visibly oval. |
| **The Roche limit.** [Inside it, loose material spreads into rings; outside it, material gathers](https://en.wikipedia.org/wiki/Roche_limit). | Rings close in, large moons farther out. |
| **Tidal locking.** Large close moons usually keep one face to the planet. [Io, Europa and Ganymede also keep periods of 1:2:4](https://www.physics.unlv.edu/~jeffery/astro/jupiter/moons/jupiter_galilean_moons_resonance_1b.html). | Moons with a steady face and a rhythm. |

### 3.3 Light

- **Atmospheres** are thin and scatter blue light most. The edge is bright on the day side and reddens near the day–night line. Airless worlds have a hard, clean edge.
- **Ring shadows** fall on the planet. [Cassini photographed them](https://science.nasa.gov/photojournal/saturns-blue-cranium) as dark bands across Saturn's blue north.
- **Rings change with angle.** They [brighten suddenly with the light directly behind the viewer](https://en.wikipedia.org/wiki/Opposition_surge). Their [bands differ greatly in density](https://nssdc.gsfc.nasa.gov/planetary/factsheet/satringfact.html): the B ring reaches optical depth 2.5, while the Cassini Division stays below 0.1.
- **The Sun's disk** darkens toward its edge. With a [measured coefficient of about 0.65](https://koreascience.kr/article/JAKO201718155360463.pdf), the edge has 35% of central brightness. Ours has 34%.
- **The Sun's equator** turns in about 25 days, and higher latitudes turn more slowly.
- **The corona** has [streamers near the equator in quiet years and on all sides in active ones](https://scied.ucar.edu/image/suns-corona-solar-min-solar-max). The eye sees it only in a total eclipse, so showing it always is an artistic choice.

### 3.4 Small bodies

Asteroids in the main belt average [about a million kilometers apart](https://en.wikipedia.org/wiki/Asteroid_belt). The belt is nearly empty, with gaps cleared by Jupiter's pull. A dense field of tumbling rocks is a film convention.

## 4. The best existing designs

Based on published descriptions, not on hands-on testing. The forum project's claims are its author's own.

| Reference | What it does well | What we take | What we leave |
|---|---|---|---|
| [NASA's Eyes](https://www.jpl.nasa.gov/news/explore-the-solar-system-with-nasas-new-and-improved-3d-eyes/) | Scroll-driven journeys alongside free exploration | Our guided-then-free structure is already the same model | True scale, real dates, dense data |
| [3dsolarsystem.online](https://discourse.threejs.org/t/photorealistic-real-time-solar-system-in-three-js-3dsolarsystem-online/91545) (Three.js) | Physically based scattering, a true shadow cone at night, eclipses on moons, cloud detail that fades in up close | Light that links bodies; detail only when close | 8K textures and its workstation-GPU preset |
| [Outer Wilds](https://en.wikipedia.org/wiki/Outer_Wilds) | A tiny system with exaggerated Newtonian physics, a distinct identity for every planet, and less detail where there is nothing to find | **Our closest model:** small scale, real rules, one strong idea per planet | Its stylized camping look |
| [SpaceEngine](https://store.steampowered.com/app/314650/SpaceEngine) | Procedural planets generated on the GPU | Confirms procedural surfaces as a direction | Scope and hardware needs |
| [Solar System Scope](https://apps.apple.com/app/solar-system-scope/id863969175) | Approachable, with positions from NASA orbital data | Clarity first | Texture-map look, shared by many similar sites |
| [KyleGough/solar-system](https://github.com/KyleGough/solar-system) (our foundation) | Clean orbit → tilt → spin structure | Already adopted, and it supports this whole plan | – |

For atmospheres, [this article](https://blog.maximeheckel.com/posts/on-rendering-the-sky-sunsets-and-planets/) shows a full approach: 24 steps along the view ray, each with its own march toward the light. That is too heavy for every planet on a phone. Precomputed tables reduce the cost, but add passes and complexity. We need a smaller version (section 7).

## 5. Comparison

| Aspect | Real | Ours | Verdict |
|---|---|---|---|
| Orbital speed | Slower outward | Faster outward | **Fix** |
| Orbit shape | Ellipse, star at a focus | Circle | **Fix** |
| Orbital planes | Each tilts its own way | Shared tilt axis | **Fix** |
| Neighbor spacing | 1.4–3.4× | 1.15–1.31× | **Widen** |
| Type by distance | Rocky, then giants | Unrelated | **Fix** |
| Spin and tilt | Extreme variety | One spin, 10–25° tilt | **Fix** |
| Giant shape | Flattened 6–10% | Sphere | **Fix** |
| Atmosphere | Thin, varied, or absent | Thick and identical | **Fix** |
| Shadows between bodies | Everywhere | Planet on ring only | **Fix** |
| Moons | Own surfaces, Kepler speeds | Copies of the planet | **Fix** |
| Ring proportions | 1.24–2.27 radii | 1.35–2.2 | Keep |
| Star edge darkening | 35% | 34% | Keep |
| Star activity | Spots, corona, rotation | Surface flow only | Improve |
| Sky | Milky Way, steady points | Even scatter, twinkling disks | Improve |
| Sunlight with distance | 6,000× from Mercury to Neptune | Constant | Hint at it |
| Star size vs. largest planet | 9.7× | 1.9× | Keep unreal |
| Distances | Earth is 215 Sun radii away | First planet at 2.4 star radii | Keep unreal |

## 6. Design statement

> **A small system that obeys real laws.**
>
> We compress size, distance and time so that eight projects can be seen, recognized and reached. We do not bend the rules that connect them. Planets follow Kepler's laws, worlds suit their distance from the star, and one light reaches everything and casts every shadow.
>
> Each planet has one idea you can name at a glance. Realism comes from relationships rather than texture: an oval giant, a ring's shadow across clouds, a moon slipping into the dark. The result should feel observed, like a photograph from a probe, and remain calm enough to read beside.

**Principles**

1. **Compress quantities, keep relationships.** Any scale may be unreal. Any order, direction or shadow must be right.
2. **One strong idea per planet.** Variety in tilt, spin, air and companions comes before more surface detail.
3. **One light.** If something blocks the star, it casts a shadow.
4. **Detail follows attention.** Spend rendering time on the planet in focus.
5. **Reading wins.** Where realism hurts legibility or frame rate, legibility wins.

**Deliberately unreal:** sizes, distances, the speed of time, night-side fill light, colored orbit lines, the always-visible corona, and planet colors chosen for identity. If the site ever describes the system, it should say "inspired by real orbital mechanics", not "accurate".

### 6.1 The proposed planets

Project order, colors and moon counts stay the same, so identities survive. Only Sinq Health changes type.

| # | Project | Idea | Change from today |
|---|---|---|---|
| 1 | Dev-Sync | Scorched world locked to the star, pale blue mineral veins | Airless; one face always lit |
| 2 | Tankua | The living world | Moving clouds, thin blue air, sun glint |
| 3 | Sinq Authoring Tool | Old violet cratered world | Airless, hard edge; slow backward spin |
| 4 | Mescott | Small amber desert | Thin dusty air, polar ice |
| – | *Asteroid belt* | *Marks the frost line* | *New; decorative and unlabeled* |
| 5 | Sinq Health | Teal storm giant, the largest | **Was an ocean world;** keeps its teal palette |
| 6 | ECWC | The ringed giant | Flattened; ring shadow across its clouds |
| 7 | EHTDA | Blue ice giant tipped on its side | 98° tilt, faint bands |
| 8 | RedFox | Dark red ice world, with cracks like Europa's | Cracks no longer glow as lava |

### 6.2 Starting values

| # | Distance | Radius | Eccentricity | Orbit tilt | Year | Spin | Axis tilt | Flattening |
|---|---|---|---|---|---|---|---|---|
| 1 | 5.2 | 0.42 | 0.06 | 4.0° | 2.0 min | locked | 0° | 0 |
| 2 | 7.7 | 0.56 | 0.02 | 1.8° | 3.6 min | 90 s | 23° | 0 |
| 3 | 10.3 | 0.50 | 0.03 | 0° | 5.6 min | −400 s | 3° | 0 |
| 4 | 13.5 | 0.38 | 0.07 | 2.2° | 8.4 min | 95 s | 25° | 0 |
| 5 | 20.4 | 1.00 | 0.02 | 1.2° | 15.5 min | 40 s | 3° | 0.065 |
| 6 | 26.6 | 0.98 | 0.03 | 2.4° | 23.1 min | 44 s | 27° | 0.098 |
| 7 | 32.7 | 0.70 | 0.02 | 0.8° | 31.5 min | 70 s | 98° | 0.02 |
| 8 | 37.6 | 0.48 | 0.05 | 3.2° | 38.9 min | 240 s | 12° | 0 |

Moons start at 2.1 planet radii (2.5 for ECWC, outside its ring), each 1.15 times farther than the last. 2.1 is still inside the equal-density fluid limit of 2.44, a compromise to keep the system compact. The rigid-body limit is about 1.26.

**Checked:** a 12-hour simulation of these orbits found no moment when one planet's moons could touch a neighbor. The belt has a clear lane between 15.7 and 17.1.

**The cost:** the system becomes 1.9 times wider, and most planets get smaller. Planet close-ups are unaffected because the camera distance scales with the planet. In the overview, planets would look smaller, so it should let the outer orbits run out of frame, as it already partly does, rather than pull back to fit everything. This is the main thing to judge in a first build.

## 7. Improvement plan

Each step can ship alone. "Cost" is expected GPU load and must be measured.

### Step 1 – Orbits and spacing *(highest value; cost: none)*
- Fix the star squares.
- Add a typed `orbit` and `spin` block per planet, replacing the distance formula.
- New `orbits.ts`: pure functions that solve Kepler's equation, with unit tests.
- Orbit lines become ellipses. Today's line rotates with the planet, which only works for a circle. The fade must move into the line's shader.
- Retune the overview, star and missions cameras.

*Done when:* periods match Kepler's law within 1%; the clearance simulation passes as a test; every project can be picked and labeled on desktop and phone.

### Step 2 – Planet character *(cost: low)*
- Apply the table in 6.1: type, spin, tilt, flattening.
- Atmosphere becomes optional per planet, with its own color, thickness and day–night tint.
- Dim light gently with distance: about 2.2× across the system instead of the true 52×.

*Done when:* each planet can be identified from a thumbnail with its label hidden.

### Step 3 – Shadows, rings and moons *(cost: low to medium)*
- Store ring density in one small strip texture, used by both the ring and its shadow on the planet.
- Ring brightness responds to viewing angle: brighter with the light behind the viewer, translucent when backlit.
- Calculate moon and planet shadows directly from their spheres. No shadow maps are needed.
- Two or three shared moon surfaces (ice, rock, dust), tinted per planet, with Kepler speeds.

*Done when:* a moon's shadow crosses its planet, and moons darken behind it.

### Step 4 – Living surfaces *(cost: medium)*
- Drifting cloud layer on Tankua. Bands on giants move at different speeds by latitude, with one long-lived storm on Sinq Health.
- Light scattering in the atmosphere with few steps, only for the planet in focus and only at high quality. Others keep the cheaper edge glow.

*Done when:* frame rate stays within 5% of today in close-ups.

### Step 5 – Star and sky *(cost: medium)*
- Star rotation that slows toward the poles, a few sunspot groups, a soft corona with streamers, and rare small prominences.
- A separate sky for this scene: small steady points and a faint procedural Milky Way. It must match the black-hole scene's sky closely enough for the passage between them.

*Done when:* text over the star keeps its contrast, and the passage shows no visible change of sky.

### Step 6 – Asteroid belt *(cost: low; optional)*
- A sparse belt of roughly 600 instanced rocks, fewer on phones, with one or two gaps. They move at Kepler speeds calculated in the shader.

*Done when:* it reads as faint dust in the overview and never as an obstacle.

**Not recommended:** true scale, n-body gravity (orbits would drift and could break), large texture downloads, comets and lens flares.

**Every step:** lint, type check, production build, the existing panel and touch tests, about 60 fps on the desktop test machine and at least 40 in the simulated phone test. Reduced motion shows a still frame, and the page still works without WebGL.

## 8. Implementation direction

| File | Change |
|---|---|
| `src/types/celestial.ts` | Add `orbit`, `spin`, `flattening`, optional `atmosphere`; a `giant` type |
| `src/data/projects.ts` | Values from 6.1 and 6.2. No change to portfolio content |
| `src/engine/solar-system/orbits.ts` | **New.** Kepler solver and clearance check |
| `src/engine/solar-system/PlanetBody.ts` | Split up: moons and rings move to their own files |
| `src/engine/solar-system/shaders.ts` | Shadows, flattened normals, per-planet atmosphere |
| `src/engine/solar-system/{StarBody,SkyField,AsteroidBelt}.ts` | **New,** in steps 5 and 6 |
| `src/engine/solar-system/SolarSystemAdapter.ts` | Use orbit data; retune cameras |

Constraints:
- No new dependency. Code adapted from anyone else is recorded in `THIRD_PARTY_NOTICES.md`.
- Still one renderer and one loop. New materials go through `compileMaterials()`, or they will stall on first use.
- Flattened planets need corrected surface normals, shadows and edge glow, not just a scaled mesh.
- ADR-004 (art-directed scale) still applies. If approved, add an ADR recording the design statement.

## 9. Decisions for the owner

1. **Wider spacing.** Recommended: accept it. The alternative keeps today's size and shows moons only near the planet in focus. It is more compact, but less honest.
2. **Sinq Health becomes a giant.** Recommended: yes. Otherwise an ocean world sits beyond the frost line.
3. **Scope.** Recommended: steps 1 to 3 first, then review. They correct the physics and bring most of the visible change at the lowest rendering cost.

## 10. Limits of this study

- Performance costs for steps 4 to 6 are estimates.
- The comparison of existing designs relies on descriptions by their makers and by Wikipedia.

## 11. Results of steps 1 to 3 (2026-12-17)

Built as planned, with these differences:

- **Starting positions are chosen per planet** (`orbit.start`). An even spread left most planets out of the overview. Seven of the eight are now in view when a visitor arrives. They drift from there.
- **Shadows are sharper than physics allows.** Our star is so large for its system that true shadows would blur away.
- **Seasons start near midsummer,** so the ring and its shadow are well placed on arrival.
- **EHTDA spins forward at 98° of tilt.** A tilt above 90° already makes it turn backward. The −70 s first proposed would have reversed it twice.
- **Sinq Health's storm is already there,** but painted on. Moving bands remain in step 4.
- **ECWC is framed from 25% farther away,** to fit its ring.

Checks:

- `npm test` covers Kepler's laws and 12 hours of clearance between neighbors.
- The desktop test machine holds about 60 fps at 1280×800. With the frame cap removed, the new version's best frame times match or beat the old one, except at ECWC (6.9 ms against 4.6 ms).
- On the simulated phone, old and new loaded in the same range (about 12 to 27 s each) while other programs were using the machine. Frame rates there were too noisy to compare, so the target of 40 fps is **not confirmed**. Repeat on a quiet machine or a real phone.
