"use client";

import { ArrowDown } from "@phosphor-icons/react/dist/ssr/ArrowDown";
import { Mountains } from "@phosphor-icons/react/dist/ssr/Mountains";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  cycleMinutes,
  dusk,
  duskTime,
  eveningStops,
  eveningTransition,
} from "@/lib/landscape/config";
import { LandscapeControls } from "./landscape-controls";
import { LandscapeCanvas } from "./landscape-canvas";
import styles from "./mountain-scenery.module.css";

function scrollBlend(value: number) {
  const t = Math.max(0, Math.min(1, (0.92 - value) / 0.6));
  return t * t * (3 - 2 * t);
}

export function MountainScenery({
  hero,
  children,
  navSlotId = "scenery-nav-slot",
  showScrollCue = true,
}: {
  hero: ReactNode;
  children: ReactNode;
  navSlotId?: string;
  showScrollCue?: boolean;
}) {
  const [navSlot, setNavSlot] = useState<HTMLElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [time, setTime] = useState(duskTime);
  const [distance, setDistance] = useState(dusk.distance);
  const [editing, setEditing] = useState(false);
  const [sectionTime, setSectionTime] = useState<number | null>(null);
  const [reduced, setReduced] = useState(false);
  const currentTime = useRef(duskTime);
  const initialized = useRef(false);
  const panelId = useId();
  const scene = useRef<HTMLDivElement>(null);
  const heroRegion = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      setNavSlot(document.getElementById(navSlotId))
    );
    return () => cancelAnimationFrame(frame);
  }, [navSlotId]);

  useEffect(() => {
    const stage = scene.current;
    const hero = heroRegion.current;
    if (!stage || !hero) return;
    let frame: number | undefined;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const viewport = window.visualViewport;
    const stops = eveningStops.flatMap(({ section, time }) => {
      const element = document.getElementById(section);
      return element ? [{ element, time }] : [];
    });
    const update = () => {
      frame = undefined;
      const height = viewport?.height ?? innerHeight;
      const active = stops.findLast(
        ({ element }) => element.getBoundingClientRect().top <= height * 0.45
      );
      setSectionTime(active?.time ?? duskTime);
      setReduced(motion.matches);
      const progress = scrollBlend(
        hero.getBoundingClientRect().bottom / height
      );
      const wash = motion.matches ? Number(progress >= 0.5) : progress;
      stage.style.setProperty("--scenery-wash", String(wash));
      stage.toggleAttribute("data-reading", wash === 1);
    };
    const schedule = () => {
      frame ??= requestAnimationFrame(update);
    };
    // Hydration can change the heights above an incoming fragment. Align it
    // again on layout changes until the visitor takes over navigation.
    const fragment = location.hash;
    let anchor = document.getElementById(fragment.slice(1));
    const release = () => {
      anchor = null;
    };
    const inputs = [
      "wheel",
      "touchstart",
      "pointerdown",
      "keydown",
      "hashchange",
    ] as const;
    const navigation = performance.getEntriesByType("navigation")[0] as
      PerformanceNavigationTiming | undefined;
    if (navigation?.type !== "navigate") release();
    for (const name of inputs)
      window.addEventListener(name, release, { passive: true });
    const realign = () => {
      if (anchor && location.hash === fragment)
        anchor.scrollIntoView({ behavior: "instant" });
      schedule();
    };
    const observer = new ResizeObserver(realign);
    observer.observe(hero);
    for (const { element } of stops) observer.observe(element);
    realign();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    viewport?.addEventListener("resize", schedule);
    motion.addEventListener("change", schedule);
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      for (const name of inputs) window.removeEventListener(name, release);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      viewport?.removeEventListener("resize", schedule);
      motion.removeEventListener("change", schedule);
    };
  }, []);

  useEffect(() => {
    if (sectionTime === null || editing || paused) return;
    const start = currentTime.current;
    if (sectionTime === start) {
      initialized.current = true;
      return;
    }
    const apply = (value: number) => {
      currentTime.current = value;
      setTime(value);
    };
    if (reduced || !initialized.current) {
      initialized.current = true;
      apply(sectionTime);
      return;
    }
    const { steps, durationMs } = eveningTransition;
    let step = 0;
    const timer = window.setInterval(() => {
      const t = ++step / steps;
      const eased = t * t * (3 - 2 * t);
      apply(Math.round(start + (sectionTime - start) * eased));
      if (step === steps) window.clearInterval(timer);
    }, durationMs / steps);
    return () => window.clearInterval(timer);
  }, [sectionTime, reduced, paused, editing]);

  useEffect(() => {
    // Open the view as the sky darkens. Noon and dawn in the playground
    // still need the full reading veil.
    const fromNoon = Math.min(time, cycleMinutes - time);
    const twilight = Math.max(
      0,
      Math.min(
        1,
        (fromNoon - duskTime) /
          (eveningStops[eveningStops.length - 1].time - duskTime)
      )
    );
    scene.current?.style.setProperty("--twilight", String(twilight));
  }, [time]);

  return (
    <>
      <div ref={scene} className={styles.stage} aria-hidden="true">
        <LandscapeCanvas time={time} distance={distance} paused={paused} />
        <div className={styles.scrim} />
        <div className={styles.wash} />
      </div>
      <div ref={heroRegion} className={showScrollCue ? styles.hero : undefined}>
        {hero}
        {showScrollCue && (
          <div className={styles.tools}>
            <a href="#about" className={styles.explore}>
              <ArrowDown aria-hidden />
              Scroll to explore
            </a>
          </div>
        )}
      </div>
      {navSlot &&
        createPortal(
          <>
            <button
              type="button"
              popoverTarget={panelId}
              className={styles.sceneryIcon}
              aria-label="Open landscape playground"
              title="Open landscape playground"
            >
              <Mountains aria-hidden />
            </button>
            <div
              id={panelId}
              popover="auto"
              onToggle={(event) => {
                const open = event.newState === "open";
                setEditing(open);
                if (!open && !paused) {
                  initialized.current = false;
                  setDistance(dusk.distance);
                }
              }}
              className={styles.sceneryPopover}
              role="region"
              aria-label="Landscape settings"
              data-lenis-prevent
            >
              <LandscapeControls
                time={time}
                setTime={(value) => {
                  currentTime.current = value;
                  setTime(value);
                }}
                distance={distance}
                setDistance={setDistance}
              />
              <button
                type="button"
                className={styles.motionToggle}
                aria-pressed={paused}
                onClick={() => setPaused((value) => !value)}
              >
                Pause scenery motion
              </button>
            </div>
          </>,
          navSlot
        )}
      <div data-folio-appearance="dark">{children}</div>
    </>
  );
}
