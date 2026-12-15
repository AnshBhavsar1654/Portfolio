"use client";

import { journey } from "@/content/experience";
import styles from "./elevation-ruler.module.css";

const CHAPTERS = [
  { id: "top", label: "Summit" },
  { id: "about", label: "About" },
  { id: "journey", label: "Journey" },
  { id: "work", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "contact", label: "Blue hour" },
] as const;

const MINOR_TICKS = [0, 1, 2, 3] as const;

const CAMPS = journey.map((entry) => ({
  id: entry.slug,
  label: `${entry.startDate.slice(0, 4)} · ${entry.marker}`,
}));

export function ElevationRuler({
  active,
  camp,
}: {
  active: string;
  camp: string | null;
}) {
  const currentLabel =
    CAMPS.find((entry) => entry.id === camp)?.label ??
    CHAPTERS.find((chapter) => chapter.id === active)?.label ??
    "Summit";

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
              {chapter.id === "journey" ? (
                <ol
                  className={styles.camps}
                  data-open={isActive || undefined}
                  aria-label="Journey"
                >
                  {CAMPS.map((entry) => (
                    <li key={entry.id}>
                      <a
                        href={`#${entry.id}`}
                        className={styles.camp}
                        aria-current={entry.id === camp ? "step" : undefined}
                        data-active={entry.id === camp || undefined}
                      >
                        <span className={styles.campLabel}>{entry.label}</span>
                        <span className={styles.minorTick} aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ol>
              ) : !isLast ? (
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
