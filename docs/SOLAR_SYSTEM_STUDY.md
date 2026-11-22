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

