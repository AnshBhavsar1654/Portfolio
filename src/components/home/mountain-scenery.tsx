"use client";

import { CircleHalf } from "@phosphor-icons/react/dist/ssr/CircleHalf";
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
import { journey } from "@/content/experience";
import { TrailStep } from "./experience-timeline";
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
}: {
  hero: ReactNode;
  children: ReactNode;
}) {
  const [heroSlot, setHeroSlot] = useState<HTMLElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [contours, setContours] = useState(true);
  const [time, setTime] = useState(duskTime);
  const [distance, setDistance] = useState(dusk.distance);
  const [editing, setEditing] = useState(false);
  const [sectionTime, setSectionTime] = useState<number | null>(null);
  const [section, setSection] = useState("top");
  const [step, setStep] = useState(0);
  const [sectionView, setSectionView] = useState(0);
  const [reduced, setReduced] = useState(false);
  const currentTime = useRef(duskTime);
  const initialized = useRef(false);
  const panelId = useId();
  const trail = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const heroRegion = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setHeroSlot(document.getElementById("scenery-hero-slot"));
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const stage = scene.current;
    const heroEl = heroRegion.current;
    if (!stage || !heroEl) return;
    let frame: number | undefined;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const viewport = window.visualViewport;
    const stops = eveningStops.flatMap(({ section, time, view }) => {
      const element = document.getElementById(section);
      return element ? [{ element, time, view }] : [];
    });
    const milestones = journey.map(({ slug }) => document.getElementById(slug));
    const update = () => {
      frame = undefined;
      const height = viewport?.height ?? innerHeight;
      const active = stops.findLast(
        ({ element }) => element.getBoundingClientRect().top <= height * 0.45
      );
      const id = active?.element.id ?? "top";
      const inJourney = id === "journey";
      const index = inJourney
        ? Math.max(
            0,
            milestones.findLastIndex(
              (el) => el && el.getBoundingClientRect().top <= height * 0.45
            )
          )
        : 0;
      const descent = index / Math.max(1, milestones.length - 1);
      setSection(id);
      setStep(
        inJourney
          ? index
          : id === "top" || id === "about"
            ? 0
            : journey.length - 1
      );
      // Each stop holds its framing until the next story reaches the reading line.
      setSectionTime((active?.time ?? duskTime) + Math.round(descent * 12));
      setSectionView((active?.view ?? 0) - descent * 0.85);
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
          trail={trail}
          time={time}
          distance={distance}
          view={sectionView}
          holdView={paused || editing}
          paused={paused}
          contours={contours}
        />
        <div className={styles.scrim} />
        <div className={styles.wash} />
      </div>

      <ElevationRuler
        active={section === "quote" ? "skills" : section}
        camp={section === "journey" ? journey[step].slug : null}
      />
      <div ref={heroRegion}>{hero}</div>

      {/* Desktop bottom-right floating atmosphere pill */}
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

      <TrailStep.Provider
        value={{
          step,
          trail,
          visible: section === "journey",
          still: reduced || paused,
        }}
      >
        <div data-folio-appearance="dark">{children}</div>
      </TrailStep.Provider>
    </>
  );
}
