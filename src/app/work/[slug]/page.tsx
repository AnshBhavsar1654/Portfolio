import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Horizon } from "@/components/site/horizon";
import { ProjectGallery } from "@/components/work/project-gallery";
import styles from "@/components/work/project-page.module.css";
import { projects, type Project } from "@/content/projects";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const p = projects.find((x) => x.slug === slug);
  return p ? { title: p.title, description: p.summary } : {};
}

const hostname = (url: string) => new URL(url).host;

function primaryLink(p: Project) {
  if (p.demo) return { label: "Open live demo", href: p.demo };
  if (p.site) return { label: "Visit project site", href: p.site };
  if (p.github) return { label: "View on GitHub", href: p.github };
  return null;
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.section} aria-labelledby={id}>
      <h2 id={id} className={styles.sectionTitle}>
        {title}
      </h2>
      {children}
    </section>
  );
}

function PagerLink({
  project,
  direction,
}: {
  project: Project;
  direction: "previous" | "next";
}) {
  return (
    <Link
      href={`/work/${project.slug}`}
      className={styles.pagerLink}
      data-direction={direction}
    >
      <span className={styles.pagerLabel}>
        {direction === "previous" && <ArrowLeft aria-hidden />}
        {direction === "previous" ? "Previous project" : "Next project"}
        {direction === "next" && <ArrowRight aria-hidden />}
      </span>
      <span className={styles.pagerTitle}>{project.title}</span>
      <span className={styles.pagerMeta}>{project.category}</span>
    </Link>
  );
}

export default async function Page({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const index = projects.findIndex((x) => x.slug === slug);
  const p = projects[index];
  if (!p) notFound();

  const primary = primaryLink(p);
  const secondary =
    p.github && primary?.href !== p.github
      ? { label: "Source on GitHub", href: p.github }
      : null;
  const previous = projects[index - 1];
  const next = projects[index + 1];

  return (
    <article className={styles.page}>
      <Horizon placement="sky" />
      <Link href="/work" className={styles.back}>
        <ArrowLeft aria-hidden /> All projects
      </Link>

      <div className={styles.top}>
        <header className={styles.hero}>
          <p className={styles.category}>{p.category}</p>
          <h1 className={styles.title}>{p.title}</h1>
          <p className={styles.question}>{p.question}</p>
          <p className={styles.summary}>{p.summary}</p>
          <div className={styles.actions}>
            {primary && (
              <a
                href={primary.href}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.buttonPrimary}
              >
                {primary.label}
                <ArrowUpRight aria-hidden />
              </a>
            )}
            {secondary && (
              <a
                href={secondary.href}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.buttonSecondary}
              >
                {secondary.label}
                <ArrowUpRight aria-hidden />
              </a>
            )}
          </div>
          <ul className={styles.stack} aria-label="Built with">
            {p.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        </header>

        <ProjectGallery
          items={p.gallery}
          address={primary ? hostname(primary.href) : undefined}
        />
      </div>

      <div className={styles.body}>
        <dl className={styles.margin}>
          {p.metrics.map((metric) => (
            <div key={metric.label} className={styles.marginNote}>
              <dd className={styles.marginValue}>{metric.value}</dd>
              <dt className={styles.marginLabel}>{metric.label}</dt>
            </div>
          ))}
        </dl>

        <div className={styles.main}>
          <Section id="how-it-works" title="How it works">
            <ol className={styles.steps}>
              {p.steps.map((step) => (
                <li key={step.title}>
                  <span className={styles.stepTitle}>{step.title}</span>
                  <span className={styles.stepNote}>{step.note}</span>
                </li>
              ))}
            </ol>
          </Section>

          <Section id="what-it-does" title="What it does">
            <ul className={styles.features}>
              {p.features.map((feature) => (
                <li key={feature.title}>
                  <h3 className={styles.featureTitle}>{feature.title}</h3>
                  <p className={styles.featureText}>{feature.text}</p>
                  {feature.metric && (
                    <p className={styles.featureMetric}>
                      <span className={styles.data}>
                        {feature.metric.value}
                      </span>{" "}
                      · {feature.metric.label}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </Section>

          {p.results && (
            <Section id="results" title="Results">
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      {p.results.columns.map((column) => (
                        <th key={column} scope="col">
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {p.results.rows.map(([label, ...values]) => (
                      <tr key={label}>
                        <th scope="row">{label}</th>
                        {values.map((value, i) => (
                          <td key={i}>{value}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {p.results.finding && (
                <aside className={styles.finding}>
                  <p className={styles.findingLabel}>The honest finding</p>
                  <p>{p.results.finding}</p>
                </aside>
              )}
            </Section>
          )}
        </div>
      </div>

      <nav aria-label="Projects" className={styles.pager}>
        {previous && <PagerLink project={previous} direction="previous" />}
        {next && <PagerLink project={next} direction="next" />}
      </nav>
      <Horizon placement="ground" />
    </article>
  );
}
