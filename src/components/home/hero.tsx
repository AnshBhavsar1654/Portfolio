import { ArrowDownRight } from "@phosphor-icons/react/dist/ssr/ArrowDownRight";
import { ResumeTrigger } from "@/components/site/resume-dialog";
import { profile } from "@/content/profile";
import styles from "./home-presentation.module.css";

export function Hero({
  treatment = "editorial",
}: {
  treatment?: "editorial" | "landscape" | "notebook";
}) {
  const [givenName, ...surname] = profile.name.split(" ");
  return (
    <section
      id="top"
      className={styles.hero}
      data-hero={treatment}
      aria-labelledby="hero-name"
    >
      <div className={styles.frame}>
        <div className={styles.title}>
          <h1 id="hero-name">
            {givenName} <span>{surname.join(" ")}</span>
          </h1>
        </div>
        <div className={styles.caption}>
          <p className={styles.positioning}>{profile.positioning}</p>
          <p className={styles.location}>{profile.location}</p>
          <p className={styles.bio}>{profile.heroBio}</p>
          <div className={styles.actions}>
            <a href="#work" className={styles.work}>
              See my projects <ArrowDownRight aria-hidden />
            </a>
            <ResumeTrigger>Résumé</ResumeTrigger>
          </div>
        </div>
      </div>
    </section>
  );
}
