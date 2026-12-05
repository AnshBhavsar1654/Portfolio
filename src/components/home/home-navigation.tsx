"use client";

import { EnvelopeSimple } from "@phosphor-icons/react/dist/ssr/EnvelopeSimple";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { BrandIcon, type BrandName } from "@/components/site/brand-icon";
import { CommandPaletteTrigger } from "@/components/site/command-palette";
import { LogoMark } from "@/components/site/logo-mark";
import { ResumeTrigger } from "@/components/site/resume-dialog";
import { profile } from "@/content/profile";
import styles from "./home-presentation.module.css";

const NAV_SOCIALS: {
  label: string;
  href: string;
  brand?: BrandName;
  external?: boolean;
}[] = [
  {
    label: "GitHub",
    href: profile.socials.github,
    brand: "github",
    external: true,
  },
  {
    label: "LinkedIn",
    href: profile.socials.linkedin,
    brand: "linkedin",
    external: true,
  },
  { label: "Email", href: `mailto:${profile.email}` },
];

const sections = [
  { id: "top", label: "Home" },
  { id: "about", label: "About" },
  { id: "journey", label: "Journey" },
  { id: "work", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "contact", label: "Contact" },
];

function activeFromPathname(pathname: string) {
  if (pathname.startsWith("/work")) return "work";
  if (pathname.startsWith("/journey")) return "journey";
  if (pathname.startsWith("/contact")) return "contact";
  return "";
}

export function HomeNavigation({ mode = "home" }: { mode?: "home" | "site" }) {
  const pathname = usePathname();
  const [scrollActive, setScrollActive] = useState("top");
  const [atTop, setAtTop] = useState(true);
  const panelId = useId();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const landmarks =
      mode === "home"
        ? sections.map(({ id }) => document.getElementById(id))
        : [];
    let frame = 0;
    const update = () => {
      frame = 0;
      setAtTop(window.scrollY <= 12);
      if (mode === "home") {
        const nearest = landmarks.findLast(
          (section) =>
            section && section.getBoundingClientRect().top <= innerHeight * 0.45
        );
        setScrollActive(nearest?.id ?? "top");
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    for (const section of landmarks) if (section) observer.observe(section);
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [mode]);

  const active = mode === "site" ? activeFromPathname(pathname) : scrollActive;

  const closeIndex = (event: MouseEvent<HTMLAnchorElement>) => {
    panel.current?.hidePopover();
    if (mode === "home" && event.detail === 0) {
      const section = document.getElementById(
        event.currentTarget.hash.slice(1)
      );
      section?.setAttribute("tabindex", "-1");
      section?.focus({ preventScroll: true });
    }
  };

  const sectionHref = (id: string) => {
    if (mode === "site") return id === "top" ? "/" : `/#${id}`;
    return `#${id}`;
  };

  const current = sections.find(({ id }) => id === active)?.label ?? "Home";

  return (
    <header className={styles.railHeader} data-at-top={atTop || undefined}>
      <nav className={styles.railNav} aria-label="Primary">
        {mode === "site" ? (
          <Link
            href="/"
            className={styles.railWordmark}
            aria-label={`${profile.name}, home`}
          >
            <LogoMark />
          </Link>
        ) : (
          <a
            href="#top"
            className={styles.railWordmark}
            aria-label={`${profile.name}, home`}
          >
            <LogoMark />
          </a>
        )}

        <div className={styles.railPill}>
          {sections.slice(1).map(({ id, label }) =>
            mode === "site" ? (
              <Link
                key={id}
                href={sectionHref(id)}
                className={styles.railLink}
                aria-current={id === active ? "location" : undefined}
              >
                {label.toLowerCase()}
              </Link>
            ) : (
              <a
                key={id}
                href={sectionHref(id)}
                className={styles.railLink}
                aria-current={id === active ? "location" : undefined}
              >
                {label.toLowerCase()}
              </a>
            )
          )}
        </div>

        <div className={styles.railActions}>
          {mode === "site" ? (
            <Link href="/#work" className={styles.mobileQuickLink}>
              projects
            </Link>
          ) : (
            <a href="#work" className={styles.mobileQuickLink}>
              projects
            </a>
          )}

          <button
            className={styles.mobileMenuButton}
            type="button"
            popoverTarget={panelId}
            aria-label={`Open navigation menu, current section ${current}`}
          >
            menu
          </button>

          <div className={styles.railSocials}>
            {NAV_SOCIALS.map(({ label, href, brand, external }) => (
              <a
                key={label}
                href={href}
                aria-label={label}
                title={label}
                className={styles.railSocialLink}
                {...(external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
              >
                {brand ? (
                  <BrandIcon name={brand} size={17} />
                ) : (
                  <EnvelopeSimple aria-hidden size={17} />
                )}
              </a>
            ))}
          </div>

          <CommandPaletteTrigger compact className={styles.railCommand} />

          <ResumeTrigger className={styles.railResume} aria-label="Open résumé">
            résumé
          </ResumeTrigger>
        </div>

        <div
          id={panelId}
          ref={panel}
          popover="auto"
          className={styles.railMenuPanel}
        >
          {sections.map(({ id, label }) =>
            mode === "site" ? (
              <Link
                key={id}
                href={sectionHref(id)}
                aria-current={id === active ? "location" : undefined}
                onClick={closeIndex}
              >
                {label.toLowerCase()}
              </Link>
            ) : (
              <a
                key={id}
                href={sectionHref(id)}
                aria-current={id === active ? "location" : undefined}
                onClick={closeIndex}
              >
                {label.toLowerCase()}
              </a>
            )
          )}
          <div className={styles.railMenuSocials}>
            {NAV_SOCIALS.map(({ label, href, brand, external }) => (
              <a
                key={label}
                href={href}
                aria-label={label}
                title={label}
                onClick={() => panel.current?.hidePopover()}
                {...(external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
              >
                {brand ? (
                  <BrandIcon name={brand} size={18} />
                ) : (
                  <EnvelopeSimple aria-hidden size={18} />
                )}
              </a>
            ))}
          </div>
        </div>
      </nav>
    </header>
  );
}
