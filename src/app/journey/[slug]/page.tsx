import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ChapterStrip } from "@/components/journey/chapter-strip";
import styles from "@/components/journey/journey-chapter.module.css";
import { journey, type JourneyEntry } from "@/content/experience";
import { silhouette } from "@/lib/landscape/silhouette";
import {
  journeyAlongside,
  journeyChapter,
  journeyChapters,
  journeyDuration,
  journeyYear,
} from "@/lib/journey";

const chapterWords = [
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
];

const pad = (value: number) => String(value).padStart(2, "0");

export function generateStaticParams() {
  return journey.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/journey/[slug]">) {
  const { slug } = await params;
  const entry = journey.find((step) => step.slug === slug);
  return entry
    ? {
        title: `${entry.title} · ${entry.institution}`,
        description: entry.summary,
      }
    : {};
}

function ChapterBand({ entry }: { entry: JourneyEntry }) {
  const caption = entry.context ?? entry.summary;

  if (entry.kind === "education") {
    return (
      <figure className={`${styles.band} ${styles.bandPhoto}`}>
        <Image
          src={entry.image}
          alt={`${entry.institution} campus`}
          fill
          priority
          sizes="(max-width: 75rem) 100vw, 75rem"
        />
        <figcaption className={styles.caption}>{caption}</figcaption>
      </figure>
    );
  }

  return (
    <figure className={`${styles.band} ${styles.bandScene}`}>
      <svg
        viewBox={silhouette.bandViewBox}
        preserveAspectRatio="xMidYMid slice"
        className={styles.scene}
        aria-hidden="true"
      >
        <path className={styles.farRidge} d={silhouette.farRidge} />
        <path
          className={styles.rimEdge}
          d={silhouette.rimEdge}
          fill="none"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          className={styles.contour}
          d={silhouette.contour}
          fill="none"
          strokeWidth="1"
        />
        <path className={styles.nearRidge} d={silhouette.nearRidge} />
        <path className={styles.frontRidge} d={silhouette.frontRidge} />
      </svg>
      <div className={styles.media}>
        <Image src={entry.image} alt="" fill sizes="15rem" unoptimized />
      </div>
      <figcaption className={styles.caption}>{caption}</figcaption>
    </figure>
  );
}

function Section({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.section} aria-labelledby={id}>
      <h2 id={id} className={styles.sectionLabel}>
        {label}
      </h2>
      <div className={styles.sectionBody}>{children}</div>
    </section>
  );
}

function PagerLink({
  entry,
  label,
  direction,
}: {
  entry: JourneyEntry;
  label: string;
  direction: "previous" | "next";
}) {
  return (
    <Link
      href={`/journey/${entry.slug}`}
      className={styles.pagerLink}
      data-direction={direction}
    >
      <span className={styles.pagerLabel}>
        {direction === "previous" && <ArrowLeft aria-hidden />}
        {label}
        {direction === "next" && <ArrowRight aria-hidden />}
      </span>
      <span className={styles.pagerTitle}>{entry.title}</span>
      <span className={styles.pagerMeta}>
        {entry.institution} ·{" "}
        <span className={styles.data}>{entry.period}</span>
      </span>
    </Link>
  );
}

export default async function Page({ params }: PageProps<"/journey/[slug]">) {
  const { slug } = await params;
  const entry = journey.find((step) => step.slug === slug);
  if (!entry) notFound();

  const chapter = journeyChapter(entry);
  const alongside = journeyAlongside(entry);
  const [title, ...subtitle] = entry.title.split(", ");
  const chapterWord = chapterWords[chapter.number - 1] ?? pad(chapter.number);

  return (
    <article className={styles.chapter}>
      <Link href={`/#${entry.slug}`} className={styles.back}>
        <ArrowLeft aria-hidden /> Back to Journey
      </Link>

      <ChapterStrip
        current={entry.slug}
        items={journeyChapters.map((step) => ({
          slug: step.slug,
          year: journeyYear(step),
          title: step.title.split(", ")[0],
          institution: step.institution,
        }))}
      />

      <header className={styles.header}>
        <p className={styles.chapterLabel}>
          Chapter {chapterWord}
          <span className={styles.data}>
            {pad(chapter.number)} / {pad(chapter.total)}
          </span>
        </p>
        <div>
          <h1 className={styles.title}>
            {title}
            {subtitle.length > 0 && <em>{subtitle.join(", ")}</em>}
          </h1>
          <p className={styles.byline}>
            <span className={styles.bylineMuted}>
              {entry.kind === "work" ? "at" : "from"}
            </span>
            {entry.kind === "work" && entry.url ? (
              <a
                href={entry.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.org}
              >
                {entry.institution}
                <ArrowUpRight aria-hidden />
              </a>
            ) : (
              <span className={styles.org}>{entry.institution}</span>
            )}
            <span className={`${styles.bylineMuted} ${styles.data}`}>
              {entry.period}
            </span>
            <span className={`${styles.bylineMuted} ${styles.data}`}>
              {journeyDuration(entry)}
            </span>
            <span className={styles.bylineMuted}>{entry.location}</span>
          </p>
        </div>
      </header>

      <ChapterBand entry={entry} />

      <Section id="in-short" label="In short">
        <p className={styles.lead}>{entry.summary}</p>
        {entry.kind === "education" && entry.description && (
          <p className={styles.prose}>{entry.description}</p>
        )}
      </Section>

      {entry.kind === "work" ? (
        <>
          <Section id="what-i-built" label="What I built">
            <ol className={styles.details}>
              {entry.details.map((detail) => (
                <li key={detail.title} className={styles.detail}>
                  <div>
                    <h3 className={styles.detailTitle}>{detail.title}</h3>
                    <p className={styles.prose}>{detail.text}</p>
                  </div>
                  {detail.metric && (
                    <p className={styles.note}>
                      <span className={styles.noteValue}>
                        {detail.metric.value}
                      </span>
                      <span className={styles.noteLabel}>
                        {detail.metric.label}
                      </span>
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </Section>
          {entry.technologies?.length ? (
            <Section id="tools" label="Tools">
              <ul className={styles.tools}>
                {entry.technologies.map((tool) => (
                  <li key={tool}>{tool}</li>
                ))}
              </ul>
            </Section>
          ) : null}
        </>
      ) : (
        <>
          <Section id="results" label="Results">
            <dl className={styles.results}>
              {entry.scores.map(({ label, value }) => (
                <div key={label}>
                  <dd className={styles.resultValue}>{value}</dd>
                  <dt className={styles.noteLabel}>{label}</dt>
                </div>
              ))}
            </dl>
          </Section>
          <Section id="focus" label="Areas of focus">
            <ul className={styles.focus}>
              {entry.focus.map((focus) => (
                <li key={focus}>{focus}</li>
              ))}
            </ul>
          </Section>
        </>
      )}

      {alongside.length > 0 && (
        <Section id="alongside" label="Alongside">
          <ul className={styles.alongside}>
            {alongside.map((other) => (
              <li key={other.slug}>
                <Link
                  href={`/journey/${other.slug}`}
                  className={styles.alongsideLink}
                >
                  <span>
                    <span className={styles.alongsideTitle}>{other.title}</span>
                    <span className={styles.alongsideOrg}>
                      {other.institution}
                    </span>
                  </span>
                  <span className={`${styles.noteLabel} ${styles.data}`}>
                    {other.period}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <nav aria-label="Chapters" className={styles.pager}>
        {chapter.previous && (
          <PagerLink
            entry={chapter.previous}
            label="Previous chapter"
            direction="previous"
          />
        )}
        {chapter.next && (
          <PagerLink
            entry={chapter.next}
            label="Next chapter"
            direction="next"
          />
        )}
      </nav>
    </article>
  );
}
