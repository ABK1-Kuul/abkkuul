# Performance and Accessibility Requirements

## Performance

- Use one primary renderer and one coordinated animation loop.
- Profile before optimizing; record frame time and GPU-heavy effects.
- Use adaptive pixel ratio / render resolution where appropriate.
- Use instancing for repeated stars, particles, and similar objects.
- Avoid unnecessary allocations in per-frame update functions.
- Pause or reduce rendering when the page is hidden or the experience is offscreen.
- Keep expensive geodesic rendering for selected cinematic moments if profiling shows it is viable; do not assume it should run continuously at maximum resolution.
- Provide mobile quality settings and a non-WebGL fallback.
- Lazy-load heavy experience modules when possible.
- Dispose geometries, materials, textures, render targets, and event listeners on teardown.

## Accessibility

- Respect `prefers-reduced-motion`.
- Provide a reduced-motion path that skips or simplifies camera travel and transitions.
- All chapter navigation must be keyboard accessible.
- Provide DOM controls for selecting projects; do not make raycasting the only selection mechanism.
- Discovery panels must be readable by screen readers and have sensible focus behavior.
- Escape/close controls must be available when a panel is open.
- Do not rely on hover alone.
- Maintain sufficient text contrast over changing backgrounds.
- Provide a semantic contact form with labels, validation feedback, and clear submission status.
- Keep essential content available when WebGL is unsupported or disabled.

## Reliability

- Handle WebGL initialization errors.
- Handle context loss/restoration where practical.
- Clean up event listeners and animation loops.
- Avoid accessing browser-only APIs during server rendering.
- Test resize, tab visibility, mobile orientation, and route transitions.
