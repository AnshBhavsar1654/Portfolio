import { BookOpen, BriefcaseBusiness } from "lucide-react";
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
import { education, experience, type Experience } from "@/content/experience";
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

function WorkEntry({ e }: { e: Experience }) {
  return (
    <article className={styles.card}>
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <h3 className={styles.role}>
          {e.role}
          <span className={styles.organization}>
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
      <ul className={styles.highlights}>
        {e.highlights.map((b) => (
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
          {e.technologies
            .filter((name) => technologyIcons[name])
            .map((name) => (
              <li key={name}>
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
              </li>
            ))}
        </ul>
      ) : null}
    </article>
  );
}

export function ExperienceMarker({
  kind,
  startDate,
}: {
  kind: "work" | "education";
  startDate: string;
}) {
  return (
    <>
      <span className={styles.year} data-experience-year>
        {startDate.slice(0, 4)}
      </span>
      <span className={styles.node}>
        {kind === "work" ? (
          <BriefcaseBusiness aria-hidden="true" />
        ) : (
          <BookOpen aria-hidden="true" />
        )}
        <span className="sr-only">
          {kind === "work" ? "Work" : "Education"}
        </span>
      </span>
    </>
  );
}

export function ExperienceList() {
  const entries = [
    ...experience.map((item) => ({ kind: "work" as const, item })),
    ...education.map((item) => ({ kind: "education" as const, item })),
  ].sort((a, b) => b.item.startDate.localeCompare(a.item.startDate));

  return (
    <ExperienceTimeline>
      {entries.map((entry) => (
        <li
          key={`${entry.kind}-${entry.item.startDate}`}
          id={
            entry.kind === "education" && entry.item === education[0]
              ? "education"
              : undefined
          }
          className={styles.entry}
        >
          <ExperienceMarker
            kind={entry.kind}
            startDate={entry.item.startDate}
          />
          {entry.kind === "work" ? (
            <WorkEntry e={entry.item} />
          ) : (
            <article className={styles.card}>
              <div className={styles.educationHeader}>
                <h3 className={styles.degree}>
                  {entry.item.degree}
                  <span className={styles.school}>{entry.item.school}</span>
                </h3>
                <p className={styles.meta}>
                  <span>{entry.item.period}</span>
                  <span>{entry.item.location}</span>
                </p>
              </div>
              {entry.item.description ? (
                <p className={styles.description}>{entry.item.description}</p>
              ) : null}
              <ul className={styles.topics} aria-label="Areas of study">
                {entry.item.focus.map((focus) => (
                  <li key={focus} className={styles.topicTag}>
                    {focus}
                  </li>
                ))}
              </ul>
              <dl className={styles.scores}>
                {entry.item.scores.map((score) => (
                  <div key={score.label}>
                    <dt>{score.label}</dt>
                    <dd>{score.value}</dd>
                  </div>
                ))}
              </dl>
            </article>
          )}
        </li>
      ))}
    </ExperienceTimeline>
  );
}
