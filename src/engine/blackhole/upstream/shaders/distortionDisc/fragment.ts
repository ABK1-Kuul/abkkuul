// From https://github.com/ibra-kdbra/black-hole (MIT), commit e32213d. See THIRD_PARTY_NOTICES.md.
import inverseLerp from "../partials/inverseLerp";
import remap from "../partials/remap";

const shader = /* glsl */ `
uniform float uFade;

varying vec2 vUv;

${inverseLerp}
${remap}

void main() {
  float distanceToCenter = length(vUv - 0.5);
  float strength = remap(distanceToCenter, 0.2 / 3.0, 0.5 / 3.0, 1.0, 0.0);
  strength = smoothstep(0.0, 1.0, strength);

  float alpha = remap(distanceToCenter, 0.26, 0.45, 1.0, 0.0);
  alpha = smoothstep(0.0, 1.0, alpha);

  // Fade the field toward the plane border so no hard edges show up in the
  // lensed image, and keep the in-plane pull subtle
  gl_FragColor = vec4(vec3(strength * alpha * 0.35 * uFade), 1.0);
}
`;

export default shader;
