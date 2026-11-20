# Design System

## Art direction

Hybrid realistic/futuristic. The space environment should feel cinematic and atmospheric, while the interface should remain restrained and editorial.

## Palette

Initial tokens; refine after the first visual prototype.

```css
:root {
  --space-black: #07090E;
  --nebula-shadow: #141A25;
  --stellar-gold: #E8B66D;
  --starlight: #E5E8EF;
  --cosmic-blue: #80B7D8;
  --nebula-violet: #A68CD7;
}
```

## UI principles

- Glass panels should be subtle, not opaque frosted cards everywhere.
- Use thin borders, restrained glow, and generous spacing.
- Keep body text readable against the scene.
- Use a modern sans-serif for primary text and a restrained monospace for telemetry/labels.
- Motion should communicate hierarchy and spatial focus, not decorate every element.
- Avoid excessive glow, saturated gradients, dense HUDs, and tiny text.

## 3D art direction

- Black hole: dramatic, scientific, high contrast.
- Star: warm white/gold identity anchor.
- Planets: distinct surfaces and atmospheres, with enough visual difference to identify each project.
- Moons: smaller, clearly subordinate skill markers.
- Background: deep starfield with subtle nebula detail.
- Orbit paths: delicate and low contrast until focused.

## UI states

Define consistent states for:
- idle;
- hover/focus;
- selected;
- transitioning;
- disabled/unavailable;
- loading/error fallback.

## Responsive behavior

On small screens:
- simplify background particles and post-processing;
- reduce the number of visible labels;
- use tap-to-focus rather than hover;
- ensure panels fit within the viewport;
- preserve conventional page navigation and contact access.
