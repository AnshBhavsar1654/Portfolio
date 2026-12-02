import { ArrowUp } from "@phosphor-icons/react/dist/ssr/ArrowUp";
import { profile } from "@/content/profile";

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-line bg-bg relative z-10 overflow-hidden border-t">
      <div className="mx-auto w-full max-w-[1200px] px-4 pt-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <p className="text-muted text-sm">
            <span className="text-strong font-medium">{profile.name}</span>
            <span className="ml-3">&copy; {year} All rights reserved.</span>
          </p>
          <nav
            aria-label="Footer"
            className="flex flex-wrap gap-x-6 gap-y-2 text-sm"
          >
            <a
              className="text-body hover:text-strong group inline-flex min-h-(--hit-min) items-center gap-1.5 transition-colors"
              href="#top"
            >
              <ArrowUp
                aria-hidden
                size={16}
                className="text-accent transition-transform duration-(--dur-base) ease-(--ease-base) group-hover:-translate-y-0.5"
              />
              Back to top
            </a>
          </nav>
        </div>
      </div>
      <p
        aria-hidden
        className="accent-serif text-strong/10 -mb-[0.18em] pt-8 text-center text-[clamp(4rem,17vw,16rem)] leading-[0.85] whitespace-nowrap select-none"
      >
        {profile.name}
      </p>
    </footer>
  );
}
