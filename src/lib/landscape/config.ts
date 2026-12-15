export const dusk = {
  seed: 43,
  height: 14.0,
  summit: 6.0,
  width: 1.0,
  valley: 1.35,
  erosion: 1.09,
  warp: 0.74,
  detail: 0.96,
  snowline: 5.2,
  snowSlope: 0.5,
  // Low grazing last-light sitting left-rear of the hero massif: illuminates
  // razor-thin left-facing knife edges in molten coral-amber while broad front
  // rock faces stay sculpted obsidian-slate.
  elevation: 3.8,
  azimuth: -101,
  sunlight: 2.38,
  warmth: 0.96,
  ambient: 0.62,
  shadows: 0.96,
  exposure: 1.12,
  fog: 0.02,
  mist: 0.36,
  cloudDensity: 0.18,
  cloudSpeed: 0.08,
  contours: 0.92,
  fov: 36,
  cameraHeight: 5.3,
  distance: 24.5,
  resolution: 1.0,
  quality: 1,
};

export type LandscapeConfig = typeof dusk;
// The slider runs from noon (0) to the following noon (1440), with midnight at 720.
// 405 minutes after noon = 18:45 (last-light nocturnal alpenglow).
export const duskTime = 405;
export const cycleMinutes = 1440;
export const cameraRange = { wide: 29, close: 15 };

// Minutes after noon. Scrolling carries the evening from last-light rim alpenglow
// into deep starlit twilight.
// Each stop also names a camera pose, so scrolling moves through the range as
// well as through the evening.
export const eveningStops = [
  { section: "about", time: 420, view: 1 },
  { section: "journey", time: 435, view: 2 },
  { section: "work", time: 450, view: 3 },
  { section: "skills", time: 465, view: 4 },
  { section: "quote", time: 475, view: 4 },
  { section: "contact", time: 495, view: 5 },
] as const;

// Offsets from the hero camera, in world units. Index 0 is the hero framing.
// x/y/z move the camera; lookX/lookY move the point it aims at.
export type CameraPose = {
  x: number;
  y: number;
  z: number;
  lookX: number;
  lookY: number;
};

export const cameraPoses: readonly CameraPose[] = [
  // Hero: the wide last-light view.
  { x: 0, y: 0, z: 0, lookX: 0, lookY: 0 },
  // About: a first step up; the summit eases right of the copy.
  { x: 0, y: 0.7, z: -0.8, lookX: -0.7, lookY: 0.35 },
  // Journey starts high at the current role and pulls back toward school.
  { x: -1.5, y: 3.6, z: -4.2, lookX: -1.9, lookY: 2.3 },
  // Projects: step back to take in the whole range.
  { x: 0, y: 1.3, z: 4.0, lookX: -0.5, lookY: 0.55 },
  // Skills and the quote: drift along the range.
  { x: 1.1, y: 1.2, z: 4.4, lookX: 0.5, lookY: 0.5 },
  // Contact: high and sky-heavy for nightfall.
  { x: 0, y: 2.3, z: 2.2, lookX: -0.2, lookY: 2.2 },
];

// Portrait frames are tight on the summit, so poses move it less.
export const portraitPoseScale = {
  x: 0,
  y: 0.55,
  z: 0.45,
  lookX: 0,
  lookY: 0.55,
};

export const eveningTransition = { steps: 8, durationMs: 920 };

export function formatLandscapeTime(time: number) {
  const minutes = Math.round(
    (((time + cycleMinutes / 2) % cycleMinutes) + cycleMinutes) % cycleMinutes
  );
  return [Math.floor(minutes / 60) % 24, minutes % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}

export function landscapePhaseLabel(time: number) {
  const normalized = ((time % cycleMinutes) + cycleMinutes) % cycleMinutes;
  const fromNoon = Math.min(normalized, cycleMinutes - normalized);
  if (fromNoon < 240) return "Daylight";
  if (fromNoon < 370) return normalized < 720 ? "Golden hour" : "Dawn";
  if (fromNoon < 445) return normalized < 720 ? "Dusk" : "First light";
  if (fromNoon < 520) return "Blue hour";
  return "Night";
}
