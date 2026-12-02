"use client";

import Link from "next/link";
import { useState } from "react";
import { LandscapeCanvas } from "@/components/home/landscape-canvas";
import { LandscapeControls } from "@/components/home/landscape-controls";
import {
  dusk,
  duskTime,
  formatLandscapeTime,
  landscapePhaseLabel,
} from "@/lib/landscape/config";

export function LandscapePlayground() {
  const [time, setTime] = useState(duskTime);
  const [distance, setDistance] = useState(dusk.distance);
  const [contours, setContours] = useState(true);
  const [paused, setPaused] = useState(false);

  return (
    <div className="bg-bg text-strong fixed inset-0 z-60">
      <LandscapeCanvas
        time={time}
        distance={distance}
        contours={contours}
        paused={paused}
      />
      <div className="bg-surface-glass border-line absolute inset-x-(--space-4) top-(--space-4) max-w-sm space-y-4 rounded-(--radius-m) border p-4 text-sm backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="text-muted hover:text-strong inline-flex min-h-(--hit-min) items-center transition-colors"
          >
            Back to portfolio
          </Link>
          <span className="text-muted font-mono text-xs tabular-nums">
            {landscapePhaseLabel(time)} · {formatLandscapeTime(time)}
          </span>
        </div>
        <LandscapeControls {...{ time, setTime, distance, setDistance }} />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={contours}
            onClick={() => setContours((value) => !value)}
            className="border-line text-body hover:text-strong min-h-(--hit-min) rounded-(--radius-s) border px-3 text-xs transition-colors"
          >
            {contours ? "Contours: on" : "Contours: off"}
          </button>
          <button
            type="button"
            aria-pressed={paused}
            onClick={() => setPaused((value) => !value)}
            className="border-line text-body hover:text-strong min-h-(--hit-min) rounded-(--radius-s) border px-3 text-xs transition-colors"
          >
            {paused ? "Resume motion" : "Pause motion"}
          </button>
        </div>
      </div>
    </div>
  );
}
