import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { BrowserFrame, siteName } from "@/components/site/browser-frame";
import styles from "./editorial-sections.module.css";

// Safari browser window for a selected project: renders the live site in a
// scaled desktop viewport and opens the live app when clicked.
export function ProjectBrowser({
  href,
  embedSrc,
  title,
}: {
  href: string;
  embedSrc?: string;
  title: string;
}) {
  const host = siteName(href);

  return (
    <figure className={styles.browser}>
      <BrowserFrame
        url={host}
        href={href}
        linkLabel={`Open ${title} live site (${host})`}
        viewportClassName={styles.browserScreen}
        rightSlot={
          <ArrowUpRight
            aria-hidden
            size={14}
            weight="bold"
            className={styles.browserLaunchIcon}
          />
        }
      >
        <span aria-hidden className={styles.browserBackdrop}>
          {host}
        </span>
        <iframe
          src={embedSrc ?? href}
          title={`${title} live preview`}
          sandbox="allow-scripts allow-same-origin"
          loading="lazy"
          tabIndex={-1}
        />
        <span aria-hidden className={styles.browserHint}>
          <span>Open live site</span>
          <ArrowUpRight size={12} weight="bold" />
        </span>
      </BrowserFrame>
    </figure>
  );
}
