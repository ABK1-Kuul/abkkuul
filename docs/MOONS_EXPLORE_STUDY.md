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

