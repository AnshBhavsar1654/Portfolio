"use client";

import { useState } from "react";
import { profile } from "@/content/profile";
import { cn } from "@/lib/cn";

// Large email CTA with copy button; aria-live announces "Copied".
export function CopyEmail() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable (permissions, non-secure context): the
      // mailto link below remains the working path.
    }
  };

  return (
    <div>
      <a
        href={`mailto:${profile.email}`}
        // XL is small enough for the full email to sit on one line on every
        // phone; break-all stays as the safety valve for anything narrower.
        className="font-display text-strong hover:text-accent text-2xl font-normal tracking-(--tracking-tight) break-all transition-colors md:text-4xl"
      >
        {profile.email}
      </a>
      <p className="mt-4 flex items-center gap-3">
        <button
          suppressHydrationWarning
          type="button"
          onClick={copy}
          className={cn(
            "min-h-(--hit-min) rounded-(--radius-s) border px-4 py-2 text-sm font-medium transition-colors",
            copied
              ? "border-accent bg-accent-wash text-accent"
              : "border-line text-body hover:border-accent hover:text-accent"
          )}
        >
          {copied ? "Copied" : "Copy email"}
        </button>
        <span aria-live="polite" className="text-muted text-sm">
          {copied ? "Copied to clipboard." : ""}
        </span>
      </p>
    </div>
  );
}
