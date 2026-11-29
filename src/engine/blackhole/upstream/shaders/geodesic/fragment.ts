// From https://github.com/ibra-kdbra/black-hole (MIT), commit e32213d. See THIRD_PARTY_NOTICES.md.
import inverseLerp from "../partials/inverseLerp";
import remap from "../partials/remap";

const shader = /* glsl */ `
/**
 * Geodesic photo mode: every pixel integrates a null geodesic backwards
 * from the camera.
 *
 * Schwarzschild (a = 0) uses the compact form
 *
 *   d2x/dl2 = -3/2 rs h^2 x / r^5,   h = |x x v|  (conserved)
 *
 * A spinning hole uses the Kerr metric in Kerr-Schild coordinates,
 * g_uv = eta_uv + f l_u l_v, integrated as a Hamiltonian system
 *
 *   H = 1/2 [ p.p - E^2 - f (l.p + E)^2 ],  dx/dl = dH/dp,  dp/dl = -dH/dx
 *
 * with the spatial gradient taken by central differences. Frame dragging,
 * the displaced D-shaped shadow and the tightened prograde photon orbits
 * all emerge from the metric. The spin axis is +y, matching the disc.
 */

uniform float uTime;
uniform vec3 uCameraPosition;
uniform mat3 uCameraBasis;
uniform float uTanHalfFov;
uniform float uAspect;

uniform float uRs;
uniform float uSpinA;          // Kerr a, in world length units (0..M)
uniform float uInnerRadius;
uniform float uOuterRadius;
uniform float uEscapeRadius;

uniform sampler2D uGradientTexture;
uniform sampler2D uNoisesTexture;
uniform float uFlowSpeed;
uniform float uDoppler;
uniform float uRedshift;
uniform float uTurbulence;
uniform float uBrightness;

varying vec2 vUv;

${inverseLerp}
${remap}

#define MAX_STEPS 320
#define KERR_STEPS 260

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

/**
 * Celestial sphere for escaped rays: hashed stars + the nebula octaves
 */
vec3 background(vec3 direction) {
  float su = atan(direction.z, direction.x) / 6.2831853 + 0.5;
  float sv = acos(clamp(direction.y, -1.0, 1.0)) / 3.1415926;

  float n1 = texture(uNoisesTexture, vec2(su, sv) * 3.0).r;
  float n2 = texture(uNoisesTexture, vec2(su, sv) * 5.0).g;
  float clouds = smoothstep(0.3, 0.95, n1 * 0.7 + n2 * 0.35);
  vec3 color = mix(vec3(0.13, 0.04, 0.19), vec3(0.04, 0.14, 0.18), n2) * clouds * 0.5;

  vec2 grid = vec2(su, sv) * vec2(700.0, 350.0);
  vec2 cell = floor(grid);
  vec2 local = fract(grid) - 0.5;
  float rnd = hash21(cell);
  if(rnd > 0.992) {
    vec2 offset = vec2(hash21(cell + 13.1), hash21(cell + 7.7)) - 0.5;
    float d = length(local - offset * 0.8);
    float star = smoothstep(0.25, 0.0, d) * (0.4 + 0.6 * hash21(cell + 3.3));
    vec3 tint = mix(vec3(1.0, 0.82, 0.62), vec3(0.75, 0.85, 1.0), hash21(cell + 5.5));
    color += star * tint * 1.3;
  }

  return color;
}

/**
 * Disc emission at a plane crossing - the same recipe as the raster disc
 * (bounded Keplerian shear, radial inflow, Doppler beaming with the
 * photon's true arrival direction, redshift)
 */
vec4 discSample(vec3 point, vec3 photonDirection) {
  float radius = length(point.xz);
  float v = clamp((uOuterRadius - radius) / (uOuterRadius - uInnerRadius), 0.0, 1.0);

  float M = 0.5 * uRs;
  float r3 = radius * radius * radius;
  float omega = sqrt(M / r3) + 2.0 * uSpinA * M / r3;
  float azimuth = atan(point.x, point.z) / 6.2831853;

  float rRef = mix(uInnerRadius, uOuterRadius, 0.3);
  float r3Ref = rRef * rRef * rRef;
  float omegaRef = sqrt(M / r3Ref) + 2.0 * uSpinA * M / r3Ref;
  float rigid = omegaRef * uTime;
  float shear = omega - omegaRef;

  float cycle = 36.0;
  float t = uTime / cycle;
  float offsetA = (fract(t) - 0.5) * cycle;
  float offsetB = (fract(t + 0.5) - 0.5) * cycle;
  float weightB = abs(2.0 * fract(t) - 1.0);

  float shiftA = (rigid + shear * offsetA) * uFlowSpeed / 6.2831853;
  float shiftB = (rigid + shear * offsetB) * uFlowSpeed / 6.2831853;

