"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import {
  CURSOR_HOVER_SCALE,
  CURSOR_PRESS_SCALE,
  CURSOR_SPRING,
  CURSOR_TURN_MIN_SPEED,
  CURSOR_TURN_SPRING,
} from "@/components/site/motion-tokens";

const INTERACTIVE_SELECTOR =
  'a[href], button:not(:disabled), [role="button"], [role="option"], [role="link"], summary, label[for], input[type="range"], input[type="checkbox"], input[type="radio"], select';

const TEXT_INPUT_SELECTOR =
  'input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]), textarea, [contenteditable="true"]';

// Spring-following arrow that replaces the system cursor. Fine pointers only,
// and never under reduced motion: touch and keyboard users are untouched.
// Native cursor stays active inside open popovers and text inputs (base.css).
export function SmoothCursor() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [interactive, setInteractive] = useState(false);
  const [nativeOver, setNativeOver] = useState(false);

  const x = useSpring(useMotionValue(-100), CURSOR_SPRING);
  const y = useSpring(useMotionValue(-100), CURSOR_SPRING);
  const rotate = useSpring(useMotionValue(0), CURSOR_TURN_SPRING);
  const last = useRef<{ x: number; y: number } | null>(null);
  const angle = useRef(0);

  useEffect(() => {
    if (reduce) return;
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setActive(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [reduce]);

  useEffect(() => {
    if (!active || reduce) return;
    const root = document.documentElement;
    root.dataset.smoothCursor = "on";

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      setVisible(true);
      x.set(e.clientX);
      y.set(e.clientY);

      const target = e.target instanceof Element ? e.target : null;
      const overNative = Boolean(
        target?.closest(`[popover]:popover-open, ${TEXT_INPUT_SELECTOR}`)
      );
      setNativeOver(overNative);
      setInteractive(
        !overNative && Boolean(target?.closest(INTERACTIVE_SELECTOR))
      );

      const p = last.current;
      if (p) {
        const dx = e.clientX - p.x;
        const dy = e.clientY - p.y;
        if (Math.hypot(dx, dy) > CURSOR_TURN_MIN_SPEED) {
          // Shortest way round, so the arrow never spins a full turn.
          const targetAngle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
          let delta = targetAngle - (angle.current % 360);
          if (delta > 180) delta -= 360;
          if (delta < -180) delta += 360;
          angle.current += delta;
          rotate.set(angle.current);
          last.current = { x: e.clientX, y: e.clientY };
        }
      } else {
        last.current = { x: e.clientX, y: e.clientY };
      }
    };

    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse") setPressed(true);
    };
    const up = () => setPressed(false);
    const leave = () => {
      setVisible(false);
      setPressed(false);
      setInteractive(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab") setVisible(false);
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    root.addEventListener("mouseleave", leave);
    window.addEventListener("blur", leave);
    window.addEventListener("keydown", onKeyDown, { passive: true });
    return () => {
      delete root.dataset.smoothCursor;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      root.removeEventListener("mouseleave", leave);
      window.removeEventListener("blur", leave);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [active, reduce, x, y, rotate]);

  if (!active || reduce) return null;

  const scale = pressed
    ? CURSOR_PRESS_SCALE
    : interactive
      ? CURSOR_HOVER_SCALE
      : 1;

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-(--z-cursor)"
      style={{ x, y, translateX: "-50%", translateY: "-50%", rotate }}
      animate={{ opacity: visible && !nativeOver ? 1 : 0 }}
      transition={{ duration: 0.12, ease: "easeOut" }}
    >
      <motion.svg
        viewBox="0 0 24 24"
        className="size-(--cursor-size) drop-shadow-sm"
        animate={{ scale }}
        transition={{ duration: 0.12, ease: "easeOut" }}
      >
        {interactive ? (
          <circle
            cx="12"
            cy="12"
            r="10.5"
            className="stroke-accent/65 fill-none"
            strokeWidth={1.25}
          />
        ) : null}
        <path
          d="M12 2 L21 21 L12 16.5 L3 21 Z"
          className={
            interactive
              ? "fill-accent-hover stroke-bg"
              : "fill-accent stroke-bg"
          }
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      </motion.svg>
    </motion.div>
  );
}
