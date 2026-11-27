// From https://github.com/ibra-kdbra/black-hole (MIT), commit e32213d. See THIRD_PARTY_NOTICES.md.

const shader = /* glsl */ `
uniform float uTime;
uniform sampler2D uNoisesTexture;
uniform float uIntensity;

varying vec2 vUv;

void main() {
  // Two drifting octaves of the baked periodic noise make slow, wispy
  // clouds on the celestial sphere
  float drift = uTime * 0.0015;
  float n1 = texture(uNoisesTexture, vUv * 3.0 + drift).r;
  float n2 = texture(uNoisesTexture, vec2(vUv.x * 5.0 - drift, vUv.y * 5.0)).g;
  float n3 = texture(uNoisesTexture, vUv * 9.0).b;

