const noise = /* glsl */ `
float hash21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float field(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  mat2 turn = mat2(0.82, 0.57, -0.57, 0.82);
  float v = 0.0;
  float a = 0.54;
  for (int i = 0; i < 4; i++) {
    v += field(p) * a;
    p = turn * p * 2.04 + vec2(13.1, 7.7);
    a *= 0.48;
  }
  return v;
}

float fbm3(vec2 p) {
  mat2 turn = mat2(0.80, 0.60, -0.60, 0.80);
  float v = field(p) * 0.56;
  p = turn * p * 2.05 + vec2(9.2, -6.4);
  v += field(p) * 0.29;
  p = turn * p * 2.08 + vec2(-11.7, 5.1);
  v += field(p) * 0.15;
  return v;
}

float ridged3(vec2 p) {
  mat2 turn = mat2(0.80, 0.60, -0.60, 0.80);
  float v = 0.0;
  float a = 0.58;
  float w = 1.0;
  for (int i = 0; i < 3; i++) {
    float r = 1.0 - abs(field(p) * 2.0 - 1.0);
    r = r * r * w;
    w = clamp(r * 1.8, 0.0, 1.0);
    v += r * a;
    p = turn * p * 2.08 + vec2(19.3, -11.7);
    a *= 0.48;
  }
  return v;
}

float interleavedGradientNoise(vec2 xy) {
  return fract(52.9829189 * fract(dot(xy, vec2(0.06711056, 0.00583715))));
}
`;

const uniforms = /* glsl */ `
uniform vec3 sun;
uniform vec2 glowCenter;
uniform vec2 pointer;
uniform float pointerActive;
uniform float linearFloat;
uniform float warmth, exposure, sunlight, ambient, fog, mist, shadows, daylight, night;
uniform float cloudDensity, clock, aspect, snowline, snowSlope, detail, contours;
uniform vec2 skyShift;
uniform float seconds, meteors;

vec3 encodeBuffer(vec3 linearColor) {
  vec3 safe = max(linearColor, 0.0);
  return mix(sqrt(clamp(safe * 0.25, 0.0, 1.0)), safe, linearFloat);
}

vec3 decodeBuffer(vec3 encoded) {
  return mix(encoded * encoded * 4.0, encoded, linearFloat);
}
`;

export const skyVertex = /* glsl */ `
varying vec2 screen;
void main() {
  screen = position.xy;
  gl_Position = vec4(position.xy, 1.0, 1.0);
}
`;

export const skyFragment = /* glsl */ `
${noise}
${uniforms}
varying vec2 screen;

// Multiscale domain-warped twilight cloud density: natural feathered boundaries
// with crisp filament structure and generous clear deep-navy sky openings.
float evalCloudLayer(vec2 p, float drift, float threshold) {
  vec2 q = p + vec2(drift, -drift * 0.15);
  vec2 w1 = vec2(fbm3(q * 0.58 + vec2(2.4, -4.1)), fbm3(q * 0.54 + vec2(-6.3, 3.7)));
  // Fine strands peel away from the slower body of each bank.
  vec2 warped = q + (w1 - 0.5) * 1.38;
  float macro = fbm(warped * vec2(0.90, 1.92));
  float wisps = fbm3(warped * vec2(3.05, 5.4) - w1 * 1.15 + vec2(drift * 1.6, 0.0));
  float eroded = macro * 0.70 + wisps * 0.30 - (0.50 - wisps) * 0.22;
  return pow(smoothstep(threshold, threshold + 0.30, eroded), 1.18);
}

// A rare meteor at blue hour: one chance every 13s, visible for under a second.
float meteor(vec2 s) {
  const float period = 13.0;
  float slot = floor(seconds / period);
  float age = seconds - slot * period;
  if (hash21(vec2(slot, 4.1)) < 0.45 || age > 0.85) return 0.0;
  vec2 start = vec2(
    mix(-0.7, 0.5, hash21(vec2(slot, 1.3))) * aspect,
    mix(0.55, 0.9, hash21(vec2(slot, 2.7)))
  );
  float side = hash21(vec2(slot, 3.9)) < 0.5 ? -1.0 : 1.0;
  vec2 dir = normalize(vec2(side * 0.82, -0.57));
  float travel = age / 0.85;
  vec2 head = start + dir * travel * 0.55;
  vec2 tail = head - dir * 0.16;
  vec2 pa = vec2(s.x * aspect, s.y) - tail;
  vec2 ba = head - tail;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  float d = length(pa - ba * h);
  float life = smoothstep(0.0, 0.15, travel) * (1.0 - smoothstep(0.6, 1.0, travel));
  return (1.0 - smoothstep(0.0, 0.0032, d)) * h * h * life;
}

void main() {
  // Sky follows the horizon when the camera rises or pans between sections.
  vec2 s = screen - skyShift;
  float y = s.y * 0.5 + 0.5;
  vec2 centered = vec2(s.x * aspect, s.y);

  // Deep midnight-navy zenith through twilight indigo-lavender to warm peach horizon.
  vec3 duskZenith = vec3(0.004, 0.008, 0.025);
  vec3 duskMid = vec3(0.036, 0.042, 0.098);
  vec3 duskHorizon = vec3(0.066, 0.050, 0.084);

  vec3 dayZenith = vec3(0.065, 0.19, 0.44);
  vec3 dayHorizon = vec3(0.38, 0.52, 0.68);

  vec3 nightZenith = vec3(0.002, 0.004, 0.013);
  vec3 nightHorizon = vec3(0.009, 0.016, 0.038);

  vec3 zenith = mix(mix(duskZenith, dayZenith, daylight), nightZenith, night);
  vec3 midSky = mix(
    mix(duskMid, mix(dayZenith, dayHorizon, 0.55), daylight),
    nightZenith * 1.9,
    night
  );
  vec3 horizonCol = mix(
    mix(duskHorizon, dayHorizon, daylight),
    nightHorizon,
    night
  );

  vec3 sky = mix(horizonCol, midSky, smoothstep(0.45, 0.67, y));
  sky = mix(sky, zenith, smoothstep(0.56, 0.94, y));

  // Coherent warm peach-amber afterglow tucked along the western mountain pass.
  float duskStrength = (1.0 - daylight) * (1.0 - night * 0.92);
  float sunDx = (s.x - glowCenter.x) * aspect;
  float sunDy = y - glowCenter.y;
  float horizonSlit = exp(-pow(sunDy * 13.5, 2.0)) * exp(-abs(sunDx) * 1.08);
  float roseArch = exp(-pow((sunDy - 0.038) * 6.5, 2.0)) * exp(-abs(sunDx) * 0.74);
  sky += vec3(0.86, 0.34, 0.13) * horizonSlit * duskStrength * 1.18;
  sky += vec3(0.32, 0.085, 0.065) * roseArch * duskStrength * 0.68;

  // Daylight / golden hour sun bloom.
  float sunDist = length(vec2(sunDx * 0.6, sunDy));
  float sunVis = (1.0 - night) * smoothstep(0.0, 0.55, daylight + 0.08);
  sky += vec3(1.8, 1.15, 0.58) * exp(-sunDist * 14.0) * sunVis * 0.35;

  // Perspective-projected two-tier twilight cloud deck: defined wind-sheared
  // altocumulus banks + delicate high cirrus streaks with clear starlit breaks.
  float elevAboveHorizon = max(y - 0.38, 0.03);
  float persp = 1.0 / (elevAboveHorizon + 0.36);
  vec2 skyPlane = vec2(s.x * aspect * persp * 0.68, persp * 0.82);
  mat2 windShear = mat2(0.95, -0.28, 0.16, 0.98);
  vec2 sheared = windShear * skyPlane;

  // Layer A: high wispy twilight cirrus filaments
  float cirrus = evalCloudLayer(sheared * vec2(0.94, 1.60) + vec2(3.6, -2.1), clock * 0.32, 0.46);

  // Layer B: mid-altitude twilight cloud banks with directional sun-offset shading
  vec2 bankUV = sheared * vec2(1.16, 1.92) + vec2(-3.4, 5.4);
  float bankDrift = clock * 0.78;
  float bankDensity = evalCloudLayer(bankUV, bankDrift, 0.47);
  vec2 toSunDir = normalize(vec2(glowCenter.x - s.x, glowCenter.y - y) + vec2(0.0001));
  float bankTowardSun = evalCloudLayer(bankUV + toSunDir * vec2(0.20, 0.30), bankDrift, 0.47);

  float cirrusWindow = smoothstep(0.45, 0.58, y) * (1.0 - smoothstep(0.86, 0.98, y));
  float bankWindow = smoothstep(0.43, 0.55, y) * (1.0 - smoothstep(0.79, 0.95, y));
  float dCirrus = cirrus * cirrusWindow * 0.34;
  float dBank = bankDensity * bankWindow * 0.68;
  float totalCloud = clamp(dCirrus + dBank * (1.0 - dCirrus * 0.35), 0.0, 0.78);

  // Directional warm golden-peach underside scatter nearest the western pass,
  // deep velvety indigo-navy cloud tops/bellies away from the sun.
  float sunEdge = clamp((bankDensity - bankTowardSun) * 2.5 + 0.26, 0.0, 1.0);
  float forwardScatter = exp(-abs(sunDx) * 0.64) * exp(-max(sunDy, -0.04) * 3.5);
  float warmCatch = duskStrength * forwardScatter * (0.18 + 0.82 * sunEdge);

  vec3 cloudShadow = mix(vec3(0.013, 0.019, 0.046), vec3(0.038, 0.036, 0.076), forwardScatter * 0.52);
  vec3 cloudMidTone = vec3(0.078, 0.068, 0.128);
  vec3 cloudWarm = vec3(0.46, 0.22, 0.165);

  vec3 cirrusCol = mix(vec3(0.072, 0.066, 0.124), vec3(0.34, 0.18, 0.155), forwardScatter * duskStrength * 0.80);
  vec3 bankCol = mix(cloudShadow, cloudMidTone, sunEdge * 0.54);
  bankCol = mix(bankCol, cloudWarm, clamp(warmCatch * 1.18, 0.0, 1.0));

  vec3 cloudCol = mix(cirrusCol, bankCol, clamp(dBank / max(totalCloud, 0.001), 0.0, 1.0));
  cloudCol = mix(mix(cloudCol, vec3(0.50, 0.60, 0.70), daylight), nightHorizon * 1.15, night);

  float cloudPresence = clamp(cloudDensity / 0.18, 0.0, 1.35);
  sky = mix(sky, cloudCol, clamp(totalCloud * 0.74 * cloudPresence, 0.0, 0.86));

  // Crisp pinprick twilight starfield across clear deep-navy zenith breaks.
  // As night falls the field reaches lower, brightens and fills in.
  float starPresence =
    smoothstep(0.54 - 0.08 * night, 0.82 - 0.14 * night, y) *
    (1.0 - daylight * 0.96) *
    (0.55 + 0.6 * night);
  if (starPresence > 0.01) {
    vec2 sGrid1 = centered * 94.0;
    vec2 c1 = floor(sGrid1);
    float r1 = hash21(c1);
    vec2 o1 = 0.2 + 0.6 * vec2(hash21(c1 + 19.1), hash21(c1 - 37.4));
    float d1 = length(fract(sGrid1) - o1);
    float twinkle1 = 0.74 + 0.26 * sin(clock * 14.0 + r1 * 62.0);
    float star1 =
      step(0.991, r1) * (1.0 - smoothstep(0.018, 0.11, d1)) * twinkle1;

    vec2 sGrid2 = centered * 172.0 + vec2(43.2, -17.8);
    vec2 c2 = floor(sGrid2);
    float r2 = hash21(c2);
    vec2 o2 = 0.2 + 0.6 * vec2(hash21(c2 + 7.3), hash21(c2 - 23.1));
    float d2 = length(fract(sGrid2) - o2);
    float star2 =
      step(0.994, r2) * (1.0 - smoothstep(0.015, 0.095, d2)) * 0.58;

    vec3 starTint = mix(
      vec3(0.78, 0.86, 1.0),
      vec3(1.0, 0.94, 0.86),
      fract(r1 * 43.0)
    );
    // A faint Milky Way band across the zenith, with its own fine dust of stars.
    vec2 bandAxis = normalize(vec2(0.62, 1.0));
    float bandDist = abs(dot(centered - vec2(0.35, 0.55), vec2(bandAxis.y, -bandAxis.x)));
    float milkyWay =
      exp(-pow(bandDist * 3.4, 2.0)) *
      smoothstep(0.45, 0.95, night) *
      (0.55 + 0.45 * fbm3(centered * 3.2 + vec2(5.1, -2.3)));

    vec2 sGrid3 = centered * 300.0 + vec2(-11.6, 29.4);
    vec2 c3 = floor(sGrid3);
    float r3 = hash21(c3);
    float d3 = length(fract(sGrid3) - 0.5);
    float dust = step(0.985 - milkyWay * 0.05, r3) * (1.0 - smoothstep(0.02, 0.12, d3));
    float star3 = dust * (0.22 + 0.5 * milkyWay) * smoothstep(0.2, 0.9, night);

    float cloudOcclude = clamp(1.0 - totalCloud * 1.25, 0.0, 1.0);
    sky += vec3(0.020, 0.024, 0.040) * milkyWay * cloudOcclude * starPresence;
    sky +=
      starTint *
      (star1 * (1.08 + 0.5 * night) + star2 * (1.0 + 0.4 * night) + star3) *
      starPresence *
      cloudOcclude;
  }

  if (meteors > 0.5 && night > 0.35) {
    sky += vec3(0.9, 0.92, 1.0) * meteor(s) * smoothstep(0.35, 0.7, night) * 1.6;
  }

  gl_FragColor = vec4(encodeBuffer(sky), 1.0);
}
`;

export const landVertex = /* glsl */ `
attribute float sunVisibility;
attribute float ridgeCurvature;
attribute vec2 layerMask;

varying vec3 worldPos;
varying vec3 surfaceNormal;
varying float vSunVis;
varying float vCurvature;
varying vec2 vLayer;
varying vec2 vNdc;

void main() {
  worldPos = position;
  surfaceNormal = normal;
  vSunVis = sunVisibility;
  vCurvature = ridgeCurvature;
  vLayer = layerMask;
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  vNdc = clip.xy / max(clip.w, 0.0001);
  gl_Position = clip;
}
`;

export const landFragment = /* glsl */ `
${noise}
${uniforms}

varying vec3 worldPos;
varying vec3 surfaceNormal;
varying float vSunVis;
varying float vCurvature;
varying vec2 vLayer;
varying vec2 vNdc;

// Oren-Nayar rough matte diffuse reflectance: eliminates shiny metallic/plastic
// rock sheen while preserving dramatic grazing light across fractured facets.
float orenNayar(vec3 n, vec3 v, vec3 l, float roughness) {
  float ndl = max(dot(n, l), 0.0);
  float ndv = max(dot(n, v), 0.0);
  float s2 = roughness * roughness;
  float A = 1.0 - 0.5 * (s2 / (s2 + 0.33));
  float B = 0.45 * (s2 / (s2 + 0.09));
  vec3 lp = l - n * ndl;
  vec3 vp = v - n * ndv;
  float lenProd = dot(lp, lp) * dot(vp, vp);
  float cosPhi = lenProd > 1e-6 ? max(0.0, dot(lp, vp) * inversesqrt(lenProd)) : 0.0;
  float sinAlpha = sqrt(max(0.0, 1.0 - min(ndl, ndv) * min(ndl, ndv)));
  float tanBeta = sqrt(max(0.0, 1.0 - max(ndl, ndv) * max(ndl, ndv))) / max(max(ndl, ndv), 0.08);
  return ndl * (A + B * cosPhi * sinAlpha * tanBeta);
}

// Single-pass alpine rock micro-normal & fracture evaluation: outputs both the
// perturbed normal and reusable rib/flute/strata signals to avoid redundant ALU.
vec3 perturbRockNormal(
  vec3 n,
  vec3 wp,
  out float rockRibs,
  out float fineFlute,
  out float strataBands
) {
  vec2 p = wp.xz;
  float eps = 0.045;
  float strataTilt = wp.x * 0.09 - wp.z * 0.05;
  vec2 off1 = vec2(wp.y * 0.22, -wp.y * 0.14);
  vec2 off2 = vec2(-wp.y * 0.35, wp.y * 0.28);
  vec2 off3 = vec2(0.0, (wp.y + strataTilt) * 1.30);

  rockRibs = ridged3(p * 0.84 + off1);
  fineFlute = ridged3(p * 2.20 + off2);
  strataBands = field(p * 1.45 + off3) * 0.65 + field(p * 0.55 + off3 * 0.7) * 0.35;
  float h0 = rockRibs * 0.52 + fineFlute * 0.30 + strataBands * 0.18;

  vec2 px = p + vec2(eps, 0.0);
  float hx =
    ridged3(px * 0.84 + off1) * 0.52 +
    ridged3(px * 2.20 + off2) * 0.30 +
    (field(px * 1.45 + off3) * 0.65 + field(px * 0.55 + off3 * 0.7) * 0.35) * 0.18;

  vec2 pz = p + vec2(0.0, eps);
  float hz =
    ridged3(pz * 0.84 + off1) * 0.52 +
    ridged3(pz * 2.20 + off2) * 0.30 +
    (field(pz * 1.45 + off3) * 0.65 + field(pz * 0.55 + off3 * 0.7) * 0.35) * 0.18;

  vec3 grad = vec3((hx - h0) / eps, 0.0, (hz - h0) / eps);
  return normalize(n - grad * 0.31 * detail);
}

// Fast topography-aware multi-basin valley mist matched to terrain.ts bowls
// (4 single-octave field lookups per step -> ~4x lower GPU cost than fbm3).
void sampleValleyMist(vec3 q, float tNorm, out float density, out float topExposure) {
  vec2 warp = vec2(
    field(q.xz * 0.056 + vec2(3.7, -8.2)),
    field(q.xz * 0.060 + vec2(-5.4, 4.9))
  ) - 0.5;
  vec2 p = q.xz + warp * 5.2;

  // Four asymmetric glacial basins matched to terrain.ts spurs & troughs
  vec2 dCenter = (p - vec2(5.8, -3.0)) / vec2(11.8, 5.6);
  float centerBasin = exp(-0.56 * dot(dCenter, dCenter));

  vec2 dWest = (p - vec2(-11.4, -8.8)) / vec2(11.0, 5.8);
  float westBasin = exp(-0.58 * dot(dWest, dWest)) * 0.64;

  vec2 dEast = (p - vec2(18.5, -7.8)) / vec2(10.2, 5.6);
  float eastBasin = exp(-0.56 * dot(dEast, dEast)) * 0.72;

  vec2 dGap = (p - vec2(-12.5, -26.5)) / vec2(19.0, 8.0);
  float farGap = exp(-0.5 * dot(dGap, dGap)) * 0.62;

  float basinEnvelope = clamp(
    centerBasin * 1.08 + westBasin * 0.68 + eastBasin * 0.78 + farGap * 0.68,
    0.0,
    1.18
  );

  float macroBillow = field(p * vec2(0.072, 0.108));
  float tendrils = field(p * vec2(0.19, 0.25) - warp * 1.35);
  float openings = smoothstep(0.24, 0.76, macroBillow * 0.66 + tendrils * 0.34);

  float ceiling =
    1.05 +
    centerBasin * 2.45 +
    eastBasin * 1.75 +
    westBasin * 1.30 +
    farGap * 2.15 +
    (macroBillow - 0.45) * 2.05 +
    (tendrils - 0.5) * 0.75;

  float belowTop = 1.0 - smoothstep(ceiling - 1.95, ceiling + 0.85, q.y);
  float aboveFloor = smoothstep(-0.8, 0.60, q.y);
  float nearClear = smoothstep(0.08, 0.25, tNorm);

  density = basinEnvelope * (0.16 + 0.84 * openings) * belowTop * aboveFloor * nearClear;
  topExposure = smoothstep(ceiling - 2.25, ceiling + 0.40, q.y);
}

void main() {
  vec3 geomNormal = normalize(surfaceNormal);
  float rockRibs = 0.0;
  float fineFlute = 0.0;
  float strataBands = 0.0;
  vec3 normal = perturbRockNormal(geomNormal, worldPos, rockRibs, fineFlute, strataBands);
  vec3 viewDir = normalize(cameraPosition - worldPos);
  float dist = length(cameraPosition - worldPos);

  float heroMask = vLayer.x;
  float fgMask = vLayer.y;

  // Sculpted dark obsidian-slate & weathered cool granite variation: deep tonal
  // contrast and crisp geological chutes without washed-out chalky rock.
  vec2 p = worldPos.xz;
  float macroStrata = fbm3(p * 0.32 + vec2(worldPos.y * 0.24, -6.2));
  float steepness = 1.0 - clamp(geomNormal.y, 0.0, 1.0);

  vec3 obsidianRock = vec3(0.015, 0.020, 0.036);
  vec3 graniteHighlight = vec3(0.086, 0.094, 0.128);
  vec3 warmScree = vec3(0.098, 0.068, 0.056);

  float stoneMix = clamp(
    macroStrata * 0.34 + rockRibs * 0.34 + strataBands * 0.18 + fineFlute * 0.14,
    0.0,
    1.0
  );
  vec3 rock = mix(obsidianRock, graniteHighlight, stoneMix);
  float screeZone = smoothstep(0.30, 0.76, geomNormal.y) * (1.0 - smoothstep(4.2, 9.8, worldPos.y));
  rock = mix(rock, warmScree, screeZone * (0.28 + 0.38 * macroStrata) * (1.0 - fgMask));
  rock *= mix(1.0, 0.74, smoothstep(0.48, 0.88, steepness));

  // Physically grounded alpine frost & snow couloirs: settles inside concave
  // gullies/chutes and gentler high ledges without turning ridges chrome-white.
  float concavity = 1.0 - smoothstep(0.28, 0.74, vCurvature);
  float ledgeSlope = smoothstep(
    snowSlope - 0.18,
    snowSlope + 0.18,
    normal.y + (macroStrata - 0.5) * 0.24 + concavity * 0.18
  );
  float snowAlt = smoothstep(snowline - 1.6, snowline + 4.0, worldPos.y + (strataBands - 0.5) * 1.4);
  float chuteFrost =
    smoothstep(0.38, 0.78, (1.0 - rockRibs) * 0.56 + concavity * 0.52) *
    smoothstep(0.28, 0.74, strataBands * 0.52 + fineFlute * 0.48) *
    smoothstep(snowline - 1.8, snowline + 3.0, worldPos.y);
  float snow = clamp(
    max(snowAlt * ledgeSlope * (0.45 + 0.55 * concavity), chuteFrost * 0.74) *
      (1.0 - fgMask),
    0.0,
    1.0
  );
  // Wind scours convex ribs, leaving continuous snowfields in their lee.
  float lee = smoothstep(0.25, 0.72, concavity * 0.55 + normal.y * 0.45);
  snow = max(snow, snowAlt * lee * (1.0 - fgMask));
  vec3 snowAlbedo = vec3(0.52, 0.61, 0.78);
  vec3 albedo = mix(rock, snowAlbedo, snow * 0.86);

  // Deep matte crevice AO preserves sculptural drama across cliff ribs & gullies.
  float ao = mix(0.32, 1.14, smoothstep(0.06, 0.86, vCurvature));

  // Matte Oren-Nayar direct sunlight: rich golden-orange alpenglow across
  // sun-facing western facets with ZERO shiny metallic rock specular or neon rim.
  float roughness = mix(0.88, 0.70, snow);
  float onDiffuse = orenNayar(normal, viewDir, sun, roughness);
  float vis = mix(1.0, clamp(vSunVis, 0.0, 1.0), shadows);
  float altBand = smoothstep(3.4, 11.4, worldPos.y);
  float directMask = pow(onDiffuse, 1.12) * vis * mix(0.22 + 0.78 * altBand, 1.0, daylight);

  // Subtle natural golden grazing warmth on high sun-lit rock crests.
  float sunCatch = smoothstep(0.05, 0.58, dot(normal, sun)) * vis * altBand;
  float crestGlow =
    smoothstep(0.48, 0.86, vCurvature) *
    sunCatch *
    (1.0 - fgMask) *
    (1.0 - daylight * 0.85) *
    (1.0 - night * 0.92);

  // Last light turns from amber to rose as the sun drops, then fades out.
  float afterglow = smoothstep(0.1, 0.6, night) * (1.0 - daylight);
  vec3 keyColor = mix(vec3(0.96, 0.96, 1.0), vec3(2.12, 0.60, 0.24), warmth);
  keyColor = mix(keyColor, vec3(1.7, 0.72, 0.78), afterglow);
  vec3 crestColor = mix(vec3(2.05, 0.76, 0.28), vec3(1.6, 0.7, 0.8), afterglow);

  // Deep cool zenith + oblique silver-slate twilight fill carves out shadowed
  // basalt facets without lifting shadows into washed-out gray.
  vec3 skyFill = mix(
    vec3(0.058, 0.086, 0.172),
    vec3(0.19, 0.29, 0.45),
    daylight
  );
  skyFill = mix(skyFill, vec3(0.015, 0.026, 0.060), night);

  float facetWrap =
    0.20 +
    0.48 * max(normal.y, 0.0) +
    0.32 * max(dot(normal, normalize(vec3(0.42, 0.68, 0.60))), 0.0);

  vec3 westernDir = normalize(vec3(sun.x, 0.22, sun.z));
  float westernBounce = max(dot(normal, westernDir) * 0.5 + 0.5, 0.0);
  vec3 duskBounce =
    vec3(0.095, 0.056, 0.068) *
    (1.0 - daylight) *
    (1.0 - night * 0.92) *
    (0.32 + 0.68 * westernBounce) *
    (0.35 + 0.65 * (1.0 - smoothstep(2.4, 11.2, worldPos.y)));

  // Cool moonlight from high on the right keeps the ridges legible at night.
  vec3 moonDir = normalize(vec3(0.55, 0.7, 0.45));
  float moonUp = smoothstep(0.3, 0.95, night) * (1.0 - daylight);
  float moonDiffuse = orenNayar(normal, viewDir, moonDir, roughness);
  vec3 moonLight = vec3(0.15, 0.18, 0.26) * moonUp * moonDiffuse * (0.6 + 0.8 * snow);

  vec3 fillLight = (skyFill * ambient * facetWrap + duskBounce) * ao;
  vec3 color = albedo * (fillLight + keyColor * sunlight * directMask * 1.18);
  color += skyFill * snow * (0.20 + 0.28 * ao) * (1.0 - daylight * 0.7);
  color += albedo * moonLight * ao * 1.8;
  color += albedo * crestColor * crestGlow * sunlight * 0.52;

  // Whisper-subtle frost scatter ONLY on actual snow patches (0.0 on bare rock).
  if (snow > 0.06) {
    vec3 halfSun = normalize(viewDir + sun);
    float snowGlint = pow(max(dot(normal, halfSun), 0.0), 12.0) * snow * vis * 0.04;
    color += keyColor * snowGlint * (1.0 - night * 0.85);
  }

  // Subtle organic topographic elevation contours tucked inside shadowed
  // lower-mid slopes, gently revealed near the pointer without wireframe glare.
  if (contours > 0.01 && heroMask > 0.02) {
    float flow1 = fbm3(p * 0.14 + vec2(3.1, -5.4));
    float flow2 = fbm3(p * 0.28 + vec2(-7.2, 4.8) + flow1 * 1.4);
    float topoField =
      worldPos.y * 0.86 +
      (flow1 - 0.5) * 3.8 +
      (flow2 - 0.5) * 1.65;

    float freq = 1.85;
    float elev = topoField * freq;
    float fw = max(fwidth(elev), 0.0006);
    float minorDist = abs(fract(elev - 0.5) - 0.5) / fw;
    float minorLine = 1.0 - smoothstep(0.35, 1.15, minorDist);

    float majorElev = topoField * (freq * 0.2);
    float majorFw = max(fwidth(majorElev), 0.0006);
    float majorDist = abs(fract(majorElev - 0.5) - 0.5) / majorFw;
    float majorLine = 1.0 - smoothstep(0.45, 1.35, majorDist);

    float heightBand =
      smoothstep(1.2, 3.0, worldPos.y) *
      (1.0 - smoothstep(6.2, 10.4, worldPos.y));
    float shadowMask = 1.0 - smoothstep(0.08, 0.42, directMask * 1.4 + crestGlow * 1.5);
    float frontSlope = smoothstep(0.04, 0.48, dot(geomNormal, viewDir));
    float distFade = 1.0 - smoothstep(28.0, 48.0, dist);
    float pocket = smoothstep(0.24, 0.72, field(p * 0.095 + vec2(11.0, -4.0)));

    vec2 pDiff = (vNdc - pointer) * vec2(aspect, 1.0);
    float pointerBoost = exp(-dot(pDiff, pDiff) * 6.4) * pointerActive;

    float baseAlpha =
      (minorLine * 0.012 + majorLine * 0.024) *
      heroMask *
      heightBand *
      (0.24 + 0.76 * shadowMask) *
      frontSlope *
      distFade *
      smoothstep(0.22, 0.82, pocket + pointerBoost * 0.42) *
      contours *
      (1.0 - daylight * 0.6);

    vec3 contourColor = mix(
      vec3(0.50, 0.62, 0.84),
      vec3(0.84, 0.89, 1.0),
      clamp(majorLine * 0.55 + pointerBoost * 0.80, 0.0, 1.0)
    );
    color += contourColor * baseAlpha * (0.48 + pointerBoost * 2.4);
  }

  // Keep foreground left/right slopes deep matte obsidian-slate so white hero
  // typography maintains high contrast without flattening foreground texture.
  color *= mix(1.0, 0.36 + 0.30 * daylight, fgMask);
  color += fgMask * skyFill * (0.05 + 0.16 * macroStrata) * facetWrap * ao;

  // Disciplined aerial perspective separating distant ranges from crisp hero massif.
  float farWeight = smoothstep(32.0, 64.0, dist);
  float sunAlign = max(dot(-viewDir, sun), 0.0);
  float duskStrength = (1.0 - daylight) * (1.0 - night * 0.92);
  vec3 coolAir = mix(vec3(0.056, 0.068, 0.132), vec3(0.22, 0.34, 0.52), daylight);
  coolAir = mix(coolAir, vec3(0.008, 0.014, 0.034), night);
  vec3 warmAir = vec3(0.30, 0.135, 0.095) * duskStrength;
  vec3 airColor = coolAir + warmAir * (0.20 + 0.80 * pow(sunAlign, 2.5)) * (0.28 + 0.72 * farWeight);

  float summitClarity = smoothstep(5.8, 12.8, worldPos.y) * (1.0 - farWeight);
  float distHaze = (1.0 - exp(-fog * max(dist - 16.0, 0.0))) * (0.54 - 0.28 * summitClarity);
  color = mix(color, airColor, clamp(distHaze, 0.0, 0.68) * (1.0 - fgMask * 0.75));

  // =========================================================================
  // Distant saddles catch the last light above a cooler, shaded valley.
  float pass = farWeight * (1.0 - smoothstep(4.0, 10.0, worldPos.y));
  color = mix(color, coolAir + warmAir * 0.72, pass * 0.44);

  // Terrain-Interacting Volumetric Valley Mist (7 IGN-jittered steps inside
  // y <= 6.4, skipped cleanly on foreground slope & upper massif pixels).
  // =========================================================================
  float slabTop = 6.4;
  vec3 rayDir = (worldPos - cameraPosition) / max(dist, 0.001);
  float tStart = 0.0;
  float tEnd = dist;
  bool entersSlab = fgMask < 0.90;
  if (cameraPosition.y > slabTop && worldPos.y > slabTop) {
    entersSlab = false;
  } else if (entersSlab && abs(rayDir.y) > 0.0005) {
    float tHit = (slabTop - cameraPosition.y) / rayDir.y;
    if (cameraPosition.y > slabTop) tStart = max(0.0, tHit);
    else if (worldPos.y > slabTop) tEnd = min(dist, tHit);
  }

  float mistScale = clamp(mist / 0.36, 0.0, 1.5);
  if (entersSlab && mistScale > 0.01 && tEnd > tStart + 0.25) {
    const int STEPS = 7;
    float segLen = tEnd - tStart;
    float stepLen = segLen / float(STEPS);
    float jitter = interleavedGradientNoise(gl_FragCoord.xy) - 0.5;
    // Keep the cached volume stationary so a camera update never skips ahead.

    float transmittance = 1.0;
    vec3 mistAccum = vec3(0.0);
    float contactMod = mix(0.64, 1.22, concavity);
    float forwardGlow = 0.42 + 0.58 * pow(sunAlign, 1.8);
    vec3 mistCool = vec3(0.092, 0.100, 0.180);
    vec3 mistWarm = vec3(0.60, 0.265, 0.185);
    vec3 mistDay = vec3(0.42, 0.53, 0.65);
    vec3 mistNight = vec3(0.022, 0.034, 0.072);

    for (int i = 0; i < STEPS; i++) {
      float t = tStart + (float(i) + 0.5 + jitter * 0.38) * stepLen;
      float tNorm = t / max(dist, 0.001);
      vec3 q = cameraPosition + rayDir * t;

      float dSample = 0.0;
      float topExp = 0.0;
      sampleValleyMist(q, tNorm, dSample, topExp);

      float nearSurface = smoothstep(0.74, 1.0, tNorm);
      dSample *= mix(1.0, contactMod, nearSurface) * (1.0 - fgMask * nearSurface * 0.88);

      if (dSample > 0.002) {
        float westLight = exp(-max(q.x + 5.0, 0.0) * 0.045) * smoothstep(-32.0, -2.0, q.z);
        float warmFactor = clamp(topExp * (0.28 + 0.72 * westLight) * forwardGlow, 0.0, 1.0);

        vec3 sampleColor = mix(mistCool, mistWarm, warmFactor * duskStrength);
        sampleColor = mix(sampleColor, mistDay, daylight);
        sampleColor = mix(sampleColor, mistNight, night);

        float sigma = dSample * stepLen * 0.225 * mistScale;
        float stepTrans = exp(-sigma);
        mistAccum += transmittance * (1.0 - stepTrans) * sampleColor;
        transmittance *= stepTrans;
        if (transmittance < 0.08) break;
      }
    }

    color = color * transmittance + mistAccum;
  }

  // Clear pixels have zero alpha. Reserve the upper half for terrain height.
  gl_FragColor = vec4(encodeBuffer(color), 0.5 + 0.5 * clamp(worldPos.y / 16.0, 0.0, 1.0));
}
`;

export const compositeFragment = /* glsl */ `
${noise}
${uniforms}
uniform sampler2D terrainLayer;
uniform sampler2D skyLayer;
varying vec2 screen;

vec3 acesFilm(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  vec2 uv = screen * 0.5 + 0.5;
  vec4 landSample = texture2D(terrainLayer, uv);
  vec3 skyLinear = decodeBuffer(texture2D(skyLayer, uv).rgb);
  vec3 landLinear = decodeBuffer(landSample.rgb);

  float coverage = min(1.0, landSample.a * 2.0);
  float altitude = max(0.0, (landSample.a - 0.5) * 32.0);
  vec2 slope = (screen - skyShift) * vec2(aspect, 1.0);

  // Passing cloud shadows break up the light on exposed faces.
  if (coverage > 0.0 && night < 1.0) {
    float bank = field(slope * vec2(2.1, 1.3) + vec2(clock * 1.65, altitude * 0.045));
    float light = smoothstep(0.24, 0.76, bank) - 0.5;
    float exposed = smoothstep(3.0, 8.0, altitude) * clamp(cloudDensity / 0.18, 0.0, 1.0);
    landLinear *= 1.0 + light * exposed * (1.0 - night) * 0.32;
  }

  // A low current carries narrow ribbons past slower billows. Height cuts
  // them off at the ridges, even as the camera changes elevation.
  float basin = (1.0 - smoothstep(2.4, 6.4, altitude)) * smoothstep(0.02, 0.30, uv.y);
  if (coverage > 0.0 && basin > 0.0 && mist > 0.01) {
    vec2 mp = slope * vec2(1.2, 8.5);
    float billows = fbm3(mp + vec2(clock * 1.35, 3.1));
    float wisps = fbm3(mp * vec2(1.85, 2.5) + vec2(clock * 3.8, billows * 1.6));
    float body = smoothstep(0.36, 0.74, mix(billows, wisps, 0.32)) * basin;
    float duskStrength = (1.0 - daylight) * (1.0 - night * 0.92);
    vec3 mistTone = mix(vec3(0.075, 0.072, 0.13), vec3(0.15, 0.085, 0.08), duskStrength * 0.6);
    mistTone = mix(mistTone, vec3(0.045, 0.06, 0.11), night);
    mistTone = mix(mistTone, vec3(0.36, 0.44, 0.54), daylight);
    // Lighter under the summit, softer under the hero copy on the left.
    float side = 0.45 + 0.55 * smoothstep(-0.7, 0.3, screen.x);
    float amount = body * side * clamp(mist / 0.36, 0.0, 1.5) * 0.46;
    landLinear = mix(landLinear, mistTone, amount);
  }

  vec3 linearColor = mix(skyLinear, landLinear, coverage);

  float vig = 1.0 - dot(screen * vec2(0.40, 0.46), screen * vec2(0.40, 0.46)) * 0.28;
  linearColor *= clamp(vig, 0.76, 1.0);

  vec3 mapped = acesFilm(linearColor * exposure);

  // Subtle film-grain dither removes 8-bit sky gradient banding.
  float dither = (hash21(gl_FragCoord.xy) - 0.5) / 255.0;
  mapped = clamp(mapped + dither, 0.0, 1.0);

  gl_FragColor = vec4(mapped, 1.0);
  #include <colorspace_fragment>
}
`;
