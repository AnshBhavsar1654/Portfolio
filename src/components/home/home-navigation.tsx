"use client";

import { FileText } from "@phosphor-icons/react/dist/ssr/FileText";
import { List } from "@phosphor-icons/react/dist/ssr/List";
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { CommandPaletteTrigger } from "@/components/site/command-palette";
import { LogoMark } from "@/components/site/logo-mark";
import { ResumeTrigger } from "@/components/site/resume-dialog";
import { profile } from "@/content/profile";
import styles from "./home-presentation.module.css";

const sections = [
  { id: "top", label: "Home" },
  { id: "about", label: "About" },
  { id: "journey", label: "Journey" },
  { id: "work", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "contact", label: "Contact" },
];

export function HomeNavigation({
  treatment = "rail",
  scenerySlotId = "scenery-nav-slot",
}: {
  treatment?: "rail" | "index" | "masthead";
  scenerySlotId?: string;
}) {
  const [active, setActive] = useState("top");
  const [atTop, setAtTop] = useState(true);
  const panelId = useId();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const landmarks = sections.map(({ id }) => document.getElementById(id));
    let frame = 0;
    const update = () => {
      frame = 0;
      setAtTop(window.scrollY <= 12);
      const nearest = landmarks.findLast(
        (section) =>
          section && section.getBoundingClientRect().top <= innerHeight * 0.45
      );
      setActive(nearest?.id ?? "top");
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
  }, []);

  const closeIndex = (event: MouseEvent<HTMLAnchorElement>) => {
    panel.current?.hidePopover();
    if (event.detail === 0) {
      const section = document.getElementById(
        event.currentTarget.hash.slice(1)
      );
      section?.setAttribute("tabindex", "-1");
      section?.focus({ preventScroll: true });
    }
  };

  const current = sections.find(({ id }) => id === active)?.label ?? "Home";

  if (treatment === "rail") {
    return (
      <header
        className={styles.railHeader}
        data-navigation="rail"
        data-at-top={atTop || undefined}
      >
        <nav className={styles.railNav} aria-label="Primary">
          <a
            href="#top"
            className={styles.railWordmark}
            aria-label={`${profile.name}, home`}
          >
            <LogoMark />
          </a>

          <div className={styles.railPill}>
            {sections.slice(1).map(({ id, label }) => (
              <a
                key={id}
                href={`#${id}`}
                className={styles.railLink}
                aria-current={id === active ? "location" : undefined}
              >
                {label.toLowerCase()}
              </a>
            ))}
          </div>

          <div className={styles.railActions}>
            <a href="#work" className={styles.mobileQuickLink}>
              projects
            </a>

            <button
              className={styles.mobileMenuButton}
              type="button"
              popoverTarget={panelId}
              aria-label={`Open navigation menu, current section ${current}`}
            >
              menu
            </button>

            <CommandPaletteTrigger compact className={styles.railCommand} />

            <ResumeTrigger
              className={styles.railResume}
              aria-label="Open résumé"
            >
              résumé
            </ResumeTrigger>
          </div>

          <div
            id={panelId}
            ref={panel}
            popover="auto"
            className={styles.railMenuPanel}
          >
            {sections.map(({ id, label }) => (
              <a
                key={id}
                href={`#${id}`}
                aria-current={id === active ? "location" : undefined}
                onClick={closeIndex}
              >
                {label.toLowerCase()}
              </a>
            ))}
          </div>
        </nav>
      </header>
    );
  }

  const masthead = treatment === "masthead";
  return (
    <header
      className={styles.header}
      data-navigation={treatment}
      data-at-top={atTop || undefined}
    >
      <nav className={styles.nav} aria-label="Primary">
        <a
          href="#top"
          className={styles.wordmark}
          aria-label={`${profile.name}, home`}
        >
          <LogoMark />
        </a>
        {masthead ? (
          <div className={styles.links}>
            {sections.slice(1).map(({ id, label }) => (
              <a
                key={id}
                href={`#${id}`}
                aria-current={id === active ? "location" : undefined}
              >
                {label}
              </a>
            ))}
          </div>
        ) : (
          <>
            <button
              className={styles.indexButton}
              type="button"
              popoverTarget={panelId}
              aria-label={`Section index, current section ${current}`}
            >
              <List aria-hidden /> <span>{atTop ? "Index" : current}</span>
            </button>
            <div
              id={panelId}
              ref={panel}
              popover="auto"
              className={styles.indexPanel}
            >
              {sections.map(({ id, label }) => (
                <a
                  key={id}
                  href={`#${id}`}
                  aria-current={id === active ? "location" : undefined}
                  onClick={closeIndex}
                >
                  {label}
                </a>
              ))}
            </div>
          </>
        )}
        <div className={styles.utilities}>
          <div id={scenerySlotId} className={styles.scenerySlot} />
          <CommandPaletteTrigger compact className={styles.command} />
          <ResumeTrigger className={styles.navResume} aria-label="Open résumé">
            <FileText aria-hidden />
            <span>Résumé</span>
          </ResumeTrigger>
        </div>
      </nav>
    </header>
  );
}
