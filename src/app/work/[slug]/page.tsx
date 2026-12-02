import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Section } from "@/components/site/section";
import { projects } from "@/content/projects";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = projects.find((x) => x.slug === slug);
  return p ? { title: p.title, description: p.summary } : {};
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = projects.find((x) => x.slug === slug);
  if (!p) notFound();

  const links = [
    p.demo && { label: "Live demo", href: p.demo },
    p.site && { label: "Project website", href: p.site },
    p.github && { label: "Source on GitHub", href: p.github },
  ].filter(Boolean) as { label: string; href: string }[];

  return (
    <Section first className="pt-28 md:pt-36">
      <Link
        href="/work"
        className="text-accent hover:text-accent-hover inline-flex min-h-(--hit-min) items-center gap-2 font-semibold underline-offset-4 transition-colors hover:underline"
      >
        <ArrowLeft aria-hidden size={16} /> All projects
      </Link>
      <h1 className="font-display text-strong mt-5 max-w-[20ch] text-[length:var(--text-display-l)] leading-(--leading-display) font-[450] tracking-(--tracking-heading) text-balance">
        {p.title}
      </h1>
      <p className="text-body mt-4 max-w-[59ch] text-base leading-(--leading-body)">
        {p.summary}
      </p>

      <dl className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-3">
        {p.metrics.map((m) => (
          <div key={m.label} className="border-line border-t pt-4">
            <dd className="text-strong font-mono text-xl font-medium tracking-(--tracking-tight) break-words tabular-nums md:text-2xl">
              {m.value}
            </dd>
            <dt className="text-muted mt-1.5 font-mono text-xs">{m.label}</dt>
          </div>
        ))}
      </dl>

      <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-7">
          <h2 className="font-display text-strong text-[length:var(--text-title-m)] leading-(--leading-tight) font-medium tracking-(--tracking-tight)">
            Highlights
          </h2>
          <ul className="divide-line mt-4 divide-y">
            {p.highlights.map((h) => (
              <li
                key={h}
                className="text-body py-3.5 text-base leading-(--leading-body) first:pt-0"
              >
                {h}
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-5">
          <h2 className="font-display text-strong text-[length:var(--text-title-m)] leading-(--leading-tight) font-medium tracking-(--tracking-tight)">
            Built with
          </h2>
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {p.tags.map((t) => (
              <li
                key={t}
                className="border-line bg-surface-2 text-muted rounded-(--radius-s) border px-2.5 py-1 font-mono text-xs"
              >
                {t}
              </li>
            ))}
          </ul>
          {links.length > 0 ? (
            <ul className="mt-10 space-y-1">
              {links.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-body hover:text-accent group border-line flex min-h-(--hit-min) items-center justify-between border-b py-3 text-sm font-medium transition-colors"
                  >
                    {l.label}
                    <ArrowUpRight
                      aria-hidden
                      size={16}
                      className="text-muted group-hover:text-accent transition-transform duration-(--dur-base) group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </Section>
  );
}
