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

