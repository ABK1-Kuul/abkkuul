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

