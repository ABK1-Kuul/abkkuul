// From https://github.com/ibra-kdbra/black-hole (MIT), commit e32213d. See THIRD_PARTY_NOTICES.md.
import inverseLerp from "../partials/inverseLerp";
import remap from "../partials/remap";

const shader = /* glsl */ `
varying vec2 vUv;

${inverseLerp}
${remap}

void main() {
  float distanceToCenter = length(vUv - 0.5);
  float strength = remap(distanceToCenter, 0.2, 0.5, 1.0, 0.0);
  strength = smoothstep(0.0, 1.0, strength);

  // Keep the deflection moderate at the shadow edge so the lensing bends
  // the star field without over-magnifying the silhouette
  strength *= 0.35;

  gl_FragColor = vec4(vec3(strength), 1.0);
}
`;

export default shader;
