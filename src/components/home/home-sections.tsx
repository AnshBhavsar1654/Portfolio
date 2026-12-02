import type { ReactNode } from "react";
import { About } from "./about";
import { BackdropStage } from "@/components/site/backdrop-stage";
import { ContactBlock } from "./contact-block";
import { QuoteInterlude, TechnicalToolkit } from "./editorial-sections";
import editorial from "./editorial-sections.module.css";
import styles from "./home-sections.module.css";
import { JourneyOverview } from "./journey";
import { SelectedWork } from "./selected-work";

function Chapter({
  id,
  title,
  className,
  children,
}: {
  id: string;
  title?: string;
  className: string;
  children: ReactNode;
}) {
  const label = title ? `${id}-heading` : undefined;
  return (
    <section
      id={id}
      className={`${styles.chapter} ${className}`}
      aria-labelledby={label}
    >
      <div className={styles.frame}>
        {title && (
          <h2 id={label} className={styles.heading}>
            {title}
          </h2>
        )}
        {children}
      </div>
    </section>
  );
}

export function HomeSections() {
  return (
    <>
      <BackdropStage />
      <Chapter id="about" className={styles.about}>
        <About />
      </Chapter>
      <Chapter id="journey" title="Journey" className={styles.journey}>
        <span id="experience" />
        <JourneyOverview />
      </Chapter>
      <Chapter id="work" title="Selected work" className={editorial.work}>
        <SelectedWork />
      </Chapter>
      <Chapter
        id="skills"
        title="Technical toolkit"
        className={editorial.toolkit}
      >
        <TechnicalToolkit />
      </Chapter>
      <Chapter id="quote" className={editorial.interlude}>
        <QuoteInterlude />
      </Chapter>
      <Chapter id="contact" title="Let’s connect" className={editorial.closing}>
        <ContactBlock />
      </Chapter>
    </>
  );
}
