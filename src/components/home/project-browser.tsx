import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { siteName } from "@/components/site/browser-frame";
import styles from "./editorial-sections.module.css";

// Browser window for a project: the live site renders as a scaled-down,
// non-interactive page and the open tab links to the real thing.
export function ProjectBrowser({
  href,
  embedSrc,
  title,
}: {
  href: string;
  embedSrc?: string;
  title: string;
}) {
  return (
    <figure className={styles.browser}>
      <div className={styles.browserBar}>
        <span aria-hidden className={styles.browserDots}>
          <span />
          <span />
          <span />
        </span>
        <a className={styles.browserTab} href={href}>
          <span>{siteName(href)}</span>
          <ArrowUpRight aria-hidden />
          <span className="sr-only"> (opens {title} live site)</span>
        </a>
      </div>
      <div className={styles.browserScreen}>
        <iframe
          src={embedSrc ?? href}
          title={`${title} live preview`}
          sandbox="allow-scripts allow-same-origin"
          loading="lazy"
          tabIndex={-1}
        />
      </div>
    </figure>
  );
}
