"use client";

import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { journey } from "@/content/experience";
import { journeyYear } from "@/lib/journey";
import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
  type ReactNode,
} from "react";
import styles from "./experience-list.module.css";

export const TrailStep = createContext<{
  step: number;
  trail: RefObject<HTMLElement | null> | null;
  visible: boolean;
  still: boolean;
}>({ step: 0, trail: null, visible: false, still: true });

// A switchback below the projected summit. Positions are percentages of the
// trail bounds so the SVG and native link hit areas stay aligned.
const stops = journey.map((entry, index) => {
  const t = index / Math.max(1, journey.length - 1);
  const x = 100 - 65 * t - (index % 2 ? 31 : 0);
  const year = journeyYear(entry);
  const sameYear = journey.some(
    (other) => other !== entry && journeyYear(other) === year
  );
  const month = sameYear
    ? new Date(entry.startDate).toLocaleDateString("en", {
        timeZone: "UTC",
        month: "short",
      })
    : null;
  return { entry, x, y: 100 * t, year, month };
});
const bend = 0.36;
const route = stops
  .map(({ x, y }, i) => {
    const previous = stops[i - 1];
    if (!previous) return "M" + x + " " + y;
    const dy = (y - previous.y) * bend;
    return "C" + [previous.x, previous.y + dy, x, y - dy, x, y].join(" ");
  })
  .join(" ");

// Evaluate the same cubic as the SVG so the marker and stroke stay together
// even as the camera changes the route's aspect ratio.
function pointAt(progress: number) {
  const index = Math.floor(progress);
  const start = stops[index];
  const end = stops[index + 1] ?? start;
  const t = progress - index;
  const x = t * t * (3 - 2 * t);
  const y = x + 3 * bend * t * (1 - t) * (1 - 2 * t);
  return {
    x: start.x + (end.x - start.x) * x,
    y: start.y + (end.y - start.y) * y,
  };
}

function TrailProfile() {
  const { step, trail, visible, still } = useContext(TrailStep);
  const progress = useSpring(step, {
    stiffness: 140,
    damping: 28,
    restDelta: 0.001,
  });
  const wasVisible = useRef(false);
  const [reached, setReached] = useState(step);
  useLayoutEffect(() => {
    if (still || !visible || !wasVisible.current) progress.jump(step);
    else progress.set(step);
    wasVisible.current = visible;
  }, [progress, step, visible, still]);
  useMotionValueEvent(progress, "change", (value) => {
    setReached(Math.floor(value + 0.05));
  });
  const point = useTransform(progress, pointAt);
  const x = useTransform(point, (p) => p.x + "%");
  const y = useTransform(point, (p) => p.y + "%");
  const clipPath = useTransform(
    point,
    (p) => "inset(0 0 " + (100 - p.y) + "% 0)"
  );
  const horizontal = useTransform(
    progress,
    [0, Math.max(1, stops.length - 1)],
    ["0%", "100%"]
  );
  return (
    <nav
      ref={trail}
      className={styles.profile}
      data-visible={visible || undefined}
      aria-label="Journey milestones"
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={route} className={styles.future} />
        <motion.path
          d={route}
          className={styles.traveled}
          style={{ clipPath }}
        />
      </svg>
      <motion.span aria-hidden className={styles.traveler} style={{ x, y }} />
      <motion.span
        aria-hidden
        className={styles.mobileTraveler}
        style={{ x: horizontal }}
      />
      {stops.map(({ entry, x, y, year, month }, index) => (
        <a
          key={entry.slug}
          href={"#" + entry.slug}
          style={{ "--x": x + "%", "--y": y + "%" } as CSSProperties}
          aria-label={[entry.period, entry.title, entry.institution].join(", ")}
          aria-current={step === index ? "step" : undefined}
          data-reached={index <= reached || undefined}
        >
          <span className={styles.pin} />
          <span className={styles.caption}>
            <span>{entry.marker}</span>
            <small>
              {year}
              {month && <span className={styles.month}>{month}</span>}
            </small>
          </span>
        </a>
      ))}
    </nav>
  );
}

export function ExperienceTimeline({ children }: { children: ReactNode }) {
  const rail = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: rail,
    offset: ["start 45%", "end 45%"],
  });

  return (
    <div className={styles.layout}>
      <TrailProfile />
      <div className={styles.timeline}>
        <div ref={rail} aria-hidden="true" className={styles.rail}>
          <motion.div
            className={styles.beam}
            style={{ scaleY: scrollYProgress }}
          />
        </div>
        <ol className={styles.list}>{children}</ol>
      </div>
    </div>
  );
}
