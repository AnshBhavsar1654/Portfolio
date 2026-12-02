import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import Link from "next/link";
import { notFound } from "next/navigation";
import { journey } from "@/content/experience";
import { JourneyVisual } from "@/components/home/journey";
import styles from "@/components/home/journey.module.css";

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

export default async function Page({ params }: PageProps<"/journey/[slug]">) {
  const { slug } = await params;
  const entry = journey.find((step) => step.slug === slug);
  if (!entry) notFound();

  return (
    <article className={styles.detail}>
      <Link href={`/#${entry.slug}`} className={styles.link}>
        <ArrowLeft aria-hidden /> Back to Journey
      </Link>
      <header className={styles.detailHeader}>
        <div>
          <p className={styles.period}>
            {entry.period} · {entry.location}
          </p>
          <h1>{entry.title}</h1>
          <p className={styles.institution}>
            {entry.kind === "work" && entry.url ? (
              <a href={entry.url}>{entry.institution}</a>
            ) : (
              entry.institution
            )}
          </p>
          <p className={styles.summary}>{entry.summary}</p>
        </div>
        <JourneyVisual entry={entry} sizes="(max-width: 40rem) 80vw, 20rem" />
      </header>

      <div className={styles.detailBody}>
        {entry.kind === "work" ? (
          <>
            <h2>What I built</h2>
            <ul className={styles.points}>
              {entry.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
            {entry.technologies?.length ? (
              <>
                <h2>Technologies</h2>
                <p>{entry.technologies.join(", ")}</p>
              </>
            ) : null}
          </>
        ) : (
          <>
            {entry.description && <p>{entry.description}</p>}
            <h2>Areas of focus</h2>
            <ul className={styles.points}>
              {entry.focus.map((focus) => (
                <li key={focus}>{focus}</li>
              ))}
            </ul>
            <h2>Academic results</h2>
            <dl className={styles.results}>
              {entry.scores.map(({ label, value }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </div>
    </article>
  );
}
