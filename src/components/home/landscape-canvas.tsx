"use client";

import { useEffect, useRef } from "react";
import { dusk, duskTime } from "@/lib/landscape/config";
import styles from "./mountain-scenery.module.css";

export function LandscapeCanvas({
  time = duskTime,
  distance = dusk.distance,
  paused = false,
  contours = true,
}: {
  time?: number;
  distance?: number;
  paused?: boolean;
  contours?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const settings = useRef({ time, distance, paused, contours });

  useEffect(() => {
    settings.current = { time, distance, paused, contours };
  }, [time, distance, paused, contours]);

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
            showFallback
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
  }, []);

  return (
    <div className={styles.sceneCanvas} aria-hidden="true">
      <canvas ref={canvas} />
      <svg
        viewBox="0 0 960 580"
        preserveAspectRatio="xMidYMid slice"
        className={styles.fallback}
      >
        <path
          className={styles.farRidge}
          d="M0 326L92 296 178 310 264 274 345 292 430 262 505 278 567 209 588 185 611 203 641 167 657 163 674 174 698 202 732 185 748 176 770 203 796 204 866 232 960 268V580H0Z"
        />
        <path
          className={styles.rimEdge}
          d="M532 249L567 209 588 185M618 192L641 167 657 163"
          fill="none"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          className={styles.contourLine}
          d="M470 360Q570 315 655 340T820 355M495 395Q590 355 680 382T845 395M520 430Q620 398 710 422T870 432"
          fill="none"
          strokeWidth="1"
        />
        <path
          className={styles.nearRidge}
          d="M0 342L108 386 226 426 368 468 492 496 632 486 764 432 882 362 960 328V580H0Z"
        />
        <path
          className={styles.frontRidge}
          d="M0 404L142 446 296 492 454 530 622 522 778 468 960 392V580H0Z"
        />
      </svg>
    </div>
  );
}
