"use client";

import { CircleHalf } from "@phosphor-icons/react/dist/ssr/CircleHalf";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  cameraRange,
  chapters,
  scrollProgress,
  dawnTime,
  firstLight,
  type AtlasView,
  type Peak,
  type LandscapeState,
  formatLandscapeTime,
  landscapePhaseLabel,
} from "@/lib/landscape/config";
import { journey } from "@/content/experience";
import { TrailStep } from "./experience-timeline";
import { ElevationRuler } from "./elevation-ruler";
import { LandscapeCanvas } from "./landscape-canvas";
import { LandscapeControls } from "./landscape-controls";
import { MountainAtlas } from "./mountain-atlas";
import { elevation, Ridge } from "./mountain-profile";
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
  const [contours, setContours] = useState(false);
  const [time, setTime] = useState(dawnTime);
  const [distance, setDistance] = useState(cameraRange.normal);
  const [editing, setEditing] = useState(false);
  const [section, setSection] = useState("top");
  const [step, setStep] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [active, setActive] = useState<Peak | null>(firstLight);
  const [selected, select] = useState<Peak | null>(null);
  const [failed, setFailed] = useState<Peak>();
  const peak = active ?? firstLight;
  const reportRegion = useCallback((value: Peak | null, unavailable?: Peak) => {
    setActive(value);
    setFailed(unavailable);
  }, []);
  const settings = useRef<LandscapeState>({
    atlas: null,
    progress: 0,
    distance: cameraRange.normal,
    paused: false,
    contours: false,
    manualTime: null,
    reading: false,
    displayedTime: dawnTime,
  });
  const setAtlasView = useCallback((view: AtlasView | null) => {
    settings.current.atlas = view;
  }, []);
  const clock = useRef<HTMLSpanElement>(null);
  const phase = useRef<HTMLSpanElement>(null);
  const mobilePhase = useRef<HTMLSpanElement>(null);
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
    const stops = chapters.slice(1).flatMap(({ section }) => {
      const element = document.getElementById(section);
      return element ? [element] : [];
    });
    const milestones = journey.map(({ slug }) => document.getElementById(slug));
    let anchors: number[] = [];
    let camps: number[] = [];
    let heroBottom = 0;
    let height = 0;
    let previousSection = "";
    let previousStep = -1;
    const measure = () => {
      height = viewport?.height ?? innerHeight;
      const top = (el: HTMLElement) => el.getBoundingClientRect().top + scrollY;
      const end = document.documentElement.scrollHeight - height;
      anchors = [
        0,
        ...stops.map((el) => Math.min(end, top(el) - height * 0.24)),
      ];
      camps = milestones.map((el) => (el ? top(el) : Infinity));
      heroBottom = heroEl.getBoundingClientRect().bottom + scrollY;
      setReduced(motion.matches);
    };
    const update = () => {
      frame = undefined;
      const y = Math.max(0, scrollY);
      const reading = Math.max(
        0,
        anchors.findLastIndex((s) => s <= y + height * 0.21)
      );
      const id = chapters[reading].section;
      const current =
        id === "journey"
          ? Math.max(
              0,
              camps.findLastIndex((s) => s <= y + height * 0.45)
            )
          : reading < 2
            ? 0
            : journey.length - 1;
      if (previousSection !== id) {
        previousSection = id;
        setSection(id);
      }
      if (previousStep !== current) {
        previousStep = current;
        setStep(current);
      }
      const blend = scrollBlend((heroBottom - y) / height);
      const wash = motion.matches ? Number(blend >= 0.5) : blend;
      settings.current.progress = motion.matches
        ? reading
        : scrollProgress(y, anchors);
      settings.current.reading = wash === 1;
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
      measure();
      schedule();
    };
    const observer = new ResizeObserver(realign);
    observer.observe(heroEl);
    for (const element of stops) observer.observe(element);
    realign();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", realign);
    viewport?.addEventListener("resize", realign);
    motion.addEventListener("change", realign);
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      for (const name of inputs) window.removeEventListener(name, release);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", realign);
      viewport?.removeEventListener("resize", realign);
      motion.removeEventListener("change", realign);
    };
  }, []);

  useEffect(() => {
    const state = settings.current;
    state.contours = contours;
    state.paused = paused;
    state.manualTime = editing || paused ? time : null;
    state.distance = distance;
  }, [time, distance, contours, paused, editing]);

  const reportTime = useCallback((value: number) => {
    const label = landscapePhaseLabel(value);
    const formatted = formatLandscapeTime(value);
    if (clock.current) clock.current.textContent = formatted;
    for (const el of [phase.current, mobilePhase.current]) {
      if (!el) continue;
      el.textContent = label;
      el.parentElement?.setAttribute(
        "aria-label",
        `Landscape atmosphere: ${label}, ${formatted}. Open controls`
      );
    }
    scene.current?.style.setProperty(
      "--twilight",
      String(Math.min(1, Math.max(0, (Math.abs(value - 720) - 350) / 68)))
    );
  }, []);
  const phaseLabel = landscapePhaseLabel(time);
  const formattedTime = formatLandscapeTime(time);

  return (
    <>
      <div
        ref={scene}
        className={styles.stage}
        data-exploring={selected ? "" : undefined}
        aria-hidden="true"
      >
        <LandscapeCanvas
          trail={trail}
          settings={settings}
          onTime={reportTime}
          onRegion={reportRegion}
          skyline={
            selected && (!active || failed === selected) ? selected : null
          }
        />
        <div className={styles.scrim} />
        <div className={styles.wash} />
      </div>

      <ElevationRuler
        active={section === "quote" ? "skills" : section}
        camp={section === "journey" ? journey[step].slug : null}
      />
      <div ref={heroRegion}>{hero}</div>

      {selected && (
        <MountainAtlas
          peak={selected}
          active={active}
          failed={failed}
          select={select}
          onView={setAtlasView}
        />
      )}
      <div className={styles.dock}>
        <button
          type="button"
          className={styles.atlasTrigger}
          aria-haspopup="dialog"
          title="Explore The Eight Thousanders"
          aria-label={`Open mountain atlas, ${peak.name}, ${elevation(peak)}`}
          onClick={() => select(peak)}
        >
          <Ridge peak={peak} />
          <span>{peak.name}</span>
          <span className={styles.metres}>{elevation(peak)}</span>
        </button>
        <button
          type="button"
          popoverTarget={panelId}
          className={styles.atmosphereCorner}
          aria-label={`Landscape atmosphere: ${phaseLabel}, ${formattedTime}. Open controls`}
        >
          <CircleHalf aria-hidden="true" weight="fill" />
          <span ref={phase}>{phaseLabel}</span>
          <span className={styles.atmosphereDot} aria-hidden="true">
            ·
          </span>
          <span ref={clock} className={styles.atmosphereClock}>
            {formattedTime}
          </span>
        </button>
      </div>

      {/* Keep both controls in the existing mobile action row. */}
      {heroSlot &&
        createPortal(
          <>
            <button
              type="button"
              popoverTarget={panelId}
              className={styles.atmosphereInline}
              aria-label={`Landscape atmosphere: ${phaseLabel}, ${formattedTime}. Open controls`}
            >
              <CircleHalf aria-hidden="true" weight="fill" />
              <span ref={mobilePhase}>{phaseLabel}</span>
            </button>
            <button
              type="button"
              className={styles.atlasInline}
              aria-haspopup="dialog"
              title="Explore The Eight Thousanders"
              aria-label={`Open mountain atlas, ${peak.name}, ${elevation(peak)}`}
              onClick={() => select(peak)}
            >
              <Ridge peak={peak} />
              <span>Atlas</span>
            </button>
          </>,
          heroSlot
        )}

      {/* Single shared popover for landscape time, camera, contours, and motion */}
      <div
        id={panelId}
        popover="auto"
        onToggle={(event) => {
          const open = event.newState === "open";
          setEditing(open);
          if (open) setTime(Math.round(settings.current.displayedTime));
          else if (!paused) setDistance(cameraRange.normal);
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
          setTime={setTime}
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
