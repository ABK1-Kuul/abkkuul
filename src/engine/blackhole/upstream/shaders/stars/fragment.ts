// From https://github.com/ibra-kdbra/black-hole (MIT), commit e32213d. See THIRD_PARTY_NOTICES.md.

const shader = /* glsl */ `
varying vec3 vColor;
varying float vTwinkle;

void main() {
  vec2 uv = gl_PointCoord;
  float distanceToCenter = length(uv - 0.5);
  float alpha = 0.02 / distanceToCenter;
  // Changed here: without max(), the corners turned negative and showed as
  // dark squares.
  alpha *= max(1.0 - distanceToCenter * 2.0, 0.0);
  alpha *= vTwinkle;
  gl_FragColor = vec4(vColor, alpha);
}
`;

export default shader;
