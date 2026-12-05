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

  vec3 color;
  float height;
#if STYLE == 0
    // Terrain: a flat sea with rising land and pale caps.
    vec3 warp = vec3(fbm(p * 2.0, 4), fbm(p * 2.0 + 9.0, 4), fbm(p * 2.0 + 31.0, 4));
    float h = fbm(p * 1.7 + warp * 0.8, 7) * 1.5 + 0.48;
    float land = smoothstep(0.47, 0.5, h);
    color = mix(mix(uPalette[0], uPalette[1], smoothstep(0.15, 0.47, h)),
                mix(uPalette[2], uPalette[3], smoothstep(0.52, 0.82, h)), land);
    float cap = smoothstep(0.82, 0.9, abs(dir.y) + fbm(p * 5.0, 4) * 0.2);
    color = mix(color, vec3(0.86, 0.91, 0.95), cap);
    height = max(max(h, 0.47), cap * 0.55);
#elif STYLE == 1
    // Banded: stretched, swirling cloud belts.
    float swirl = fbm(vec3(p.x * 2.5, p.y * 7.0, p.z * 2.5), 5);
    float lat = dir.y * 5.0 + swirl * 0.9;
    // One oval storm, which pushes the bands around it.
    const vec3 eye = vec3(0.0, -0.36, 0.933);
    vec2 q = vec2(dir.x, dot(dir, vec3(0.0, 0.933, 0.36)) * 1.9) / 0.34;
    vec2 ragged = vec2(swirl, fbm(p * 6.0 + 5.0, 4));
    float r = length(q + ragged * 0.45);
    float front = uStorm * step(0.0, dot(dir, eye));
    lat += front * sign(q.y) * exp(-r * r * 0.6) * 0.7;
    float band = 0.5 + 0.5 * sin(lat * 3.0 + fbm(vec3(uSeed, lat * 1.3, 0.5), 3) * 4.0);
    band = mix(band, 0.5 + swirl, 0.35);
    color = ramp(mix(0.62, band, uContrast));
    float spiral = 0.5 + 0.5 * sin(r * 8.0 - atan(q.y, q.x) + fbm(p * 14.0, 4) * 6.0);
    float storm = front * (1.0 - smoothstep(0.5, 1.05, r));
    color = mix(color, ramp(0.9 - 0.3 * exp(-r * r * 4.0) - 0.2 * spiral), storm * 0.85);
    height = 0.5 + swirl * 0.06;
#elif STYLE == 2
    // Cracked: bright ridges over dark plates.
    vec3 q = p * 2.2 + fbm(p * 3.0, 4) * 0.7;
    float ridge = max(1.0 - abs(fbm(q, 6)) * 4.5, 0.0);
    float h = ridge * ridge * ridge * 0.75 + fbm(p * 4.0, 5) * 0.5 + 0.18;
    // Long, thin scratches that cross each other.
    vec3 bend = p * 1.5 + fbm(p * 1.5, 3) * 0.5;
    float lines = 0.0;
    for (int i = 0; i < 3; i++) {
      float near = abs(gnoise(bend * (1.4 + float(i) * 0.9) + float(i) * 7.3));
      lines = max(lines, (1.0 - smoothstep(0.0, 0.022 + float(i) * 0.01, near)) * (1.0 - float(i) * 0.2));
    }
    h = clamp(mix(h, lines * 0.8 + fbm(p * 3.0, 5) * 0.45 + 0.12, uFine), 0.0, 1.0);
    color = ramp(h);
    height = 0.5 - h * 0.25;
#else
    // Cratered: dusty ground with pits of several sizes.
    float base = fbm(p * 2.4, 6);
    float pits = craters(p * 3.0) + 0.5 * craters(p * 7.0 + 3.0) + 0.25 * craters(p * 15.0);
    color = ramp(0.45 + base * 0.9 + pits * 0.16);
    height = clamp(0.5 + base * 0.25 + pits * 0.14, 0.0, 1.0);
    float ice = smoothstep(0.91, 0.94, abs(dir.y) + base * 0.14) * uPolarIce;
    color = mix(color, vec3(0.9, 0.88, 0.86), ice * 0.9);
    // The dark side ends in ragged patches, with crater floors filled first.
    float dark = smoothstep(-0.06, 0.06, dir.x + fbm(p * 3.0, 5) * 0.55 - pits * 0.05) * uTwoFaced;
    color *= mix(vec3(1.0), vec3(0.13, 0.1, 0.085), dark);
#endif
  gl_FragColor = vec4(color, height);
}
`;

export const bodyVertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vObjectNormal;
varying vec3 vWorldPosition;
varying vec3 vCenter;
varying mat3 vRotation;
void main() {
  vUv = uv;
  vObjectNormal = normalize(position);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPosition = world.xyz;
  vCenter = modelMatrix[3].xyz;
  vRotation = mat3(normalize(modelMatrix[0].xyz), normalize(modelMatrix[1].xyz), normalize(modelMatrix[2].xyz));
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

/**
 * Planet or moon surface. The star is the only light and sits at the world
 * origin. OCCLUDERS is how many spheres may block it; RING adds ring shadows;
 * PLANETSHINE adds light reflected by the first occluder, a moon's planet.
 */
export const planetFragment = /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uTexel;
#ifdef PLANETSHINE
uniform vec3 uShine;
#endif
uniform vec3 uAtmosphere;
/** How strongly the air shows at the edge. 0 for airless worlds. */
uniform float uAir;
uniform float uRelief;
uniform float uSea;
uniform float uSunlight;
/** Height from pole to pole, relative to the width. */
uniform float uPolar;
/** Center and radius of each body that can block the star. */
uniform vec4 uOccluders[OCCLUDERS];
#ifdef RING
uniform sampler2D uRing;
/** Inner edge, outer edge. */
uniform vec2 uRingSpan;
#endif
varying vec2 vUv;
varying vec3 vObjectNormal;
varying vec3 vWorldPosition;
varying vec3 vCenter;
varying mat3 vRotation;

/** Share of the star still visible past a sphere. */
float sunPast(vec4 sphere, vec3 L) {
  vec3 offset = sphere.xyz - vWorldPosition;
  float along = dot(offset, L);
  if (along <= 0.0 || sphere.w <= 0.0) return 1.0;
  float miss = length(offset - L * along);
  // Shadows soften with distance. Our star is so large for its system that
  // true softness would erase them, so this treats it as a smaller light.
  float soft = sphere.w * 0.06 + along * 0.02;
  return mix(0.04, 1.0, smoothstep(sphere.w - soft, sphere.w + soft, miss));
}

void main() {
  vec4 surface = texture2D(uMap, vUv);
  float dx = texture2D(uMap, vUv + vec2(uTexel.x, 0.0)).a - texture2D(uMap, vUv - vec2(uTexel.x, 0.0)).a;
  float dy = texture2D(uMap, vUv + vec2(0.0, uTexel.y)).a - texture2D(uMap, vUv - vec2(0.0, uTexel.y)).a;

  vec3 n = normalize(vObjectNormal);
  vec3 east = normalize(vec3(n.z, 0.0, -n.x) + 1e-5);
  // Slopes look steeper near the poles because the map is stretched there.
  float stretch = max(length(n.xz), 0.2);
  // A flattened planet's ground faces the poles a little more.
  n = normalize(n / vec3(1.0, uPolar, 1.0));
  vec3 north = cross(n, east);
  vec3 bumped = normalize(n - uRelief * (dx / stretch * east + dy * north));
  vec3 N = normalize(vRotation * bumped);
  vec3 smoothN = normalize(vRotation * n);

  vec3 L = normalize(-vWorldPosition);
  vec3 V = normalize(cameraPosition - vWorldPosition);
  float facing = dot(smoothN, L);
  // Fade relief at night, so slopes can't catch light the star can't reach.
  float light = max(mix(facing, dot(N, L), smoothstep(0.0, 0.2, facing)), 0.0);

  float sun = 1.0;
  for (int i = 0; i < OCCLUDERS; i++) sun *= sunPast(uOccluders[i], L);
#ifdef RING
  vec3 axis = vRotation[1];
  float height = dot(axis, L);
  float reach = dot(vCenter - vWorldPosition, axis) / height;
  if (reach > 0.0) {
    float radius = length(vWorldPosition + L * reach - vCenter);
    float t = (radius - uRingSpan.x) / (uRingSpan.y - uRingSpan.x);
    if (t > 0.0 && t < 1.0) sun *= exp(-texture2D(uRing, vec2(t, 0.5)).a * 3.0 / max(abs(height), 0.15));
  }
#endif

  vec3 received = vec3(light * sun * uSunlight + 0.012);
#ifdef PLANETSHINE
  // Strongest where the planet shows the moon its day side.
  vec3 toPlanet = normalize(uOccluders[0].xyz - vWorldPosition);
  float day = 0.5 + 0.5 * dot(toPlanet, normalize(uOccluders[0].xyz));
  received += uShine * max(dot(smoothN, toPlanet), 0.0) * day * uSunlight;
#endif
  vec3 color = surface.rgb * received;

  float sea = uSea * (1.0 - smoothstep(0.471, 0.48, surface.a));
  color += sea * pow(max(dot(N, normalize(L + V)), 0.0), 90.0) * light * sun * vec3(1.0, 0.9, 0.75) * 0.5;

  // Looking through more air at the edge. Low sun turns it warm.
  float rim = pow(1.0 - max(dot(smoothN, V), 0.0), 3.5);
  vec3 air = mix(uAtmosphere * vec3(1.5, 0.75, 0.5), uAtmosphere, smoothstep(-0.05, 0.4, facing));
  color += air * rim * uAir * smoothstep(-0.12, 0.35, facing) * mix(0.3, 1.0, sun);
  // Stay below the bloom threshold: only the star should glow.
  gl_FragColor = vec4(min(color, 0.98), 1.0);
}
`;

/** Works in the planet's own space, where a flattened planet is a ball. */
export const haloVertex = /* glsl */ `
varying vec3 vPosition;
varying vec3 vCamera;
varying vec3 vSun;
void main() {
  mat4 toLocal = inverse(modelMatrix);
  vPosition = position;
  vCamera = (toLocal * vec4(cameraPosition, 1.0)).xyz;
  vSun = (toLocal * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/** Air beyond a planet's edge, brightest on the sunlit side. */
export const haloFragment = /* glsl */ `
uniform vec3 uAtmosphere;
uniform float uRadius;
/** Thickness of the air, in planet radii. */
uniform float uHeight;
uniform float uSunlight;
varying vec3 vPosition;
varying vec3 vCamera;
varying vec3 vSun;

void main() {
  vec3 ray = normalize(vPosition - vCamera);
  vec3 closest = vCamera - ray * dot(vCamera, ray);
  float height = clamp((length(closest) / uRadius - 1.0) / uHeight, 0.0, 1.0);
  // Air thins out quickly with height.
  float density = exp(-height * 3.5) * (1.0 - height);
  float facing = dot(normalize(closest), normalize(vSun));
  vec3 air = mix(uAtmosphere * vec3(1.5, 0.75, 0.5), uAtmosphere, smoothstep(-0.1, 0.4, facing));
  gl_FragColor = vec4(air * density * smoothstep(-0.25, 0.45, facing) * 0.55 * uSunlight, 1.0);
}
`;

export const starFragment = /* glsl */ `
uniform float uTime;
varying vec3 vObjectNormal;
varying vec3 vWorldPosition;
varying vec3 vCenter;
${noise}

void main() {
  vec3 p = normalize(vObjectNormal);
  float flow = fbm(p * 3.0 + vec3(0.0, uTime * 0.02, 0.0), 3);
  float grain = fbm(p * 9.0 + flow * 2.5 + uTime * 0.04, 4);
  float heat = 0.62 + flow * 0.6 + grain * 0.85;
  float facing = max(dot(normalize(vWorldPosition - vCenter), normalize(cameraPosition - vWorldPosition)), 0.0);
  vec3 color = mix(vec3(0.95, 0.25, 0.04), vec3(1.0, 0.72, 0.34), smoothstep(0.25, 0.75, heat));
  color = mix(color, vec3(1.0, 0.93, 0.78), smoothstep(0.7, 1.1, heat));
  // Cooler toward the edge, like a real star's limb.
  gl_FragColor = vec4(color * mix(0.5, 1.45, pow(facing, 0.6)), 1.0);
}
`;

/** The ring lies flat in its own space, with the planet at the center. */
export const ringVertex = /* glsl */ `
varying vec3 vPosition;
varying vec3 vCamera;
varying vec3 vSun;
void main() {
  mat4 toLocal = inverse(modelMatrix);
  vPosition = position;
  vCamera = (toLocal * vec4(cameraPosition, 1.0)).xyz;
  vSun = (toLocal * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/**
 * A thin layer of ice particles that reflects light on its sunlit face and
 * lets some through to the other (Chandrasekhar's single scattering).
 */
export const ringFragment = /* glsl */ `
/** Brightness (r) and optical depth / 3 (a), from inner to outer edge. */
uniform sampler2D uRing;
uniform vec2 uRingSpan;
uniform vec3 uColor;
uniform float uPlanetRadius;
uniform float uPolar;
uniform float uSunlight;
varying vec3 vPosition;
varying vec3 vCamera;
varying vec3 vSun;

void main() {
  float t = (length(vPosition.xy) - uRingSpan.x) / (uRingSpan.y - uRingSpan.x);
  vec4 ring = texture2D(uRing, vec2(t, 0.5));
  float depth = ring.a * 3.0;

  vec3 L = normalize(vSun - vPosition);
  vec3 V = normalize(vCamera - vPosition);
  // Slanted light crosses more of the layer.
  float sun = max(abs(L.z), 0.06);
  float view = max(abs(V.z), 0.06);
  float covered = 1.0 - exp(-depth / view);

  float light;
  if (L.z * V.z > 0.0) {
    light = sun / (sun + view) * (1.0 - exp(-depth * (1.0 / sun + 1.0 / view)));
  } else {
    float gap = sun - view;
    if (abs(gap) < 0.01) gap = 0.01;
    light = abs(sun / gap * (exp(-depth / sun) - exp(-depth / (sun - gap))));
  }
  // Particles hide their own shadows when the star is right behind the viewer,
  // and glow when it is right behind them.
  float phase = dot(L, V);
  light *= 1.0 + 0.5 * exp((phase - 1.0) * 60.0) + 1.5 * pow(max(-phase, 0.0), 8.0);

  // The planet's shadow. Dividing by its height makes the planet a ball.
  vec3 squash = vec3(1.0, 1.0, uPolar);
  vec3 p = vPosition / squash;
  vec3 s = normalize(L / squash);
  float along = dot(p, s);
  float miss = length(p - s * along) / uPlanetRadius;
  float lit = max(smoothstep(0.97, 1.03, miss), step(0.0, along));

  vec3 color = uColor * ring.r * light * uSunlight * 1.5 * mix(0.02, 1.0, lit);
  // Color already includes coverage, so the blending must not apply it again.
  gl_FragColor = vec4(min(color, 0.98), covered);
}
`;

/** Film-style tone curve, then conversion for display. */
export const outputFragment = /* glsl */ `
uniform sampler2D tDiffuse;
varying vec2 vUv;
void main() {
  vec3 x = texture2D(tDiffuse, vUv).rgb;
  x = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
  x *= 1.0 - 0.35 * smoothstep(0.35, 0.85, length(vUv - 0.5));
  gl_FragColor = vec4(mix(x * 12.92, 1.055 * pow(x, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, x)), 1.0);
}
`;

export const satelliteVertex = /* glsl */ `
/** Color (rgb) and how metallic it is (a), from the model. */
attribute vec4 color;
varying vec4 vColor;
varying vec3 vNormal;
varying vec3 vWorldPosition;
void main() {
  vColor = color;
  vNormal = mat3(modelMatrix) * normal;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPosition = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

/** Lit by the star at the origin, like everything else. */
export const satelliteFragment = /* glsl */ `
varying vec4 vColor;
varying vec3 vNormal;
varying vec3 vWorldPosition;
void main() {
  vec3 L = normalize(-vWorldPosition);
  vec3 V = normalize(cameraPosition - vWorldPosition);
  vec3 N = normalize(vNormal);
  if (dot(N, V) < 0.0) N = -N;
  float light = max(dot(N, L), 0.0);
  float gloss = mix(0.25, 1.0, vColor.a);
  vec3 glint = mix(vec3(0.5), vColor.rgb * 2.0, vColor.a) * pow(max(dot(N, normalize(L + V)), 0.0), 40.0);
  // Foil reflects a little starlight from every side, which keeps shapes readable.
  float sky = 0.07 + 0.08 * pow(1.0 - max(dot(N, V), 0.0), 2.0);
  vec3 color = vColor.rgb * (light * 1.25 + sky) + glint * gloss * light;
  gl_FragColor = vec4(min(color, 0.98), 1.0);
}
`;
