import { CaretLeft } from "@phosphor-icons/react/dist/ssr/CaretLeft";
import { CaretRight } from "@phosphor-icons/react/dist/ssr/CaretRight";
import { LockSimple } from "@phosphor-icons/react/dist/ssr/LockSimple";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

// Standard Safari-style browser window frame: macOS traffic lights, muted
// navigation chevrons, a centered pill address bar with lock icon, and a
// balanced right action slot. Uses real HTML + theme tokens so it adapts
// across obsidian dark and paper light modes while hosting live iframes or
// static screenshots in a size-contained viewport.

export function siteName(href: string) {
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return href;
  }
}

export function BrowserFrame({
  url,
  children,
  variant = "standalone",
  href,
  linkLabel,
  rightSlot,
  className,
  viewportClassName,
}: {
  url: string;
  children: ReactNode;
  variant?: "standalone" | "embedded";
  href?: string;
  linkLabel?: string;
  rightSlot?: ReactNode;
  className?: string;
  viewportClassName?: string;
}) {
  const isStandalone = variant === "standalone";

  return (
    <div
      className={cn(
        "group/browser bg-surface-2 @container relative flex flex-col overflow-hidden",
        isStandalone
          ? "border-rule w-full rounded-xl border transition-[border-color,transform] duration-(--dur-fast) ease-(--ease-out) hover:border-(--text-muted) has-[>a:active]:scale-(--press-scale-card) has-[>a:focus-visible]:outline-2 has-[>a:focus-visible]:outline-offset-[3px] has-[>a:focus-visible]:outline-(--accent)"
          : "h-full w-full",
        className
      )}
    >
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={linkLabel ?? `Open ${url} in new tab`}
          className="absolute inset-0 z-20 rounded-[inherit] focus-visible:outline-none"
        />
      ) : null}

      <div className="border-line bg-surface-2 grid h-10 shrink-0 grid-cols-[minmax(3.25rem,1fr)_minmax(0,auto)_minmax(3.25rem,1fr)] items-center gap-2 border-b px-3.5">
        <div className="flex items-center gap-3">
          <span aria-hidden className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#ff5f57]/80 ring-1 ring-black/15 transition-colors duration-(--dur-fast) ring-inset group-hover/browser:bg-[#ff5f57]" />
            <span className="size-2.5 rounded-full bg-[#febc2e]/80 ring-1 ring-black/15 transition-colors duration-(--dur-fast) ring-inset group-hover/browser:bg-[#febc2e]" />
            <span className="size-2.5 rounded-full bg-[#28c840]/80 ring-1 ring-black/15 transition-colors duration-(--dur-fast) ring-inset group-hover/browser:bg-[#28c840]" />
          </span>
          <span
            aria-hidden
            className="text-muted/45 hidden items-center gap-0.5 @[28rem]:inline-flex"
          >
            <CaretLeft size={13} weight="bold" />
            <CaretRight size={13} weight="bold" />
          </span>
        </div>

        <div className="border-line bg-surface text-body group-hover/browser:text-strong mx-auto flex h-[26px] w-full max-w-76 min-w-0 items-center justify-center gap-1.5 rounded-md border px-3 font-mono text-[length:var(--text-caption-s)] leading-none transition-colors duration-(--dur-fast) group-hover/browser:border-(--line-strong)">
          <LockSimple
            aria-hidden
            size={11}
            weight="bold"
            className="text-muted/75 shrink-0"
          />
          <span className="truncate">{url}</span>
        </div>

        <div className="flex items-center justify-end">
          {rightSlot ?? <span aria-hidden className="w-4" />}
        </div>
      </div>

      <div
        className={cn(
          "bg-surface @container relative min-h-0 flex-1 overflow-hidden",
          viewportClassName
        )}
      >
        {children}
      </div>
    </div>
  );
}
