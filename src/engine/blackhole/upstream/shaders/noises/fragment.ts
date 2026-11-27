// From https://github.com/ibra-kdbra/black-hole (MIT), commit e32213d. See THIRD_PARTY_NOTICES.md.
import perlin3dPeriodic from "../partials/perlin3dPeriodic";

const shader = /* glsl */ `
varying vec2 vUv;

${perlin3dPeriodic}

void main() {
  float perlin1 = perlin3dPeriodic(vec3(vUv.xy * 5.0, 12.34), vec3(5.0));
  float perlin2 = perlin3dPeriodic(vec3(vUv.xy * 10.0, 34.56), vec3(10.0));
  float perlin3 = perlin3dPeriodic(vec3(vUv.xy * 20.0, 56.78), vec3(20.0));
  float perlin4 = perlin3dPeriodic(vec3(vUv.xy * 40.0, 56.78), vec3(40.0));
  gl_FragColor = vec4(perlin1, perlin2, perlin3, perlin4);
}
`;

export default shader;
