import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import Image from "next/image";
import Link from "next/link";
import { ExperienceMarker } from "@/components/home/experience-marker";
import timeline from "@/components/home/experience-list.module.css";
import { ExperienceTimeline } from "@/components/home/experience-timeline";
import { journey, type JourneyEntry } from "@/content/experience";
import styles from "./journey.module.css";

export function JourneyVisual({
  entry,
  sizes = "(max-width: 40rem) 45vw, (max-width: 64rem) 25vw, 20rem",
}: {
  entry: JourneyEntry;
  sizes?: string;
}) {
  const campus = entry.kind === "education";

  return (
    <div className={campus ? styles.campus : styles.logo}>
      <Image
        src={entry.image}
        alt={campus ? `${entry.institution} campus` : ""}
        fill
        sizes={sizes}
        unoptimized={!campus}
      />
    </div>
  );
}

export function JourneyOverview() {
  return (
    <div className={styles.timelineArea}>
      <ExperienceTimeline>
        {journey.map((entry) => (
          <li
            key={entry.slug}
            id={entry.slug}
            className={`${timeline.entry} ${styles.entry}`}
          >
            {entry.kind === "education" && entry.educationStart && (
              <span id="education" className={styles.anchor} />
            )}
            <ExperienceMarker kind={entry.kind} />
            <article className={timeline.card}>
              <div className={styles.cardHeader}>
                <p className={timeline.meta}>
                  {entry.period} &middot; {entry.location}
                </p>
                <JourneyVisual entry={entry} sizes="6rem" />
              </div>
              <h3 className={timeline.role}>{entry.title}</h3>
              <p className={timeline.organization}>{entry.institution}</p>
              <p className={styles.summary}>{entry.summary}</p>
              <Link
                className={styles.link}
                href={`/journey/${entry.slug}`}
                aria-label={`View details for ${entry.title} at ${entry.institution}`}
              >
                View details <ArrowRight aria-hidden />
              </Link>
            </article>
          </li>
        ))}
      </ExperienceTimeline>
    </div>
  );
}
