"use client";

import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { X } from "@phosphor-icons/react/dist/ssr/X";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { mountainSources } from "@/content/mountain-sources";
import {
  cycleMinutes,
  formatLandscapeTime,
  landscapePhaseLabel,
  peaks,
  type AtlasView,
  type Peak,
} from "@/lib/landscape/config";
import { elevation, Ridge } from "./mountain-profile";
import styles from "./mountain-atlas.module.css";

type AtlasProps = {
  peak: Peak;
  active: Peak | null;
  failed?: Peak;
  onView: (view: AtlasView | null) => void;
  select: (peak: Peak | null) => void;
};

export function MountainAtlas({
  peak,
  active,
  failed,
  onView,
  select,
}: AtlasProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const index = peaks.indexOf(peak);
  const selected = useRef<HTMLButtonElement>(null);
  const [override, setOverride] = useState<number | null>(null);
  const time = override ?? peak.time;
  const fallback = !active || peak === failed;
  const loading = !fallback && active !== peak;
  const heading = useId();
  const sources = useId();
  const number = (n: number) => String(n).padStart(2, "0");

  function move(by: number) {
    select(peaks[(index + by + peaks.length) % peaks.length]);
  }

  useLayoutEffect(() => {
    const element = dialog.current!;
    const previous = document.body.style.overflow;
    const opener = document.activeElement;
    document.body.style.overflow = "hidden";
    element.showModal();
    return () => {
      onView(null);
      element.close();
      document.body.style.overflow = previous;
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, [onView]);

  useLayoutEffect(() => {
    onView({ peak, time });
  }, [peak, time, onView]);

  useLayoutEffect(() => {
    selected.current?.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: "instant",
    });
  }, [peak]);

  return (
    <dialog
      ref={dialog}
      className={styles.atlas}
      aria-labelledby={heading}
      data-lenis-prevent
      onCancel={(event) => {
        event.preventDefault();
        select(null);
      }}
      onKeyDown={(event) => {
        // Keep portfolio shortcuts out of the native modal's focus scope.
        event.stopPropagation();
        if (
          event.target instanceof HTMLInputElement ||
          event.ctrlKey ||
          event.metaKey
        )
          return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        const inIndex = event.target === selected.current;
        move(event.key === "ArrowRight" ? 1 : -1);
        if (inIndex)
          requestAnimationFrame(() =>
            selected.current?.focus({ preventScroll: true })
          );
      }}
    >
      <div className={styles.head}>
        <div>
          <h2 id={heading}>The Eight Thousanders</h2>
          <p>Between Earth and Sky</p>
        </div>
        <button
          type="button"
          className={styles.close}
          onClick={() => select(null)}
          aria-label="Close mountain atlas"
        >
          <span>Portfolio</span>
          <X aria-hidden="true" />
        </button>
      </div>
      <div className={styles.foot}>
        <div className={styles.legend}>
          <div className={styles.place} aria-live="polite" aria-atomic="true">
            <p className={styles.ordinal}>
              {number(index + 1)} / {peaks.length} <span>{peak.range}</span>
            </p>
            <h3>{peak.name}</h3>
            <p className={styles.location}>{peak.region}</p>
            <p className={styles.coordinates}>
              <strong>{elevation(peak)}</strong>
              <span>
                {peak.latitude.toFixed(4)}° N &nbsp;{peak.longitude.toFixed(4)}°
                E
              </span>
            </p>
            {loading && <span className={styles.status}>Loading terrain…</span>}
            {fallback && (
              <span className={styles.status}>
                Terrain unavailable · Skyline view
              </span>
            )}
          </div>
          {!fallback && (
            <label className={styles.time}>
              <span>{landscapePhaseLabel(time)}</span>
              <span>{formatLandscapeTime(time)}</span>
              <input
                type="range"
                min={0}
                max={cycleMinutes}
                value={time}
                aria-label="Atlas solar time"
                aria-valuetext={formatLandscapeTime(time)}
                onChange={(event) =>
                  setOverride(event.currentTarget.valueAsNumber)
                }
              />
            </label>
          )}
          <div className={styles.actions}>
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label="Previous peak"
            >
              <ArrowLeft aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => move(1)}
              aria-label="Next peak"
            >
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </div>
        <div
          className={styles.index}
          role="group"
          aria-label="The fourteen summits"
        >
          {peaks.map((item) => (
            <button
              type="button"
              key={item.id}
              ref={item === peak ? selected : undefined}
              aria-pressed={item === peak}
              aria-label={item.name}
              onClick={() => select(item)}
            >
              <Ridge peak={item} />
              {item.name.replace("Mount ", "")}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={styles.creditButton}
          popoverTarget={sources}
        >
          Sources & credits
        </button>
        <div
          popover="auto"
          id={sources}
          className={styles.sources}
          data-lenis-prevent
        >
          <div>
            <h3>Sources & credits</h3>
            <button
              type="button"
              popoverTarget={sources}
              popoverTargetAction="hide"
              aria-label="Close sources"
            >
              <X aria-hidden="true" />
            </button>
          </div>
          {mountainSources.map(({ label, href, credit }) => (
            <p key={label}>
              <a href={href} target="_blank" rel="noreferrer">
                {label}
              </a>{" "}
              {credit}
            </p>
          ))}
        </div>
      </div>
    </dialog>
  );
}
