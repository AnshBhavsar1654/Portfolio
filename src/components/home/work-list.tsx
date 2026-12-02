import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { GithubLogo } from "@phosphor-icons/react/dist/ssr/GithubLogo";
import Image from "next/image";
import Link from "next/link";
import { BrowserFrame, siteName } from "@/components/site/browser-frame";
import { projects, type Project } from "@/content/projects";

// The stretched title link opens the project details. Preview and resource
// links sit above it so each still has its own target.

const resourceLink =
  "text-body hover:text-strong relative z-10 inline-flex min-h-(--hit-min) items-center gap-1.5 text-sm whitespace-nowrap underline-offset-4 transition-colors duration-(--dur-fast) hover:underline";

function ProjectCard({ p }: { p: Project }) {
  const previewHref = p.demo ?? p.site;

  return (
    <article className="group/card bg-surface border-line hover:border-rule relative flex h-full flex-col overflow-hidden rounded-(--radius-m) border transition-colors duration-(--dur-fast)">
      <div className="aspect-[1203/753]">
        <BrowserFrame
          variant="embedded"
          url={siteName(previewHref ?? p.github ?? p.title)}
          rightSlot={
            previewHref ? (
              <ArrowUpRight
                aria-hidden
                size={13}
                weight="bold"
                className="text-muted group-hover/browser:text-accent transition-transform duration-(--dur-fast) group-hover/browser:translate-x-0.5 group-hover/browser:-translate-y-0.5"
              />
            ) : undefined
          }
        >
          {previewHref ? (
            <a
              href={previewHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${p.title} live preview (opens in new tab)`}
              className="relative z-10 block h-full w-full"
            >
              {/* Rendered at a desktop viewport, scaled into the pane. */}
              <iframe
                src={p.embedSrc ?? previewHref}
                title={`${p.title} live preview`}
                loading="lazy"
                sandbox="allow-scripts allow-same-origin"
                scrolling="no"
                className="pointer-events-none absolute top-0 left-0 origin-top-left border-0"
                style={{
                  width: "1440px",
                  height: "900px",
                  transform: "scale(calc(100cqw / 1440px))",
                }}
              />
            </a>
          ) : (
            <Image
              src={p.image}
              alt={`${p.title} screenshot`}
              width={1200}
              height={750}
              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 400px"
              className="h-full w-full object-cover object-top"
            />
          )}
        </BrowserFrame>
      </div>

      <div className="flex flex-1 flex-col p-5 md:p-6">
        <h3 className="font-display text-strong text-xl leading-(--leading-tight) font-medium tracking-(--tracking-tight) md:text-[length:var(--text-title-m)]">
          <Link
            href={`/work/${p.slug}`}
            className="after:absolute after:inset-0 after:content-['']"
          >
            {p.title}
          </Link>
        </h3>
        <p className="text-body mt-2.5 line-clamp-3 text-sm leading-(--leading-body)">
          {p.summary}
        </p>
        <p className="text-muted mt-3 font-mono text-[length:var(--text-caption-s)]">
          {p.tags.join(" · ")}
        </p>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-4">
          <span
            aria-hidden
            className="text-accent group-hover/card:text-accent-hover inline-flex min-h-(--hit-min) items-center gap-1.5 text-sm font-semibold underline-offset-4 group-hover/card:underline"
          >
            View details
            <ArrowRight aria-hidden size={15} />
          </span>
          <div className="flex flex-wrap items-center gap-4">
            {p.github ? (
              <a
                href={p.github}
                target="_blank"
                rel="noopener noreferrer"
                className={resourceLink}
              >
                <GithubLogo aria-hidden size={15} />
                GitHub
              </a>
            ) : null}
            {p.demo ? (
              <a
                href={p.demo}
                target="_blank"
                rel="noopener noreferrer"
                className={resourceLink}
              >
                Live demo
                <ArrowUpRight aria-hidden size={14} />
              </a>
            ) : null}
            {p.site ? (
              <a
                href={p.site}
                target="_blank"
                rel="noopener noreferrer"
                className={resourceLink}
              >
                Website
                <ArrowUpRight aria-hidden size={14} />
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}

export function WorkList({
  limit,
  items,
}: {
  limit?: number;
  items?: Project[];
}) {
  const list =
    items ??
    (limit ? projects.filter((p) => p.featured).slice(0, limit) : projects);

  return (
    <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {list.map((p) => (
        <li key={p.slug} className="min-w-0">
          <ProjectCard p={p} />
        </li>
      ))}
    </ul>
  );
}
