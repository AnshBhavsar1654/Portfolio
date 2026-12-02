import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { ResumeTrigger } from "@/components/site/resume-dialog";
import { experience } from "@/content/experience";
import { profile } from "@/content/profile";
import styles from "./home-presentation.module.css";

const current = experience.find(({ period }) => /present/i.test(period));

export function OpeningHero() {
  return (
    <section id="top" className={styles.opening} aria-labelledby="opening-name">
      <div className={styles.openingContent}>
        <h1 id="opening-name" className={styles.openingPerson}>
          {profile.name}
        </h1>
        <p className={styles.openingHeadline}>
          {profile.heroHeadline.join(" ")}
        </p>
        {current && (
          <p className={styles.openingRole}>
            {current.role}, {current.org}
          </p>
        )}

        <p className={styles.openingSummary}>
          {profile.heroSummaryLead} —{" "}
          <span className={styles.summaryPrefix}>built in </span>
          {profile.location}.
        </p>

        <div className={styles.openingActions}>
          <a className={styles.bracketCta} href="#work">
            <span>Explore projects</span>
            <ArrowRight aria-hidden="true" />
          </a>

          <ResumeTrigger className={styles.openingResume}>
            <span>Read résumé</span>
            <ArrowUpRight aria-hidden="true" />
          </ResumeTrigger>

          <div id="scenery-hero-slot" className={styles.heroScenerySlot} />
        </div>
      </div>
    </section>
  );
}
