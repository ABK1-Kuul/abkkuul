// From https://github.com/ibra-kdbra/black-hole (MIT), commit e32213d. See THIRD_PARTY_NOTICES.md.
import inverseLerp from "../partials/inverseLerp";
import remap from "../partials/remap";

const shader = /* glsl */ `
uniform float uTime;
uniform sampler2D uGradientTexture;
uniform sampler2D uNoisesTexture;
uniform float uInnerRadius;
uniform float uOuterRadius;
uniform float uSchwarzschildRadius;
uniform float uSpin;
uniform float uFlowSpeed;
uniform float uDoppler;
uniform float uRedshift;
uniform float uTurbulence;
uniform float uBrightness;
uniform float uHotSpot;
uniform float uHotSpotPhase;
uniform float uHotSpotRadius;

varying vec2 vUv;
varying vec3 vWorldPosition;

${inverseLerp}
${remap}

void main() {
  // Radius of this fragment: uv.y goes 0 (outer edge) -> 1 (inner edge)
  float radius = mix(uOuterRadius, uInnerRadius, vUv.y);

  // Keplerian angular velocity omega = sqrt(GM / r^3) with GM = rs / 2
  // (c = 1), plus Lense-Thirring frame dragging (2 a M^2 / r^3) for a
  // spinning hole. Inner plasma laps the outer disc, shearing the noise.
  float M = 0.5 * uSchwarzschildRadius;
  float r3 = radius * radius * radius;
  float omega = sqrt(M / r3) + uSpin * 2.0 * M * M / r3;

  // Split the rotation into a rigid part (wraps forever, no artifacts) and
  // the differential shear. Unbounded shear would slowly wind the pattern
  // into frozen filaments, so two half-offset shear phases are crossfaded
  // flow-map style: churn stays turbulent at any runtime. The radial drift
  // keeps the plasma visibly falling inward, like the original scene.
  float rRef = mix(uInnerRadius, uOuterRadius, 0.3);
  float omegaRef = sqrt(M / (rRef * rRef * rRef)) + uSpin * 2.0 * M * M / (rRef * rRef * rRef);
  float rigid = omegaRef * uTime;
  float shear = omega - omegaRef;

  float cycle = 36.0;
  float t = uTime / cycle;
  float offsetA = (fract(t) - 0.5) * cycle;
  float offsetB = (fract(t + 0.5) - 0.5) * cycle;
  float weightB = abs(2.0 * fract(t) - 1.0);

  float shiftA = (rigid + shear * offsetA) * uFlowSpeed / 6.2831853;
  float shiftB = (rigid + shear * offsetB) * uFlowSpeed / 6.2831853;

  float inflow = uTime * uFlowSpeed;
  vec4 noiseA = vec4(
    texture(uNoisesTexture, vec2((vUv.x - shiftA) * 1.0, vUv.y - inflow * 0.050)).r,
    texture(uNoisesTexture, vec2((vUv.x - shiftA) * 2.0, vUv.y - inflow * 0.040)).g,
    texture(uNoisesTexture, vec2((vUv.x - shiftA) * 1.0, vUv.y - inflow * 0.030)).b,
    texture(uNoisesTexture, vec2((vUv.x - shiftA) * 2.0, vUv.y - inflow * 0.020)).a);
  vec4 noiseB = vec4(
    texture(uNoisesTexture, vec2((vUv.x - shiftB) * 1.0, vUv.y - inflow * 0.050)).r,
    texture(uNoisesTexture, vec2((vUv.x - shiftB) * 2.0, vUv.y - inflow * 0.040)).g,
    texture(uNoisesTexture, vec2((vUv.x - shiftB) * 1.0, vUv.y - inflow * 0.030)).b,
    texture(uNoisesTexture, vec2((vUv.x - shiftB) * 2.0, vUv.y - inflow * 0.020)).a);

