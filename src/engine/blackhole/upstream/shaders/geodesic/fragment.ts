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
