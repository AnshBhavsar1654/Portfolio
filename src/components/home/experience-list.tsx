import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { MapPin } from "@phosphor-icons/react/dist/ssr/MapPin";
import {
  siElevenlabs,
  siFastapi,
  siGooglechat,
  siLangchain,
  siN8n,
  siNextdotjs,
  siPostgresql,
  siPosthog,
  siPython,
  siSelenium,
  siSupabase,
  siTypescript,
} from "simple-icons";
import { experience } from "@/content/experience";
import styles from "./experience-list.module.css";
import { ExperienceTimeline } from "./experience-timeline";

const technologyIcons: Record<string, string> = {
  "Next.js": siNextdotjs.path,
  TypeScript: siTypescript.path,
  FastAPI: siFastapi.path,
  Supabase: siSupabase.path,
  PostHog: siPosthog.path,
  n8n: siN8n.path,
  ElevenLabs: siElevenlabs.path,
  "Google Chat": siGooglechat.path,
  Python: siPython.path,
  Selenium: siSelenium.path,
  LangChain: siLangchain.path,
  PostgreSQL: siPostgresql.path,
};

const NUMBER = /((?<![A-Za-z])\d+(?:[.,]\d+)*\+?%?(?![A-Za-z]))/g;

function withNumbers(text: string) {
  return text.split(NUMBER).map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="text-strong font-semibold tabular-nums">
        {part}
      </strong>
    ) : (
      part
    )
  );
}

function Org({ org, url }: { org: string; url?: string }) {
  if (!url) return org;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="group/lnk hover:text-accent-hover inline-flex items-baseline gap-1 underline-offset-4 transition-colors duration-(--dur-base) hover:underline"
    >
      {org}
      <ArrowUpRight
        aria-hidden
        size={16}
        weight="bold"
        className="transition-transform duration-(--dur-base) group-hover/lnk:translate-x-0.5 group-hover/lnk:-translate-y-0.5"
      />
    </a>
  );
}

export function ExperienceList() {
  return (
    <ExperienceTimeline>
      {experience.map((e) => (
        <li key={`${e.org}-${e.role}`} className={styles.entry}>
          <article className={styles.card}>
            <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
              <h3 className="text-strong text-2xl leading-snug font-semibold tracking-tight md:text-3xl">
                {e.role}
                <span className="accent-serif text-accent mt-1.5 block">
                  <Org org={e.org} url={e.url} />
                </span>
              </h3>
              <p className="text-muted font-mono text-xs tabular-nums md:text-right">
                <span className="block">{e.period}</span>
                <span className="flex items-center gap-1.5 md:justify-end">
                  <MapPin aria-hidden size={12} weight="fill" />
                  {e.location}
                </span>
              </p>
            </div>
            <ul className="text-body mt-5 grid gap-3 text-(length:--text-body-m) leading-(--leading-body)">
              {e.bullets.map((b) => (
                <li
                  key={b}
                  className="before:bg-accent relative pl-5 before:absolute before:top-[0.7em] before:left-0 before:h-px before:w-3"
                >
                  {withNumbers(b)}
                </li>
              ))}
            </ul>
            {e.technologies?.length ? (
              <ul aria-label="Technologies" className={styles.technologies}>
                {e.technologies.map((name) => (
                  <li key={name}>
                    {technologyIcons[name] ? (
                      <span
                        className={styles.technology}
                        tabIndex={0}
                        role="img"
                        aria-label={name}
                        data-name={name}
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24">
                          <path d={technologyIcons[name]} />
                        </svg>
                      </span>
                    ) : (
                      <span className={styles.technologyName}>{name}</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : null}
            <ul className={styles.topics} aria-label="Areas of work">
              {e.tags
                .filter((tag) => !e.technologies?.includes(tag))
                .map((tag) => (
                  <li key={tag} className={styles.topicTag}>
                    {tag}
                  </li>
                ))}
            </ul>
          </article>
        </li>
      ))}
    </ExperienceTimeline>
  );
}
