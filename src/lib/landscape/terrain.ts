import { BufferAttribute, PlaneGeometry, Vector3 } from "three";
import type { LandscapeConfig } from "./config";

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const saturate = (n: number) => Math.max(0, Math.min(1, n));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = saturate((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

function valueNoise(x: number, z: number, seed: number) {
  const i = Math.floor(x);
  const j = Math.floor(z);
  const hash = (a: number, b: number) => {
    let h =
      Math.imul(a, 374761393) ^
      Math.imul(b, 668265263) ^
      Math.imul(seed, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const fx = x - i;
  const fz = z - j;
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const uz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  return mix(
    mix(hash(i, j), hash(i + 1, j), ux),
    mix(hash(i, j + 1), hash(i + 1, j + 1), ux),
    uz
  );
}

// Sharp ridged multifractal: builds knife-edge alpine arêtes, concave couloirs,
// and rugged Dolomite-like granite crags.
function ridgedFbm(
  x: number,
  z: number,
  seed: number,
  octaves: number
): number {
  let sum = 0;
  let amp = 0.54;
  let weight = 1;
  let px = x;
  let pz = z;
  for (let o = 0; o < octaves; o++) {
    const n = valueNoise(px, pz, seed + o * 19);
    let r = 1 - Math.abs(n * 2 - 1);
    r = r * r * weight;
    weight = saturate(r * 1.9);
    sum += r * amp;
    const nx = px * 1.66 - pz * 1.24 + 13.7;
    const nz = px * 1.24 + pz * 1.66 - 9.3;
    px = nx;
    pz = nz;
    amp *= 0.49;
  }
  return sum;
}

function fbm(x: number, z: number, seed: number, octaves: number): number {
  let sum = 0;
  let amp = 0.5;
  let px = x;
  let pz = z;
  for (let o = 0; o < octaves; o++) {
    sum += valueNoise(px, pz, seed + o * 31) * amp;
    const nx = px * 1.62 + pz * 1.18 + 7.1;
    const nz = -px * 1.18 + pz * 1.62 + 11.4;
    px = nx;
    pz = nz;
    amp *= 0.5;
  }
  return sum;
}

export function sunDirection(config: LandscapeConfig) {
  const elevation = (config.elevation * Math.PI) / 180;
  const azimuth = (config.azimuth * Math.PI) / 180;
  return new Vector3(
    Math.sin(azimuth) * Math.cos(elevation),
    Math.sin(elevation),
    Math.cos(azimuth) * Math.cos(elevation)
  ).normalize();
}

type Crest = readonly [number, number, number];

// A broken crest with a western shoulder and a recessed eastern summit.
const mainSpine: Crest[] = [
  [-24, -25.0, 0.18],
  [-16.5, -22.5, 0.25],
  [-10.0, -20.0, 0.34],
  [-5.2, -18.2, 0.39],
  [-1.2, -20.4, 0.52],
  [1.0, -19.8, 0.68],
  [3.2, -16.2, 0.65],
  [6.0, -15.8, 0.89],
  [8.6, -17.4, 0.86],
  [11.4, -20.8, 0.59],
  [14.5, -23.8, 0.79],
  [17.8, -22.2, 0.57],
  [23.0, -22.5, 0.33],
  [33.0, -26.0, 0.19],
];

// Sweeping curved glacial spurs radiating from the summit horn—carving deep
// concave bowls between them so topographic contour lines bend organically.
const spurs: Crest[][] = [
  // Dominant front-left knife arête (catches razor-thin molten rim alpenglow)
  [
    mainSpine[7],
    [3.7, -11.6, 0.66],
    [2.0, -8.8, 0.54],
    [-1.4, -4.8, 0.26],
    [-5.0, 1.2, 0.08],
  ],
  // Sweeping front-right glacial ridge dropping into the right basin
  [
    mainSpine[8],
    [9.6, -11.2, 0.57],
    [12.4, -6.0, 0.39],
    [15.2, -1.8, 0.22],
    [19.5, 2.0, 0.11],
  ],
  // Central-right curved spur forming a nested amphitheater bowl for contours
  [mainSpine[7], [7.4, -12.4, 0.61], [5.6, -7.8, 0.4], [3.8, -4.0, 0.17]],
  // Western shoulder buttress
  [mainSpine[4], [-2.6, -12.4, 0.42], [-5.4, -8.4, 0.26], [-9.2, -4.2, 0.12]],
  // Eastern secondary peak spur
  [mainSpine[10], [14.8, -13.4, 0.49], [17.6, -8.6, 0.3], [21.2, -4.2, 0.15]],
];

const ridgeSegments = [mainSpine, ...spurs].flatMap((crest, idx) =>
  crest.slice(1).map((end, i) => ({
    start: crest[i],
    end,
    isSpine: idx === 0,
  }))
);

// Low distant mountain range silhouetted cleanly against the tight ember horizon.
const farSpine: Crest[] = [
  [-52, -46, 0.28],
  [-40, -43, 0.4],
  [-30, -41, 0.34],
  [-21, -38, 0.56],
  [-14, -41, 0.48],
  [-9.5, -38, 0.55],
  [-6.5, -39, 0.41],
  [0.5, -41, 0.38],
  [9.5, -42, 0.42],
  [22.0, -44, 0.39],
  [36.0, -45, 0.35],
  [52.0, -48, 0.26],
];

const farSegments = farSpine
  .slice(1)
  .map((end, i) => ({ start: farSpine[i], end }));

type TerrainSample = {
  height: number;
  heroMask: number;
  foregroundMask: number;
};

function sampleTerrain(
  x: number,
  z: number,
  c: LandscapeConfig
): TerrainSample {
  const s = c.seed;
  // Multi-scale domain warping gives every ridge organic geological fracture.
  const warpX =
    (fbm(x * 0.08, z * 0.08, s + 3, 3) - 0.5) * 4.6 * c.warp +
    (fbm(x * 0.24, z * 0.24, s + 17, 2) - 0.5) * 1.2 * c.warp;
  const warpZ =
    (fbm(x * 0.08 + 21, z * 0.08 - 14, s + 7, 3) - 0.5) * 4.0 * c.warp +
    (fbm(x * 0.24 - 9, z * 0.24 + 13, s + 29, 2) - 0.5) * 1.1 * c.warp;
  const wx = x + warpX;
  const wz = z + warpZ;

  // 1. Hero Massif with sharp concave glacial faces.
  let hero = 0;
  const rx = (wx - (c.summit - 6.0)) / c.width;
  for (const {
    start: [ax, az, ah],
    end: [bx, bz, bh],
    isSpine,
  } of ridgeSegments) {
    const dx = bx - ax;
    const dz = bz - az;
    const lenSq = dx * dx + dz * dz;
    const t = saturate(((rx - ax) * dx + (wz - az) * dz) / lenSq);
    const vx = rx - mix(ax, bx, t);
    const vz = wz - mix(az, bz, t);
    const side = vx * dz - vz * dx;
    const spread = side < 0 ? (isSpine ? 0.165 : 0.21) : isSpine ? 0.19 : 0.24;
    const dist = Math.hypot(vx, vz);
    const peak = c.height * mix(ah, bh, t);
    const profile =
      peak *
      (0.76 * Math.exp(-dist * spread) + 0.24 / (1 + dist * spread * 1.55));
    if (profile > hero) hero = profile;
  }

  // Sculpted glacial amphitheater hollows & diagonal rock flutes.
  const crags = ridgedFbm(wx * 0.19, wz * 0.19, s + 41, 4);
  const flutes = ridgedFbm(
    wx * 0.46 + wz * 0.22,
    wz * 0.38 - wx * 0.18,
    s + 83,
    4
  );
  const fineRock = (ridgedFbm(wx * 1.05, wz * 1.05, s + 113, 3) - 0.45) * 0.55;
  const heroRelief =
    hero +
    (crags - 0.44) * 1.85 * c.erosion * smoothstep(1.2, 8.2, hero) +
    (flutes - 0.5) * 0.88 * c.detail * smoothstep(2.0, 9.5, hero) +
    fineRock * c.detail * smoothstep(1.0, 6.0, hero);

  // 2. Distant receding silhouettes across the smoldering left-center horizon.
  let distant = 0;
  for (const {
    start: [ax, az, ah],
    end: [bx, bz, bh],
  } of farSegments) {
    const dx = bx - ax;
    const dz = bz - az;
    const t = saturate(((wx - ax) * dx + (wz - az) * dz) / (dx * dx + dz * dz));
    const dist = Math.hypot(wx - mix(ax, bx, t), wz - mix(az, bz, t));
    const h = c.height * 0.88 * mix(ah, bh, t) * Math.exp(-dist * 0.13);
    if (h > distant) distant = h;
  }
  const distantDetail =
    (ridgedFbm(wx * 0.14, wz * 0.14, s + 151, 3) - 0.38) *
    1.25 *
    smoothstep(1.0, 4.8, distant);
  const farHeight = distant + distantDetail;

  // 3. Smooth velvety obsidian foreground ridges framing lower-left & lower-right.
  const fgNoise = (ridgedFbm(x * 0.095, z * 0.095, s + 211, 3) - 0.45) * 1.18;
  const leftSlope =
    4.25 *
    Math.exp(-((wx + 17.5 - 0.68 * (z - 5)) ** 2) / 170) *
    Math.exp(-((wz - 5.4) ** 2) / 48);
  const leftShoulder =
    2.8 *
    Math.exp(-((x + 7.2 + 0.32 * (z - 9.5)) ** 2) / 115) *
    Math.exp(-((z - 10.2) ** 2) / 48);
  const rightSlope =
    5.35 *
    Math.exp(-((wx - 15.2 + 0.4 * (z - 4)) ** 2) / 105) *
    Math.exp(-((z - 6.2) ** 2) / 52);
  const frontSill =
    1.65 *
    smoothstep(3.8, 13.8, z) *
    (0.72 + 0.28 * Math.cos((x - 5.2) * 0.14));
  const foreground =
    Math.max(leftSlope, leftShoulder, rightSlope, frontSill) +
    fgNoise *
      smoothstep(0.6, 4.2, Math.max(leftSlope, leftShoulder, rightSlope));

  const baseFloor = 0.2 + fbm(wx * 0.075, wz * 0.075, s + 5, 2) * 0.55;
  // A lower spur crosses the gap between the distant pass and the foreground.
  // Keep the valley floor open in front of the main ridge.
  const westSpur =
    (4.85 + fgNoise * 0.65) *
    Math.exp(-(((wx + 15) / 10.5) ** 2 + ((wz + 6 + wx * 0.36) / 3.6) ** 2));
  const backAndHero = Math.max(heroRelief, farHeight, westSpur, baseFloor);
  const height = Math.max(backAndHero, foreground);

  const heroMask =
    smoothstep(1.6, 4.4, hero) *
    (1 - smoothstep(0.0, 2.0, foreground - heroRelief + 0.7)) *
    (1 - smoothstep(-24, -34, z));
  const foregroundMask =
    smoothstep(0.15, 2.4, foreground - backAndHero + 1.0) *
    smoothstep(-2.5, 5.2, z);

  return { height, heroMask, foregroundMask };
}

export function makeTerrain(config: LandscapeConfig, compact: boolean) {
  const width = 112;
  const depth = 94;
  const centerZ = -19;
  const columns = Math.round((compact ? 300 : 460) * config.quality);
  const rows = Math.round((compact ? 240 : 360) * config.quality);

  const mesh = new PlaneGeometry(width, depth, columns, rows);
  mesh.rotateX(-Math.PI / 2);
  mesh.translate(0, 0, centerZ);

  const positions = mesh.attributes.position;
  const count = positions.count;
  const heights = new Float32Array(count);
  const summit = new Vector3();
  const layerMasks = new Float32Array(count * 2);

  for (let i = 0; i < count; i++) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    const sample = sampleTerrain(x, z, config);
    positions.setY(i, sample.height);
    heights[i] = sample.height;
    if (sample.height > summit.y) summit.set(x, sample.height, z);
    layerMasks[i * 2] = sample.heroMask;
    layerMasks[i * 2 + 1] = sample.foregroundMask;
  }

  mesh.computeVertexNormals();

  // Compute local ridge curvature (convex knife-edges vs concave valleys/crevices).
  const stride = columns + 1;
  const curvature = new Float32Array(count);
  for (let r = 0; r <= rows; r++) {
    for (let col = 0; col <= columns; col++) {
      const i = r * stride + col;
      const h = heights[i];
      const hL = heights[r * stride + Math.max(0, col - 1)];
      const hR = heights[r * stride + Math.min(columns, col + 1)];
      const hU = heights[Math.max(0, r - 1) * stride + col];
      const hD = heights[Math.min(rows, r + 1) * stride + col];
      const laplacian = h - 0.25 * (hL + hR + hU + hD);
      curvature[i] = saturate(0.5 + laplacian * 3.4);
    }
  }

  // Raymarched horizon occlusion along the hero last-light sunset direction.
  const sunlight = sunDirection(config);
  const shadows = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    const height = heights[i];
    let occlusion = 0;
    for (let step = 0.42; step < 40; step *= 1.26) {
      const col = ((x + step * sunlight.x + width / 2) / width) * columns;
      const row =
        ((z + step * sunlight.z - centerZ + depth / 2) / depth) * rows;
      if (col < 0 || col >= columns || row < 0 || row >= rows) break;
      const a = Math.floor(col);
      const b = Math.floor(row);
      const at = b * stride + a;
      const sampleH = mix(
        mix(heights[at], heights[at + 1], col - a),
        mix(heights[at + stride], heights[at + stride + 1], col - a),
        row - b
      );
      occlusion = Math.max(
        occlusion,
        saturate(
          (sampleH - height - step * sunlight.y - 0.04) / (0.12 + step * 0.032)
        )
      );
      if (occlusion >= 0.99) break;
    }
    shadows[i] = 1 - occlusion;
  }

  mesh.setAttribute("sunVisibility", new BufferAttribute(shadows, 1));
  mesh.setAttribute("ridgeCurvature", new BufferAttribute(curvature, 1));
  mesh.setAttribute("layerMask", new BufferAttribute(layerMasks, 2));

  return { geometry: mesh, summit };
}
