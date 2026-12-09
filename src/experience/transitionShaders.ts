export const transitionVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/**
 * First half: the image stretches toward the center and goes dark. Second half:
 * an opening edged with light grows from the center. Streaks cover the swap.
 * Works on display-ready colors.
 */
export const transitionFragment = /* glsl */ `
uniform sampler2D tScene;
uniform float uProgress;
uniform float uAspect;
varying vec2 vUv;

const int TAPS = 12;

float hash(float n) {
  return fract(sin(n * 127.1) * 43758.5453);
}

/** Short dashes of starlight rushing outward from the center. */
vec3 streaks(vec2 p, float radius) {
  float angle = atan(p.y, p.x) / 6.2831853 + 0.5;
  vec3 sum = vec3(0.0);
  for (int layer = 0; layer < 2; layer++) {
    float count = layer == 0 ? 90.0 : 150.0;
    float position = angle * count;
    float id = floor(position) + float(layer) * 311.0;
    float across = abs(fract(position) - 0.5) * 2.0;
    float thin = 1.0 - smoothstep(0.0, 0.35, across);
    float along = fract(log(radius + 0.02) * 0.45 - uProgress * (5.0 + 4.0 * hash(id)) + hash(id + 7.0));
    float dash = smoothstep(0.72, 0.97, along) * (1.0 - smoothstep(0.97, 1.0, along));
    vec3 tint = mix(vec3(1.0, 0.72, 0.42), vec3(0.62, 0.8, 1.0), hash(id + 3.0));
    sum += tint * thin * dash * step(0.45, hash(id + 13.0));
  }
  return sum * smoothstep(0.03, 0.45, radius);
}

void main() {
  vec2 fromCenter = vUv - 0.5;
  vec2 p = fromCenter * vec2(uAspect, 1.0);
  float radius = length(p);
  float fall = clamp(uProgress * 2.0, 0.0, 1.0);
  float arrive = clamp(uProgress * 2.0 - 1.0, 0.0, 1.0);

  // Zoom blur, strongest around the swap. Noise hides the separate samples.
  float blur = 0.32 * pow(fall, 4.0) * pow(1.0 - arrive, 4.0);
  float jitter = hash(dot(gl_FragCoord.xy, vec2(0.0671, 0.5837)));
  vec3 color = vec3(0.0);
  for (int i = 0; i < TAPS; i++) {
    float t = (float(i) + jitter) / float(TAPS);
    color += texture2D(tScene, 0.5 + fromCenter * (1.0 - blur * t)).rgb;
  }
  color /= float(TAPS);

  if (uProgress < 0.5) {
    color *= 1.0 - smoothstep(0.8, 0.98, fall);
  } else {
    float opening = 1.9 * smoothstep(0.0, 0.62, arrive);
    color *= 1.0 - smoothstep(opening * 0.72, opening + 0.001, radius);
    // A thin bright rim with a faint glow, echoing the hole's photon ring.
    float edge = abs(radius - opening * 0.86);
    float rim = exp(-edge / (0.004 + 0.008 * opening)) + 0.22 * exp(-edge / (0.02 + 0.07 * opening));
    color += vec3(1.0, 0.86, 0.68) * rim * (1.0 - smoothstep(0.15, 0.5, arrive));
  }

  color += streaks(p, radius) * smoothstep(0.5, 1.0, fall) * (1.0 - smoothstep(0.1, 0.6, arrive)) * 0.75;
  gl_FragColor = vec4(min(color, 1.0), 1.0);
}
`;
