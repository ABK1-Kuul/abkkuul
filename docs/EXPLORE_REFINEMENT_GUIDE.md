# Explore Refinement Guide

Written 2026-12-17, from the owner's review of the fall, the satellites and travel (ADR-014, ADR-015).

## 1. Zooming at the black hole

**Reported:** while zooming in with a mouse or touchpad, the view starts zooming out. The buttons do not show it.

**Measured:** 227 simulated wheel and touchpad events. The distance to the hole never rose. The size of the hole on screen did fall:

| Distance (horizon radii) | 14 | 9 | 7 | 5 | 4 | 3 | 1 |
|---|---|---|---|---|---|---|---|
| Shadow size on screen, before | 0.60 | **0.83** | 0.72 | 0.53 | **0.48** | 0.49 | 0.83 |

**Cause:** the lens widened from 35° to 95° between 9 and 1 radii, faster than the hole grew. A button press moves so far that it jumps over this stretch. A wheel moves slowly through it.

**Fix:**
1. Turn the rule around. Choose how large the shadow should look, always growing, and calculate the lens from that. A test proves it grows at every distance.
2. Ignore single opposite events in the middle of a scroll. Touchpads send them when fingers lift.
3. Pinching on a touchpad zooms as far as the fingers move. It was about six times too slow.
4. The wheel also works while the pointer rests on the controls.

## 2. Zooming out returns through the black hole

One rule for every level: **zooming out past the limit goes up one level.**

```
black hole  ⇄  whole system  ⇄  planet or satellite
```

- From the system, the visitor is pulled backward through the dark and comes out in front of the black hole. It is the arrival, reversed.
- **The limit holds first.** A strong flick stops there, so the whole system can be seen. Pushing on leaves, and a line shows how close that is.
- **A scroll never carries over** from one level into the next. It must stop first, or a short time must pass.
- **Second bug found:** slow wheel notches could never leave a planet (40 in a row). The limit pulled back faster than they pushed. Pushes now add up.

## 3. The controls

Split around the middle, as the owner described. Turning is on the left, zooming on the right.

**At the black hole.** The middle shows what to do next: a mouse with a rolling wheel, or rising arrows on a touch screen. The two instruments sit over their own side.

```
 Distance                     ╭─╮                  Escape speed
 12.8 horizon radii           │•│                  28% of light
 ( ← → ↑ ↓ )         Scroll up to fall in             ( − + ⟲ )
                          Skip the fall
```

On a touch screen at the hole, swiping up must really move closer, or the arrows would lie. Sideways swipes still turn. Pinching works everywhere.

**In the solar system.** The menu is replaced by a small chart of the system itself: the hole, the whole system, each planet in orbit order with its own colors, relative size and ring, then the satellites. Every destination is visible and one press away. Pointing at one lights up the real planet.

```
                       Choose a destination
 ( ← → ↑ ↓ )     ◉  ⊙ │ ● ● ● ● ● ◍ ● ● │ ⌖ ⌖ ⌖      ( − + ⟲ )
```

On phones the chart scrolls sideways with names under each item, above the two pills.

The chart is the one expressive element. Everything around it stays quiet.

## 4. Leaving a planet or satellite

| Way | Device |
|---|---|
| A "Whole system" button on the destination's card | All |
| Escape goes up one level. The key is shown on the button it presses | Keyboard |
| Keep zooming or pinching out, with a hint at the limit | Wheel, touchpad, touch |
| The chart | All, from tablets up |

Escape closes an open panel first, then leaves the planet, then leaves Explore. The "Esc" label moves with it.

## 5. Done when

- The shadow grows at every step of a slow scroll, on wide and tall screens (test).
- Slow notches, fast notches, a touchpad and buttons can all leave a planet and the system.
- One long flick never crosses two levels.
- Everything works by keyboard, by touch, and with reduced motion. No accessibility violations.

## 6. Results

All four points are built, on 2026-12-17.

| Check | Result |
|---|---|
| Distance or shadow size reversing while zooming in | Never: in the calculation from 45 to 0.1 radii on three screen shapes, and over 127 live touchpad steps with stray opposite ones |
| Slow wheel notches to leave a planet from its first view | 9. Before: not in 40 |
| One strong flick out from a planet | Stops at the whole system |
| Pushing on at the system's limit | Pulled out to the black hole |
| Phone | Two to three swipes to fall in. Two pinches leave a planet, or one tap on the card |
| Keyboard only, and reduced motion | Both directions work |
| Accessibility scan at the hole, the system and a planet | No violations |
| Screens | 320, 390, 820, 844 (on its side) and 1280 px wide, without sideways overflow |

On a phone at a planet, the chart is hidden to leave room. The card leads back to it.

Still open: a real touchpad, a real phone, and a screen reader. Touchpads and touch were simulated.
