import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { GithubLogo } from "@phosphor-icons/react/dist/ssr/GithubLogo";
import Link from "next/link";
import { selectedProjects } from "@/content/selected-work";
import { ProjectBrowser } from "./project-browser";
import styles from "./editorial-sections.module.css";

type SelectedProject = (typeof selectedProjects)[number];

function ProjectContent({ project }: { project: SelectedProject }) {
  const url = project.demo ?? project.site;

  return (
    <>
      <div className={styles.projectBody}>
        <p className={styles.projectSummary}>{project.summary}</p>
        <dl className={styles.metrics}>
          {project.metrics.map(({ value, label }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className={styles.resourceLinks}>
          <Link
            href={`/work/${project.slug}`}
            aria-label={`Project details for ${project.title}`}
          >
            Project details <ArrowRight aria-hidden />
          </Link>
          {project.github && (
            <a href={project.github}>
              <GithubLogo aria-hidden />
              Source code<span className="sr-only"> for {project.title}</span>
            </a>
          )}
          {url && (
            <a href={url}>
              {project.demo ? "Open live app" : "Visit project site"}
              <ArrowUpRight aria-hidden />
              <span className="sr-only"> for {project.title}</span>
            </a>
          )}
        </div>
      </div>
      {url && (
        <ProjectBrowser
          href={url}
          embedSrc={project.embedSrc}
          title={project.title}
        />
      )}
    </>
  );
}

export function SelectedWork() {
  const featured = selectedProjects.find(
    (project) => project.slug === "en-gu-transformer"
  );
  const order = featured
    ? [featured, ...selectedProjects.filter((project) => project !== featured)]
    : selectedProjects;

  return (
    <>
      <div className={styles.projectList}>
        {order.map((project) => (
          <article
            className={styles.projectGrid}
            key={project.slug}
            id={`project-${project.slug}`}
            data-feature={project === featured || undefined}
          >
            <header className={styles.projectHeading}>
              <h3>{project.title}</h3>
              <p>{project.category}</p>
            </header>
            <ProjectContent project={project} />
          </article>
        ))}
      </div>
      <Link className={styles.archive} href="/work">
        All projects <ArrowRight aria-hidden />
      </Link>
    </>
  );
}
