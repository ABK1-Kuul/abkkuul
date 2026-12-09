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

