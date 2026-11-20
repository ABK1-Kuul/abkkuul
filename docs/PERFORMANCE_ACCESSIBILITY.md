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

