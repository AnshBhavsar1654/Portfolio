import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

// Sections are separated by a single hairline inside the container, so the
// page reads as one continuous column rather than floating blocks.
export function Section({
  id,
  className,
  children,
  first,
}: {
  id?: string;
  className?: string;
  children: ReactNode;
  first?: boolean;
}) {
  return (
    <section
      id={id}
      className="mx-auto w-full max-w-[1200px] scroll-mt-16 px-4"
    >
      <div
        className={cn(
          "py-20 md:py-28",
          !first && "border-line border-t",
          className
        )}
      >
        {children}
      </div>
    </section>
  );
}

// Eyebrow reads like a scorecard header, set open on the page (no pill):
// "── About". Accent word is set in
// the display serif italic, one per heading, in solid cardinal.
export function SectionHeading({
  as: Heading = "h2",
  title,
  accent,
  body,
  label,
}: {
  as?: "h1" | "h2";
  title: string;
  accent?: string;
  body?: string;
  label?: string;
}) {
  return (
    <div>
      {label ? (
        <p className="text-body mb-6 inline-flex items-center gap-3 font-mono text-xs tracking-(--tracking-eyebrow) uppercase">
          <span aria-hidden className="text-accent">
            &mdash;
          </span>
          <span>{label}</span>
        </p>
      ) : null}
      <Heading className="font-display text-strong max-w-[20ch] text-[length:var(--text-display-l)] leading-(--leading-display) font-[450] tracking-(--tracking-heading) text-balance">
        {title}
        {accent ? (
          <span className="accent-serif accent-shine text-[1.08em]">
            {" "}
            {accent}
          </span>
        ) : null}
      </Heading>
      {body ? (
        <p className="text-body mt-5 max-w-[56ch] text-base leading-(--leading-body)">
          {body}
        </p>
      ) : null}
    </div>
  );
}
