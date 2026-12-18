import peaks from "@/content/mountains.json";

export { peaks };
export type Peak = (typeof peaks)[number];
function byId(id: string) {
  const peak = peaks.find((p) => p.id === id);
  if (!peak) throw new Error(`Unregistered summit: ${id}`);
  return peak;
}
export const firstLight = byId("cho-oyu");
export const dawnTime = 397;
export const cycleMinutes = 1440;
export const cameraRange = { wide: 1.18, close: 0.72, normal: 1 };

// Solar minutes since midnight, keyed to the page's reading order.
export const chapters = [
  { section: "top", time: dawnTime },
  { section: "about", time: 450 },
  { section: "journey", time: 552 },
  { section: "work", time: 813 },
  { section: "skills", time: 1034 },
  { section: "quote", time: 1094 },
  { section: "contact", time: 1428 },
] as const;

// Each cut is a change of location. Only the camera within a single survey
// moves in world space. The last leg returns to the original lake at night.
export const route = [
  { start: 0, peak: firstLight },
  { start: 1.73, peak: byId("everest") },
  { start: 2.86, peak: byId("annapurna") },
  { start: 3.78, peak: byId("k2") },
  { start: 5.36, peak: firstLight },
];

export function legIndex(progress: number) {
  return Math.max(
    0,
    route.findLastIndex((leg) => leg.start <= progress)
  );
}

export type AtlasView = { peak: Peak; time: number };
export type LandscapeState = {
  atlas: AtlasView | null;
  progress: number;
  manualTime: number | null;
  distance: number;
  paused: boolean;
  contours: boolean;
  reading: boolean;
  displayedTime: number;
};

export function formatLandscapeTime(time: number) {
  const minutes = (Math.round(time) + cycleMinutes) % cycleMinutes;
  return [Math.floor(minutes / 60), minutes % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}

export function landscapePhaseLabel(time: number) {
  if (time < 318 || time >= 1120) return "Night";
  if (time < 360 || time >= 1072) return "Blue hour";
  if (time < 408) return "First light";
  if (time < 470) return "Morning";
  if (time < 985) return "Daylight";
  if (time < 1055) return "Golden hour";
  return "Dusk";
}

export function terrainPath(peak: Peak, extension: "dem" | "webp") {
  return `/landscape/${peak.terrain}.${extension}`;
}

// Map physical scroll distances to the flight with continuous velocity across
// chapter boundaries, including transitions from a tall timeline to short text.
export function scrollProgress(y: number, anchors: number[]) {
  if (y <= 0) return 0;
  const i = anchors.findLastIndex((start) => start <= y);
  if (i < 0) return 0;
  if (i === anchors.length - 1) return i;
  const span = Math.max(1, anchors[i + 1] - anchors[i]);
  const previous = i ? anchors[i] - anchors[i - 1] : span;
  const next = i + 2 < anchors.length ? anchors[i + 2] - anchors[i + 1] : span;
  const t = (y - anchors[i]) / span;
  const left = i ? (2 * span) / (previous + span) : 0;
  const right = i + 2 < anchors.length ? (2 * span) / (span + next) : 0;
  return i + t * (left + t * (3 - 2 * left - right + t * (left + right - 2)));
}
