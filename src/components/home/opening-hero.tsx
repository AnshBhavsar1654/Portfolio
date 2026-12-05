import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { MapPin } from "@phosphor-icons/react/dist/ssr/MapPin";
import { ResumeTrigger } from "@/components/site/resume-dialog";
import { profile } from "@/content/profile";
import styles from "./home-presentation.module.css";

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
        <p className={styles.openingLocation}>
          <MapPin aria-hidden="true" weight="fill" />
          <span>{profile.location}</span>
        </p>

        <p className={styles.openingSummary}>{profile.heroSummaryLead}</p>

        <div className={styles.openingActions}>
          <a className={styles.openingPrimary} href="#work">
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
