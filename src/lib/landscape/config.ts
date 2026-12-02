export const dusk = {
  seed: 43,
  height: 14.0,
  summit: 6.0,
  width: 1.0,
  valley: 1.35,
  erosion: 0.9,
  warp: 0.85,
  detail: 0.96,
  snowline: 5.8,
  snowSlope: 0.5,
  // Low grazing last-light sitting left-rear of the hero massif: illuminates
  // razor-thin left-facing knife edges in molten coral-amber while broad front
  // rock faces stay sculpted obsidian-slate.
  elevation: 3.8,
  azimuth: -108,
  sunlight: 2.85,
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

// Preserved export for compatibility; Concept 3 replaces the lake with misty valleys.
export const lakeLevel = -2.0;

// Minutes after noon. Scrolling carries the evening from last-light rim alpenglow
// into deep starlit twilight.
export const eveningStops = [
  { section: "about", time: 420 },
  { section: "journey", time: 435 },
  { section: "work", time: 450 },
  { section: "skills", time: 465 },
  { section: "quote", time: 475 },
  { section: "contact", time: 495 },
] as const;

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
