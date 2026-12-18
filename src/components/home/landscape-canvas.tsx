"use client";

import { useEffect, useRef, type RefObject } from "react";
import {
  firstLight,
  type LandscapeState,
  type Peak,
} from "@/lib/landscape/config";
import { ridgeOf } from "./mountain-profile";
import styles from "./mountain-scenery.module.css";

export function LandscapeCanvas({
  trail,
  settings,
  onTime,
  onRegion,
  skyline,
}: {
  trail: RefObject<HTMLElement | null>;
  settings: RefObject<LandscapeState>;
  onTime: (value: number) => void;
  onRegion: (peak: Peak | null, failed?: Peak) => void;
  skyline: Peak | null;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const request = new AbortController();
    const { signal } = request;
    let cleanup: (() => void) | undefined;
    async function start(target: HTMLCanvasElement) {
      try {
        const [{ mountLandscape }, { loadTerrain }] = await Promise.all([
          import("@/lib/landscape/render"),
          import("@/lib/landscape/terrain"),
        ]);
        const terrain = await loadTerrain(firstLight, signal);
        if (signal.aborted) return terrain.dispose();
        cleanup = mountLandscape(
          target,
          terrain,
          settings.current,
          onTime,
          onRegion,
          (x, y) => {
            trail.current?.style.setProperty(
              "--summit-x",
              String(x * 100) + "%"
            );
            trail.current?.style.setProperty(
              "--summit-y",
              String(y * 100) + "%"
            );
          }
        );
      } catch (error) {
        if (signal.aborted) return;
        delete target.dataset.ready;
        target.dataset.fallback = "";
        onRegion(null);
        if (process.env.NODE_ENV === "development")
          console.warn("Landscape fallback", error);
      }
    }
    void start(element);
    return () => {
      request.abort();
      cleanup?.();
    };
  }, [trail, settings, onTime, onRegion]);
  const ridge = ridgeOf(skyline ?? firstLight);

  return (
    <div
      className={styles.sceneCanvas}
      data-skyline={skyline ? "" : undefined}
      aria-hidden="true"
    >
      <canvas ref={canvas} />
      <svg
        viewBox="0 0 64 43"
        preserveAspectRatio="none"
        className={styles.fallback}
      >
        <g transform="translate(0 5) scale(1 .65)">
          <path className={styles.farRidge} d={`${ridge}V30H0Z`} />
          <path
            className={styles.rimEdge}
            d={ridge}
            fill="none"
            strokeWidth=".15"
          />
        </g>
        <g transform="translate(0 44) scale(1 -.65)" opacity=".55">
          <path className={styles.farRidge} d={`${ridge}V30H0Z`} />
          <path
            className={styles.rimEdge}
            d={ridge}
            fill="none"
            strokeWidth=".08"
          />
        </g>
        <path
          className={styles.nearRidge}
          d="M0 17L4 18.8 8 19 10 19.7 13 19.5 21 22 29 22.6 39 23 44 22.7 57 21.6 64 18V24.5H0Z"
        />
        <path
          className={styles.nearRidge}
          opacity=".62"
          d="M0 32L4 30.2 8 30 10 29.3 13 29.5 21 27 29 26.4 39 26 44 26.3 57 27.4 64 31V24.5H0Z"
        />
      </svg>
    </div>
  );
}
