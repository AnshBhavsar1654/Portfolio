"use client";

import { motion, useScroll } from "motion/react";
import { useRef, type ReactNode } from "react";
import styles from "./experience-list.module.css";

export function ExperienceTimeline({ children }: { children: ReactNode }) {
  const rail = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: rail,
    offset: ["start 35%", "end 35%"],
  });

  return (
    <div className={styles.timeline}>
      <div ref={rail} aria-hidden="true" className={styles.rail}>
        <motion.div
          className={styles.beam}
          style={{ scaleY: scrollYProgress }}
        />
      </div>
      <ol className={styles.list}>{children}</ol>
    </div>
  );
}
