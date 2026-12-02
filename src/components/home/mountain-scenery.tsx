"use client";

import { ArrowDown } from "@phosphor-icons/react/dist/ssr/ArrowDown";
import { CircleHalf } from "@phosphor-icons/react/dist/ssr/CircleHalf";
import { Mountains } from "@phosphor-icons/react/dist/ssr/Mountains";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  cycleMinutes,
  dusk,
  duskTime,
  eveningStops,
  eveningTransition,
  formatLandscapeTime,
  landscapePhaseLabel,
} from "@/lib/landscape/config";
import { ElevationRuler } from "./elevation-ruler";
import { LandscapeCanvas } from "./landscape-canvas";
import { LandscapeControls } from "./landscape-controls";
import styles from "./mountain-scenery.module.css";

function scrollBlend(value: number) {
  const t = Math.max(0, Math.min(1, (0.92 - value) / 0.6));
  return t * t * (3 - 2 * t);
}

export function MountainScenery({
  hero,
  children,
  navSlotId = "scenery-nav-slot",
  heroSlotId = "scenery-hero-slot",
  showScrollCue = true,
  showElevationRuler = false,
}: {
  hero: ReactNode;
  children: ReactNode;
  navSlotId?: string;
  heroSlotId?: string;
  showScrollCue?: boolean;
  showElevationRuler?: boolean;
}) {
  const [navSlot, setNavSlot] = useState<HTMLElement | null>(null);
  const [heroSlot, setHeroSlot] = useState<HTMLElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [contours, setContours] = useState(true);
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
    const frame = requestAnimationFrame(() => {
      setNavSlot(document.getElementById(navSlotId));
      setHeroSlot(document.getElementById(heroSlotId));
    });
    return () => cancelAnimationFrame(frame);
  }, [navSlotId, heroSlotId]);

  useEffect(() => {
    const stage = scene.current;
    const heroEl = heroRegion.current;
    if (!stage || !heroEl) return;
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
        heroEl.getBoundingClientRect().bottom / height
      );
      const wash = motion.matches ? Number(progress >= 0.5) : progress;
      stage.style.setProperty("--scenery-wash", String(wash));
      stage.toggleAttribute("data-reading", wash === 1);
    };
    const schedule = () => {
      frame ??= requestAnimationFrame(update);
    };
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
    observer.observe(heroEl);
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

  const phaseLabel = landscapePhaseLabel(time);
  const formattedTime = formatLandscapeTime(time);

  return (
    <>
      <div ref={scene} className={styles.stage} aria-hidden="true">
        <LandscapeCanvas
          time={time}
          distance={distance}
          paused={paused}
          contours={contours}
        />
        <div className={styles.scrim} />
        <div className={styles.wash} />
      </div>

      {showElevationRuler ? <ElevationRuler /> : null}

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

      {/* Desktop bottom-right floating atmosphere pill */}
      {!navSlot ? (
        <button
          type="button"
          popoverTarget={panelId}
          className={styles.atmosphereCorner}
          aria-label={`Landscape atmosphere: ${phaseLabel}, ${formattedTime}. Open controls`}
        >
          <CircleHalf aria-hidden="true" weight="fill" />
          <span>{phaseLabel}</span>
          <span className={styles.atmosphereDot} aria-hidden="true">
            ·
          </span>
          <span className={styles.atmosphereClock}>{formattedTime}</span>
        </button>
      ) : null}

      {/* Mobile inline atmosphere pill next to the primary hero CTA */}
      {heroSlot &&
        createPortal(
          <button
            type="button"
            popoverTarget={panelId}
            className={styles.atmosphereInline}
            aria-label={`Landscape atmosphere: ${phaseLabel}, ${formattedTime}. Open controls`}
          >
            <CircleHalf aria-hidden="true" weight="fill" />
            <span>{phaseLabel}</span>
          </button>,
          heroSlot
        )}

      {/* Legacy nav slot support for /dev/hero-lab */}
      {navSlot &&
        createPortal(
          <button
            type="button"
            popoverTarget={panelId}
            className={styles.sceneryIcon}
            aria-label="Open landscape playground"
            title="Open landscape playground"
          >
            <Mountains aria-hidden />
          </button>,
          navSlot
        )}

      {/* Single shared popover for landscape time, camera, contours, and motion */}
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
        aria-label="Landscape atmosphere controls"
        data-lenis-prevent
      >
        <div className={styles.popoverHeader}>
          <span className={styles.popoverTitle}>Atmosphere</span>
          <span className={styles.popoverReadout}>
            {phaseLabel} · {formattedTime}
          </span>
        </div>
        <LandscapeControls
          time={time}
          setTime={(value) => {
            currentTime.current = value;
            setTime(value);
          }}
          distance={distance}
          setDistance={setDistance}
        />
        <div className={styles.popoverToggles}>
          <button
            type="button"
            className={styles.motionToggle}
            aria-pressed={contours}
            onClick={() => setContours((value) => !value)}
          >
            Elevation contours
          </button>
          <button
            type="button"
            className={styles.motionToggle}
            aria-pressed={paused}
            onClick={() => setPaused((value) => !value)}
          >
            {paused ? "Resume motion" : "Pause motion"}
          </button>
        </div>
      </div>

      <div data-folio-appearance="dark">{children}</div>
    </>
  );
}
