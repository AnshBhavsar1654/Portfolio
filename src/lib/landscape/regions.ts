import type { Texture } from "three";
import { type Peak, terrainPath } from "./config";
import { loadTerrain, type Terrain, texture } from "./terrain";

type Survey = {
  request: AbortController;
  terrain?: Terrain;
  mapping?: Texture;
  failed?: boolean;
};

// Keep the displayed region alive until its successor is usable. A fast
// reversal or atlas selection can cancel both fetches and the CPU grid build.
export function surveys(
  initial: Terrain,
  limit: number,
  upload: (map: Texture) => void
) {
  const cache = new Map<Peak, Survey>();
  let active = initial.peak;
  function release(peak: Peak, entry: Survey) {
    entry.request.abort();
    entry.mapping?.dispose();
    entry.terrain?.dispose();
    cache.delete(peak);
  }

  function prepare(peak: Peak, existing?: Terrain) {
    const cached = cache.get(peak);
    if (cached) return cached;
    if (cache.size >= limit) {
      for (const [key, entry] of cache) {
        if (key !== active) {
          release(key, entry);
          break;
        }
      }
    }
    const request = new AbortController();
    const entry: Survey = { request, terrain: existing };
    cache.set(peak, entry);
    if (!existing) {
      loadTerrain(peak, request.signal)
        .then((terrain) => {
          if (request.signal.aborted) return terrain.dispose();
          entry.terrain = terrain;
        })
        .catch((error: unknown) => {
          if (request.signal.aborted) return;
          entry.failed = true;
          console.warn("Elevation data unavailable", peak.name, error);
        });
    }
    texture(terrainPath(peak, "webp"), request.signal)
      .then((map) => {
        if (request.signal.aborted) return map.dispose();
        entry.mapping = map;
        upload(map);
      })
      .catch((error: unknown) => {
        // Slope, curvature, illumination and material scans still work without
        // the satellite mask, even when the connection drops mid-load.
        if (!request.signal.aborted)
          console.warn("Snow data unavailable", peak.name, error);
      });
    return entry;
  }
  prepare(active, initial);
  return {
    prepare,
    activate(peak: Peak) {
      active = peak;
      const entry = cache.get(peak)!;
      cache.delete(peak);
      cache.set(peak, entry);
    },
    retry(peak: Peak) {
      const entry = cache.get(peak);
      if (entry?.failed) release(peak, entry);
    },
    dispose() {
      cache.forEach((entry, peak) => release(peak, entry));
    },
  };
}
