import { ArrowDown } from "@phosphor-icons/react/dist/ssr/ArrowDown";
import { LocalTime } from "@/components/site/local-time";
import { experience } from "@/content/experience";
import { profile } from "@/content/profile";
import styles from "./home-presentation.module.css";

const [firstName, ...surnameParts] = profile.name.split(" ");
const current = experience.find(({ period }) => /present/i.test(period));

// The opening is a captioned view: the name sits in the sky above the summit,
// and a plate along the lake edge carries the facts, like a gallery label.
export function OpeningHero() {
  return (
    <section id="top" className={styles.opening} aria-labelledby="opening-name">
      <h1 id="opening-name" className={styles.openingName}>
        <span>{firstName}</span> <span>{surnameParts.join(" ")}</span>
      </h1>
      <div className={styles.plate}>
        <p className={styles.plateRole}>
          <span>{profile.positioning}</span>
          <span className={styles.plateMeta}>{profile.location}</span>
        </p>
        <a className={styles.openingLink} href="#work">
          View projects <ArrowDown aria-hidden />
        </a>
        <p className={styles.plateNow}>
          {current ? (
            <span>
              {current.role}, {current.org}
            </span>
          ) : null}
          <span className={styles.plateMeta}>
            <LocalTime timeZone={profile.timezone} seconds={false} /> local time
          </span>
        </p>
      </div>
    </section>
  );
}
