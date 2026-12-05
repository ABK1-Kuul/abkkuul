/** Gradient noise and layered noise, shared by the star and planet surfaces. */
const noise = /* glsl */ `
vec3 hash3(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453);
}
float gnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(dot(hash3(i), f), dot(hash3(i + vec3(1, 0, 0)), f - vec3(1, 0, 0)), u.x),
        mix(dot(hash3(i + vec3(0, 1, 0)), f - vec3(0, 1, 0)), dot(hash3(i + vec3(1, 1, 0)), f - vec3(1, 1, 0)), u.x), u.y),
    mix(mix(dot(hash3(i + vec3(0, 0, 1)), f - vec3(0, 0, 1)), dot(hash3(i + vec3(1, 0, 1)), f - vec3(1, 0, 1)), u.x),
        mix(dot(hash3(i + vec3(0, 1, 1)), f - vec3(0, 1, 1)), dot(hash3(i + vec3(1, 1, 1)), f - vec3(1, 1, 1)), u.x), u.y),
    u.z);
}
float fbm(vec3 p, int octaves) {
  float sum = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < octaves; i++) {
    sum += amplitude * gnoise(p);
    p = p * 2.03 + 17.1;
    amplitude *= 0.5;
  }
  return sum;
}
`;

export const screenVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/**
 * Paints one planet's color (rgb) and height (a) onto an unwrapped map. STYLE
 * is set per material, so each program compiles only the code it needs.
 */
export const bakeFragment = /* glsl */ `
uniform float uSeed;
uniform vec3 uPalette[4];
/** Strength of cloud bands. */
uniform float uContrast;
uniform float uStorm;
uniform float uPolarIce;
uniform float uTwoFaced;
uniform float uFine;
varying vec2 vUv;
${noise}

vec3 ramp(float t) {
  t = clamp(t, 0.0, 1.0) * 3.0;
  vec3 c = mix(uPalette[0], uPalette[1], smoothstep(0.0, 1.0, t));
  c = mix(c, uPalette[2], smoothstep(1.0, 2.0, t));
  return mix(c, uPalette[3], smoothstep(2.0, 3.0, t));
}

/** Round pits scattered over the surface: depth below and rim above zero. */
float craters(vec3 p) {
  vec3 cell = floor(p);
  float h = 0.0;
  for (int x = -1; x <= 1; x++)
  for (int y = -1; y <= 1; y++)
  for (int z = -1; z <= 1; z++) {
    vec3 c = cell + vec3(x, y, z);
    vec3 r = hash3(c) * 0.5 + 0.5;
    float size = 0.15 + 0.4 * r.x * r.y;
    float d = length(p - c - r) / size;
    h -= (1.0 - smoothstep(0.6, 1.0, d)) * 0.6;
    float rim = (d - 1.0) * 6.0;
    h += 0.35 * exp(-rim * rim);
  }
  return h;
}

void main() {
  // Matches the UV layout of THREE.SphereGeometry.
  float phi = vUv.x * 6.2831853;
  float theta = (1.0 - vUv.y) * 3.1415927;
  vec3 dir = vec3(-cos(phi) * sin(theta), cos(theta), sin(phi) * sin(theta));
  vec3 p = dir + uSeed * 0.731;

