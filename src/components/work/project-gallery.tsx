"use client";

import Image from "next/image";
import { useState } from "react";
import type { Project } from "@/content/projects";
import styles from "./project-page.module.css";

export function ProjectGallery({
  items,
  address,
}: {
  items: Project["gallery"];
  address?: string;
}) {
  const [active, setActive] = useState(0);
  const current = items[active];
  if (!current) return null;

  return (
    <figure className={styles.gallery}>
      <div className={styles.frame}>
        <div className={styles.frameBar} aria-hidden="true">
          <span />
          <span />
          <span />
          {address && <span className={styles.frameAddress}>{address}</span>}
        </div>
        <div className={styles.screen}>
          {items.map((item, index) => (
            <Image
              key={item.src}
              src={item.src}
              alt={item.alt}
              fill
              priority={index === 0}
              sizes="(max-width: 64rem) 100vw, 42rem"
              data-active={index === active || undefined}
              aria-hidden={index === active ? undefined : true}
            />
          ))}
        </div>
      </div>
      <div className={styles.galleryFoot}>
        <figcaption className={styles.caption} aria-live="polite">
          <span className={styles.figureLabel}>Figure {active + 1}</span>
          {current.caption}
        </figcaption>
        {items.length > 1 && (
          <div className={styles.thumbs} role="group" aria-label="Screens">
            {items.map((item, index) => (
              <button
                key={item.src}
                type="button"
                className={styles.thumb}
                aria-pressed={index === active}
                aria-label={`Show figure ${index + 1}`}
                onClick={() => setActive(index)}
              >
                <Image src={item.src} alt="" fill sizes="8rem" />
              </button>
            ))}
          </div>
        )}
      </div>
    </figure>
  );
}
