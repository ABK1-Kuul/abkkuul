# Moons and Explore Mode Study

Status: **approved by the owner. Steps 1 and 2 were built on 2026-12-17** (see section 12). Steps 3 and 4 wait for review. Sections 1 to 5 describe the site before that work.

## 1. Findings in brief

**Moons look like decoration.** They carry real information, one skill each, but nothing in the 3D scene lets a visitor use it.

1. **Moons do not respond.** Pointing at or clicking one does nothing, in either mode.
2. **Their names are hidden most of the time.** On desktop, a typical moon is named 41% of the time, so a visitor may never read some of them.
3. **The best story is missing.** Five skills appear in more than one project: PostgreSQL in three; React Native, SQLite, PHP and Windows Server in two each. Nothing shows it, and the same skill looks different in each place.

**Explore mode is a camera, not exploration.** A visitor can turn and zoom around one object, but not travel.

4. **You cannot go anywhere.** Zooming in on a planet from the overview never reaches it, and zooming out from a planet never returns to the system. The only way to move on is to open a full panel, which takes the camera away.
5. **Dragging feels right at only one distance.** Up close, the view turns almost three times too fast.
6. **Releasing a drag stops dead,** and zoom stops at an invisible wall.
7. **The camera can pass through a moon** at Mescott.
8. **Two accessibility gaps:** turning the view requires a drag or a keyboard, and nothing pauses the moving scene.

## 2. What we have now

### 2.1 Moons

| Aspect | Today |
|---|---|
| Meaning | One per project skill: 24 moons, 18 different skills |
| Looks | Three shared gray maps, chosen by position. Size alternates between two values with no meaning |
| Size on screen | About 33 px in a planet close-up, 2 to 6 px in the overview |
| Motion | Correct Kepler speeds, 60 to 113 seconds per orbit |
| Names | Only beside the planet in view. Never in the overview |
| Highlight | Hovering a skill in an open panel inflates its moon to 1.7×. Mouse only. If the moon is behind the planet, nothing visible happens |
| Selection | None. `pick()` tests the star, planets and job beacons, not moons |

**How often each name was visible,** sampled for 64 seconds per planet in the running site:

| Screen | Planet | Each moon | No name at all |
|---|---|---|---|
| Desktop | Dev-Sync | 41%, 31%, 76% | 10% |
| Desktop | Mescott | 41%, 23%, 25%, 36% | 33% |
| Desktop | ECWC | 64%, 37%, 44%, 31% | 6% |
| Desktop | EHTDA | 76%, 51% | 11% |
| Phone | Mescott | 56%, 46%, 14%, 0% | 21% |
| Phone | ECWC | 69%, 49%, 43%, 36% | 9% |

Names disappear when the moon is behind the planet, behind the text panel, or off the screen. Seeing a whole moon family needs a camera about 10.5 planet radii away. Ours stands at 7.2.

### 2.2 Explore mode

| Aspect | Today |
|---|---|
| Model | Turn and zoom around whatever the page was showing. That center cannot change |
| Zoom range | 0.45× to 2.2× the starting distance, then a hard stop |
| Drag | 0.005 radians per pixel at every distance |
| Release | Eases to a stop with no glide |
| Click a planet | Opens its full panel at once |
| On-screen controls | Two zoom buttons and one line of text, which does not say planets can be selected |
| Keyboard | Arrows turn, plus and minus zoom, Escape leaves. No way to reach a planet |
| Way back | Escape or "Exit explore". No reset |

**The drag numbers.** For a planet's surface to stay under the pointer, the turn per pixel must change with distance:

| Camera distance | Needed | Ours |
|---|---|---|
| 3.2 radii (closest) | 0.0018 | 0.005, 2.8× too fast |
| 7.2 radii (start) | 0.0049 | 0.005, correct |
| 15.8 radii (farthest) | 0.0117 | 0.005, 2.3× too slow |

**Worth keeping:** it starts exactly where the guided camera was, the center is always an object, limits prevent getting lost, the page never scrolls by accident, and the way out is always visible.

## 3. Research

### 3.1 Real moons

From NASA's [Jupiter](https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html) and [Saturn](https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html) moon fact sheets.

| Moon | Reflects | Character |
|---|---|---|
| Enceladus | 100% | Brilliant white ice |
| Europa | 68% | Pale and smooth, crossed by dark lines |
| Ganymede | 44% | Dark and light ground side by side |
| Titan | 22% | Hidden in haze |
| Callisto | 19% | Dark and cratered |
| Iapetus | 5% and 50% | One dark face, one bright face |

- **Moons differ more than planets do.** Our three grays miss the most striking thing about them.
- **All but one of the 13 we checked keep one face to their planet,** as ours already do. The exception is Hyperion, which tumbles.
- **Moons are lit twice:** by the star, and faintly by light from their planet. Ours have a black night side.

### 3.2 Choosing things that move

- Selecting a moving object is [considerably harder and more error-prone](https://cs.uwaterloo.ca/~mkhasan/moving-target-selection.html) than selecting a still one, because it can slip away at the moment of the click.
- [Offering a still copy to select](https://www.research.autodesk.com/?p=2310) was strong enough that the paper's other technique beat the standard one only when the still copy was unavailable.
- Selecting [whichever target is nearest the pointer](https://www.dgp.toronto.edu/papers/tgrossman_CHI2005.pdf) clearly outperforms requiring a direct hit.

### 3.3 Moving through 3D space

The most useful source is Autodesk's [Safe 3D Navigation](https://www.research.autodesk.com/publications/safe-3d-navigation/), based on about 55 people over two years.

- Newcomers got into trouble **within 30 seconds** and had a hard time recovering.
- When lost, people ignored Home and Undo and kept using the tool in their hand. **Prevention matters more than recovery.**
- Showing people what they turn around ended a whole class of confusion.
- Free zoom toward the pointer was **deliberately left out** for novices, because it leads into empty space.
- A toolbar was not enough. New users did not know where to start.

Also:
- Animated moves between views [help people build a mental map at no cost in speed](https://www.cs.umd.edu/projects/hcil/jazz/learn/papers/CS-TR-3964.pdf).
- [iOS scrolling](https://medium.com/@esskeetit/how-uiscrollview-works-e418adc47060) is the glide most people already know. Its speed fades to about a third every half second.
- [Mapbox](https://docs.mapbox.com/mapbox-gl-js/api/handlers/) also glides after a drag, with a speed limit.
- NASA's Eyes keeps its [free-flying camera behind a key](https://science.nasa.gov/blogs/eyes/2026/09/03/nasas-eyes-software-august-release-notes/), not in its main controls.

### 3.4 Accessibility rules

- **[Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements) (WCAG 2.2, AA):** anything done by dragging must also work with simple clicks or taps. Keyboard support does not count. W3C's own example is a map with arrow buttons. We have none.
- **[Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide) (A):** movement that starts by itself, lasts over five seconds and runs beside other content needs a way to pause it. By our reading this covers our background on the whole page. Following the system's reduced-motion setting is good, but it is not a control on the page.

## 4. Judgments

| Question | Decision | Why |
|---|---|---|
| Free flight with WASD keys? | **No** | Leads to empty space, which is where newcomers get lost |
| Zoom toward the pointer? | **No.** Travel to objects instead | Same reason |
| Should moon size show skill level? | **No** | We would be inventing a measurement |
| Should moon size mean anything? | **Yes:** how many projects use the skill | True, and already in our data |
| Should each of 18 skills have its own surface? | **No.** Five families of material | Nobody can tell 18 moons apart at 40 pixels |
| Inflate a moon to highlight it? | **No.** Draw a ring around it | Inflating breaks its scale and its shadow |
| Arrows pointing at off-screen planets? | **No.** A short list of places | Less clutter, and it works with a keyboard |
| A time-speed slider? | **No.** Pause only | More control than visitors need |
| Sound? | **Not now** | Needs licensed assets and careful opt-in |
| Move the guided camera back to fit all moons? | **No** | Planets would shrink by a third. Explore can show the family |

## 5. Design statement

> **Every moon is a door, and Explore is how you walk through them.**
>
> A moon is a skill you can point at, name and follow to wherever else it was used. Explore is not a flight simulator. It is holding a small solar system in your hands: it turns with your finger, glides when you let go, and takes you to anything you choose. You always know where you are, and you can always step back.

**Principles**

1. **Anything named can be chosen.** If it has a label, it responds.
2. **The world stays under your finger.** Movement matches the hand at every distance.
3. **Always centered on something.** There is no empty place to end up.
4. **Motion yields to intent.** When someone reaches for a moon, time slows for them.
5. **Nothing important lives only in 3D.** Every skill, link and place is also ordinary page content.

## 6. Moons: the target

### 6.1 Looks

Five materials follow the kind of skill. Four of the groups already exist in the Profile section.

| Family | Material | Skills |
|---|---|---|
| Languages and frameworks | Gray cratered rock, like our Moon | TypeScript, React, React Native, Electron, PHP, Python |
| Data | Bright ice with fine dark lines, like Europa | PostgreSQL, MySQL, SQLite |
| Infrastructure | Dark ground with pale grooves, like Ganymede | Windows Server, Ubuntu packaging, Gradle |
| Integrations | One dark face and one bright, like Iapetus: two worlds joined | Telegram Mini Apps, Biometric devices, Active Directory/LDAP |
| Product surfaces *(new group)* | Golden haze, like Titan | CLI, VS Code extension, Web dashboard |

- **The same skill looks the same everywhere.** PostgreSQL is the same ice moon at all three planets.
- **Size shows reach:** 0.11, 0.13 or 0.15 planet radii for skills used in one, two or three projects. That is about 39, 46 and 53 px in a close-up, up from 33.
- **Light from the planet** faintly tints each moon's night side.
- **A faint arc** trails each moon, so the family reads as orbits and not as loose rocks.

### 6.2 Behavior

| State | What happens |
|---|---|
| Resting | Moon, faint arc, small name |
| Reaching | Pointer comes near: the nearest moon gets a thin ring, its name brightens, and time eases to about 15% speed |
| Focused by keyboard | The same, from the skill's button on the page |
| Chosen | The camera travels to the moon, with its planet behind, and a small card opens |
| Connected | Fine lines run to every other planet that uses the skill, and those planets brighten |

**The skill card** shows the skill's name, its family, and "Used in": each project with its tagline, linked. Choosing another project travels to the same skill's moon there. Every word comes from existing data. No descriptions or levels are invented.

**On the page:** each project stop lists its skills as buttons. This also solves the hidden names, because the list never orbits out of sight.

## 7. Explore: the target

### 7.1 Feel

| Action | Target |
|---|---|
| Drag | The surface stays under the pointer at every distance |
| Release | Glides and settles in about a second. Touching again stops it at once |
| Reaching a limit | Gives a little, then eases back |
| Zoom | Steady steps. Never closer than just outside the moons |
| Travel | Smooth flight of 1 to 3 seconds. A drag takes over at any time |
| Reduced motion | No glide, no slow time, instant moves |

### 7.2 Places

Explore has three levels: **System → Planet → Moon**.

- **Choosing** an object travels there, and the visitor keeps control. A small card gives its name, one line and an "Open project" button. The full panel opens only on request.
- **Zooming out** past a planet's limit returns to the system. It always leads to more context, so it is safe to do automatically.
- **Zooming in** on the system while pointing at a planet travels to that planet. Pointing at nothing just stops at the limit.
- **A path** such as `System › ECWC › PostgreSQL` shows where you are. Each part is a button.
- **A list of places** offers the star and all eight projects.

### 7.3 Controls

One quiet bar along the bottom: the path, then turn (four arrows), zoom, recenter and pause. On phones the arrows sit behind a single "Move" button.

- **Pause** belongs to the whole page, not only to Explore.
- **First steps:** "Drag to turn" shows until the visitor has dragged. Then "Choose a planet to travel there" shows until they have. Then nothing.
- **Keyboard:** arrows turn, plus and minus zoom, 0 recenters, Backspace goes up a level, Escape leaves. Places, skills and controls are real buttons.

```
┌──────────────────────────────────────────────────────────────┐
│ ABKKUUL                Profile Projects Experience   [Exit]  │
│                                                              │
│                        ◌ SQLite                              │
│                   .-""""-.                 ┌───────────────┐ │
│       ⊙ PostgreSQL        \                │ PostgreSQL    │ │
│     ‾‾‾‾‾‾‾‾‾\  ECWC       |‾‾‾‾‾‾         │ Data          │ │
│                '-......-'                  │ Used in       │ │
│                                            │ · Mescott     │ │
│                                            │ · ECWC (here) │ │
│                                            │ · RedFox      │ │
│                                            └───────────────┘ │
│  System › ECWC › PostgreSQL     ← ↑ ↓ →   − +   ⟲   ❚❚        │
└──────────────────────────────────────────────────────────────┘
```

## 8. Plan

Each step can ship alone. Suggested review points follow steps 2 and 4.

### Step 1 – Moons respond *(foundation)*
- One skill record per skill, with its family. Projects refer to skills by ID.
- Moons can be pointed at and chosen. The nearest within 28 px wins, and a moon in front of its planet beats the planet.
- Ring highlight, slow time, and the page-wide pause button.

*Done when:* a moving moon can be chosen on the first try at least 9 times in 10, with mouse and touch, in an automated test. Pausing stops all motion, and the choice lasts for the visit.

### Step 2 – Skills tell their story
- The skill card, one per skill, using the same URL approach as other panels (ADR-008), such as `#skill-postgresql`.
- Skill buttons on every project stop. Connection lines between planets.
- The five materials, sizes by reach, planet light and orbit arcs.

*Done when:* every skill can be reached by mouse, touch and keyboard, and without WebGL. The card lists exactly the projects that use the skill. `npm test` still shows no moon reaching a neighbor.

**Review.**

### Step 3 – Explore feels right
- Drag matched to distance, glide, soft limits, recenter and turn buttons.
- A closest distance that clears every moon.

*Done when:* a point on the surface stays within a few pixels of the pointer through a slow drag at any zoom. No zoom level puts the camera inside a moon's path. Everything works without dragging.

### Step 4 – Explore goes places
- Three levels, travel on choosing, the small card, zooming between levels, the path and the list of places.
- First-step hints.

*Done when:* a visitor can go from the system to a skill's moon, on to the same skill at another planet, and back, without leaving Explore. Leaving returns to the same place on the page.

**Review,** then try it with three to five people who have not seen it. Ask them to find which projects use PostgreSQL, and watch where they hesitate in the first 30 seconds.

**Every step:** lint, type check, tests, production build, accessibility scan, about 60 fps on the desktop test machine, and the standing phone target of 40 fps, still to be confirmed on a real phone.

## 9. Implementation direction

| File | Change |
|---|---|
| `src/data/skills.ts`, `src/types/portfolio.ts` | **New** skill records and families |
| `src/engine/solar-system/MoonSystem.ts` | Families, sizes, arcs, ring, planet light |
| `src/engine/solar-system/ConnectionLines.ts` | **New.** Lines between planets |
| `src/engine/solar-system/SolarSystemAdapter.ts` | Moons in `pick()` and `getShot()` |
| `src/experience/ExploreCamera.ts` | Drag by distance, glide, soft limits, levels |
| `src/experience/exploreInput.ts` | Release speed, new keys |
| `src/experience/ExperienceManager.ts` | Time scale, pause, travel within Explore |
| `src/experience/ExploreMode.tsx` | Bar, path, places, hints |
| `src/components/overlays/SkillPanel.tsx` | **New** skill card |

Constraints:
- **Slow time must be gradual.** Orbits are calculated from the clock, so the clock itself slows. Nothing may jump.
- Only `CameraDirector` moves the camera. Travel in Explore is another shot for it.
- React receives small events, such as "arrived at ECWC". It never reads camera or moon positions.
- No new dependency. Expected cost is small: two more surface maps, thin lines, and no new full-screen pass. This must be measured.

## 10. Decisions for the owner

1. **Skill families.** Is the grouping in 6.1 right? In particular: a new "Product surfaces" group, and Gradle and Ubuntu packaging under Infrastructure.
2. **Choosing a planet in Explore travels there first,** instead of opening the full panel. Recommended: yes. Outside Explore, nothing changes.
3. **Order.** Recommended: steps 1 and 2, then your review, then 3 and 4.

## 11. Limits of this study

- Name visibility was sampled at one moment in the orbits, on six planet and screen combinations.
- No real visitors were observed. The research comes from other products, mostly CAD tools and desktop pointing.
- The moving-target paper was read in abstract only. The iOS figure comes from developers' measurements, not from Apple.
- Slow time at 15%, the glide length and the moon sizes are starting values, to be tuned by eye.

## 12. Results of steps 1 and 2

Built on 2026-12-17. The pause button described here was later removed at the owner's request (ADR-014).

| Check | Result |
|---|---|
| Moving moon chosen on the first try | Mouse 30 of 32, touch 31 of 32, across all eight planets. Target: 9 in 10 |
| Moon speed while reaching | 26 px/s falls to 4 px/s |
| Pause | Both scenes stand completely still. The choice survives a reload |
| Skill links | All 24 open the right card at the right moon. 18 cards |
| Without WebGL, without JavaScript, reduced motion | Cards open and links work |
| Tests, lint, types, build | Pass. No moon can reach a neighbor |
| Accessibility scan | No violations on the page, a skill card, or Explore |

The mouse test corrects its aim once on the way to the moon, as a hand does.

Changes from the plan:

- **The catch area is 44 px in empty sky,** and 28 px over a planet. With 28 px everywhere, the first test caught only 18 of 25.
- **The camera keeps to a moon's day side.** The planet is behind the moon for part of each orbit, not always. Staying behind it would show a dark moon half the time.
- **The ring shows through planets,** so a skill chosen from the list can be found while its moon is hidden.

Still open:

- Frame rate reached 60 fps on planet stops. The skill card was measured only while other programs were loading the computer, where it matched a planet stop.
- A real phone and a screen reader have not been tried.
- The pause button cannot be reached while a card is open, because a card makes the rest of the page inactive. Close the card first.

## 13. Results of step 3, with the owner's additions

Built on 2026-12-17, together with the part of step 4 that it needed: traveling on choosing, the small card, zooming out to the system, and the list of places. ADR-014 and ADR-015 record the additions: the fall, satellites, tails, and no pause button.

| Check | Result |
|---|---|
| Turning | From straight above to straight below |
| Zooming out | The whole system fits, even from above. Explore opens from the side that spreads it out best |
| Moving moon chosen on the first try | Mouse 31 of 32, touch 31 of 32 |
| Frame rate, desktop test machine | 60 fps in the system. Near the hole 41 to 49, and about 30 while its two views cross over. With other programs loading the computer, 20 to 40 near the hole |
| Reduced motion | The fall becomes a cut. Places and cards work |
| Without WebGL | No Explore button. All jobs and projects are in the page |
| Accessibility scan | No violations at the hole or at a satellite |

Still open: first-step hints, the path, a real phone, and a screen reader.

The controls, limits and Escape were refined after the owner's next review: see `EXPLORE_REFINEMENT_GUIDE.md`.
