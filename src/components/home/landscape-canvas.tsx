"use client";

import { useEffect, useRef } from "react";
import { dusk, duskTime } from "@/lib/landscape/config";
import { silhouette } from "@/lib/landscape/silhouette";
import styles from "./mountain-scenery.module.css";

export function LandscapeCanvas({
  trail,
  time = duskTime,
  distance = dusk.distance,
  view = 0,
  holdView = false,
  paused = false,
  contours = true,
}: {
  trail: React.RefObject<HTMLElement | null>;
  time?: number;
  distance?: number;
  view?: number;
  holdView?: boolean;
  paused?: boolean;
  contours?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const settings = useRef({
    time,
    distance,
    view,
    holdView,
    paused,
    contours,
  });

  useEffect(() => {
    settings.current = { time, distance, view, holdView, paused, contours };
  }, [time, distance, view, holdView, paused, contours]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;
    delete element.dataset.ready;
    delete element.dataset.fallback;
    const showFallback = () => {
      if (disposed) return;
      delete element.dataset.ready;
      element.dataset.fallback = "";
    };

    import("@/lib/landscape/render")
      .then(({ mountLandscape }) => {
        if (disposed) return;
        try {
          cleanup = mountLandscape(
            element,
            () => settings.current,
            () => Boolean(element.closest("[data-reading]")),
            showFallback,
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
          element.dataset.ready = "";
        } catch (error) {
          showFallback();
          if (process.env.NODE_ENV === "development")
            console.warn("Landscape fallback", error);
        }
      })
      .catch(showFallback);

    const restore = () => {
      delete element.dataset.fallback;
      element.dataset.ready = "";
    };
    element.addEventListener("webglcontextrestored", restore);
    return () => {
      disposed = true;
      cleanup?.();
      element.removeEventListener("webglcontextrestored", restore);
    };
  }, [trail]);

  return (
    <div className={styles.sceneCanvas} aria-hidden="true">
      <canvas ref={canvas} />
      <svg
        viewBox={silhouette.viewBox}
        preserveAspectRatio="xMidYMid slice"
        className={styles.fallback}
      >
        <path className={styles.farRidge} d={silhouette.farRidge} />
        <path
          className={styles.rimEdge}
          d={silhouette.rimEdge}
          fill="none"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          className={styles.contourLine}
          d={silhouette.contour}
          fill="none"
          strokeWidth="1"
        />
        <path className={styles.nearRidge} d={silhouette.nearRidge} />
        <path className={styles.frontRidge} d={silhouette.frontRidge} />
      </svg>
    </div>
  );
}
