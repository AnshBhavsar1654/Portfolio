"use client";

import { useEffect, useState } from "react";
import styles from "./elevation-ruler.module.css";

const CHAPTERS = [
  { id: "top", label: "Summit" },
  { id: "about", label: "About" },
  { id: "journey", label: "Journey" },
  { id: "work", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "contact", label: "Dusk" },
] as const;

const MINOR_TICKS = [0, 1, 2, 3] as const;

export function ElevationRuler() {
  const [active, setActive] = useState<string>("top");

  useEffect(() => {
    const landmarks = CHAPTERS.map(({ id }) => document.getElementById(id));
    let frame = 0;

    const update = () => {
      frame = 0;
      const threshold = window.innerHeight * 0.45;
      const nearest = landmarks.findLast(
        (section) => section && section.getBoundingClientRect().top <= threshold
      );
      setActive(nearest?.id ?? "top");
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const observer = new ResizeObserver(schedule);
    for (const el of landmarks) if (el) observer.observe(el);
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  const currentLabel =
    CHAPTERS.find((chapter) => chapter.id === active)?.label ?? "Summit";

  return (
    <aside className={styles.ruler} aria-label="Section elevation index">
      <div className={styles.compactMarker} aria-hidden="true">
        <span className={styles.compactLabel}>{currentLabel}</span>
        <span className={styles.compactTicks}>
          <span className={styles.compactMajor} />
          {MINOR_TICKS.map((tick) => (
            <span key={tick} className={styles.minorTick} />
          ))}
        </span>
      </div>

      <ol className={styles.track}>
        {CHAPTERS.map((chapter, index) => {
          const isActive = chapter.id === active;
          const isLast = index === CHAPTERS.length - 1;
          return (
            <li key={chapter.id} className={styles.chapter}>
              <a
                href={`#${chapter.id}`}
                aria-current={isActive ? "location" : undefined}
                className={styles.anchor}
                data-active={isActive || undefined}
              >
                <span className={styles.label}>{chapter.label}</span>
                <span className={styles.majorTick} aria-hidden="true" />
              </a>
              {!isLast ? (
                <div className={styles.minorGroup} aria-hidden="true">
                  {MINOR_TICKS.map((tick) => (
                    <span key={tick} className={styles.minorTick} />
                  ))}
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
