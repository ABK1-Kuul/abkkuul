# Engine Audit

Phase 0 deliverable. Audit date: 2026-12-16.

| Repository | Role | Commit audited |
| --- | --- | --- |
| [ibra-kdbra/black-hole](https://github.com/ibra-kdbra/black-hole) | Black-hole engine | `e32213d` (v2.7.0) |
| [KyleGough/solar-system](https://github.com/KyleGough/solar-system) | Solar-system foundation | `ac4b49a` (v1.0.0) |

**Method.** Source reading, git history, and comparison against the published Three.js 0.153.0 and 0.185.1 packages. Neither app was installed, built, or run, so performance and visual statements below are predictions from code, not measurements. No upstream code or assets have been copied into this project.

## 1. Summary

- **Both engines can share one renderer, one loop, and one Three.js version.** Neither can be dropped in: each creates its own renderer, loop, controls, and DOM UI at startup.
- **Black hole: good fit.** Its scene modules depend on a small host object, so most can be reused nearly unchanged once `Experience.js` is replaced by our adapter.
- **Solar system: useful, but a real port.** It targets Three.js r153. Against r185, three of its shader files fail to compile and its lighting goes almost black. It has no teardown and breaks server rendering on import.
- **Blocker: the solar-system license is PolyForm Noncommercial 1.0.0.** Whether this portfolio qualifies is doubtful (section 2). Get written permission before copying anything.
- **Most solar-system textures should not ship.** Several have unknown or unverifiable terms. Project planets are fictional, so we do not need real planet maps.

### Decisions needed from the owner

| # | Decision | Recommendation | Blocks |
| --- | --- | --- | --- |
| 1 | Solar-system license | Ask Kyle Gough for written permission to use and adapt the code in this portfolio | Phase 3 |
| 2 | Black-hole provenance | Ask ibra-kdbra to confirm authorship of the 2023 code (section 2) | Not obtainable, per the owner (2026-12-16); recorded in `THIRD_PARTY_NOTICES.md` |
| 3 | Planet surfaces | Our own procedural textures, plus CC BY maps where useful | Phase 3 visuals |

Phases 1 and 2 can start without decision 1.

## 2. Licensing

This is a technical reading, not legal advice.

### Solar system: PolyForm Noncommercial 1.0.0

- Use, modification, and distribution are allowed only for a *permitted purpose*, meaning a noncommercial one. Personal use qualifies only "without any anticipated commercial application".
- `PROJECT_VISION.md` ends the site with an invitation to collaborate. A portfolio meant to win jobs or clients can plausibly be read as commercial. The license text does not address portfolios.
- Deploying the site distributes the code to every visitor's browser, so this is not only about a public repository.
- Any copy must carry the license (or its URL) and this line: `Required Notice: Copyright Kyle Gough (https://kylegough.github.io/solar-system/)`.
- The terms cannot be sublicensed, so ported files could not be relicensed under MIT.
- **Older commits are not a workaround.** The license was added in `ed49058` on 2026-09-06. Earlier commits have no license, which grants no reuse rights.

**License gate: cleared on 2026-12-16 (ADR-006).** The options were to clear it in one of these ways, then record it in `ARCHITECTURE_DECISIONS.md`:

1. **Written permission** from Kyle Gough covering this portfolio (recommended). 103 of the 112 commits are theirs and the rest are bots, so one person can grant it.
2. **An owner decision** that the site is noncommercial, accepting the risk and keeping it true over time.
3. **Independent implementation**: keep the repository as a behavior and design reference, and write our own code from documented techniques, without copying or translating its source.

If permission is refused, option 3 still delivers the same experience. The architecture in section 6 is the same either way.

### Black hole: MIT, with an open provenance question

The current `LICENSE` is MIT and allows our use with the copyright notice retained. Two facts are worth resolving:

- The first code commits (2023-05-13) declared `"license": "UNLICENSED"`. MIT was added on 2026-12-04, with no mention of other authors.
- That first version resembles Bruno Simon's 2022 black-hole material: the same noise bake, disc, distortion, and composition design, and the same `package.json` conventions. His [webgl-black-hole](https://github.com/brunosimon/webgl-black-hole) predates it, is marked `UNLICENSED`, and has no license file.

Direct comparison found **little shared text** with that repository (for example, 2 of 23 distinct disc-shader lines, and those are generic). So this is not evidence of copying from it. Bruno Simon also ran a [2022 workshop](https://brunosimon.notion.site/Awwwards-2022-Workshop-Bruno-Simon-add300a6b00b42fb958ce3722666912c) with downloadable starter and final files; we could not read that page or compare those files.

An MIT grant only covers what its author owns, so ask ibra-kdbra about the origin. Most of the engine (physics, geodesics, jets, tidal disruption) was written in 2026. The files with 2023 origins are the disc, stars, noises, distortion, and composition.

### Solar-system assets

Credits come from the upstream README. "Verified" means we read the terms at the source.

| Asset | Credited source | Terms | Ship? |
| --- | --- | --- | --- |
| Sun, Jupiter, Saturn, Uranus, Neptune maps | Solar System Scope | Verified: CC BY 4.0, commercial use allowed | Yes, with attribution |
| Saturn ring strip | Not named separately | Probably Solar System Scope, unconfirmed | Get it from the source |
| Ganymede | Askaniy (DeviantArt) | Verified: CC BY 3.0 | Yes, with attribution |
| Mercury, Moon, Earth night lights, Phobos, Deimos | NASA and partners | NASA media is generally free to use, but we did not confirm terms per item | After checking each item |
| Venus, Earth, Mars maps, including bump and cloud maps | Planet Pixel Emporium | Site unreachable during the audit | No |
| Io | A phys.org news article | No license stated upstream | No |
| Callisto, Europa, Titan, Triton | Hobby and reference sites | No terms found, or page unreachable | No |
| Background cubemap (6 PNGs) | **No credit at all** | Unknown | No |
| Point-of-interest photos | NASA and partners | Not checked | Not needed |

## 3. Current project

