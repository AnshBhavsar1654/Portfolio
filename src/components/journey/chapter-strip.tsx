"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import styles from "./journey-chapter.module.css";

export type ChapterStripItem = {
  slug: string;
  year: string;
  title: string;
  institution: string;
};

export function ChapterStrip({
  items,
  current,
}: {
  items: ChapterStripItem[];
  current: string;
}) {
  const list = useRef<HTMLOListElement>(null);

  // On narrow screens the strip scrolls sideways; start it at the current chapter.
  useEffect(() => {
    const element = list.current;
    const active = element?.querySelector<HTMLElement>("[aria-current]");
    if (!element || !active) return;
    element.scrollLeft =
      active.offsetLeft - (element.clientWidth - active.offsetWidth) / 2;
  }, [current]);

  return (
    <nav aria-label="Journey chapters" className={styles.strip}>
      <ol ref={list}>
        {items.map((item) => (
          <li key={item.slug}>
            <Link
              href={`/journey/${item.slug}`}
              aria-current={item.slug === current ? "page" : undefined}
              className={styles.stripLink}
            >
              <span className={styles.stripYear}>{item.year}</span>
              <span className={styles.stripTitle}>{item.title}</span>
              <span className={styles.stripOrg}>{item.institution}</span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
