"use client";

import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { Briefcase } from "@phosphor-icons/react/dist/ssr/Briefcase";
import { Check } from "@phosphor-icons/react/dist/ssr/Check";
import { Command } from "@phosphor-icons/react/dist/ssr/Command";
import { Compass } from "@phosphor-icons/react/dist/ssr/Compass";
import { Copy } from "@phosphor-icons/react/dist/ssr/Copy";
import { DownloadSimple } from "@phosphor-icons/react/dist/ssr/DownloadSimple";
import { Envelope } from "@phosphor-icons/react/dist/ssr/Envelope";
import { FilePdf } from "@phosphor-icons/react/dist/ssr/FilePdf";
import { Folder } from "@phosphor-icons/react/dist/ssr/Folder";
import { GraduationCap } from "@phosphor-icons/react/dist/ssr/GraduationCap";
import { House } from "@phosphor-icons/react/dist/ssr/House";
import { MagnifyingGlass } from "@phosphor-icons/react/dist/ssr/MagnifyingGlass";
import { User } from "@phosphor-icons/react/dist/ssr/User";
import { Wrench } from "@phosphor-icons/react/dist/ssr/Wrench";
import { X } from "@phosphor-icons/react/dist/ssr/X";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { BrandIcon } from "@/components/site/brand-icon";
import { useResumeDialog } from "@/components/site/resume-dialog";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { cn } from "@/lib/cn";

type PaletteContextType = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
  isMac: boolean;
};

const CommandPaletteContext = createContext<PaletteContextType | null>(null);

export function useCommandPalette() {
  const ctx = useContext(CommandPaletteContext);
  if (!ctx) {
    throw new Error(
      "useCommandPalette must be used within a CommandPaletteProvider"
    );
  }
  return ctx;
}

type PaletteItem = {
  id: string;
  section: string;
  title: string;
  subtitle?: string;
  keywords?: string[];
  icon: ReactNode;
  badge?: string;
  onSelect: () => void;
  external?: boolean;
};

const subscribeNoop = () => () => {};

function useIsMac() {
  return useSyncExternalStore(
    subscribeNoop,
    () => /(Mac|iPhone|iPod|iPad)/i.test(navigator.userAgent),
    () => false
  );
}

export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const isMac = useIsMac();

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);

  // Global keydown listeners for Cmd+K / Ctrl+K and '/'
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggle();
        return;
      }

      if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        close();
        return;
      }

      // Open on '/' if user is not in an editable field
      if (e.key === "/" && !isOpen) {
        const active = document.activeElement;
        const isInput =
          active instanceof HTMLInputElement ||
          active instanceof HTMLTextAreaElement ||
          active instanceof HTMLSelectElement ||
          active?.hasAttribute("contenteditable");

        if (!isInput) {
          e.preventDefault();
          open();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, open, close, toggle]);

  const value = useMemo(
    () => ({ isOpen, open, close, toggle, isMac }),
    [isOpen, open, close, toggle, isMac]
  );

  return (
    <CommandPaletteContext.Provider value={value}>
      {children}
      <AnimatePresence>
        {isOpen ? (
          <CommandPaletteModal
            key="command-palette-modal"
            onClose={close}
            isMac={isMac}
          />
        ) : null}
      </AnimatePresence>
    </CommandPaletteContext.Provider>
  );
}

function CommandPaletteModal({
  onClose,
  isMac,
}: {
  onClose: () => void;
  isMac: boolean;
}) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const resume = useResumeDialog();

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 2200);
  }, []);

  // Autofocus input on mount
  useEffect(() => {
    const handle = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(handle);
  }, []);

  const navigateTo = useCallback(
    (path: string) => {
      onClose();
      if (path.startsWith("#")) {
        const target = document.querySelector(path);
        if (target) {
          target.scrollIntoView({ behavior: "smooth" });
          return;
        }
      }
      router.push(path);
    },
    [onClose, router]
  );

  const copyText = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(`${label} copied to clipboard!`);
      } catch {
        showToast(`Failed to copy ${label}`);
      }
    },
    [showToast]
  );

  // 6 Structured Sections for the Command Palette:
  // 1. Navigation (Sections)
  // 2. Projects (Portfolio work)
  // 3. Actions & Clipboard
  // 4. Social & Code
  // 5. Contact & Connect
  // 6. Quick Utilities
  const allItems: PaletteItem[] = useMemo(() => {
    return [
      // Section 1: Navigation
      {
        id: "nav-home",
        section: "Navigation",
        title: "Home",
        subtitle: "Jump to portfolio top & mountain backdrop",
        keywords: ["hero", "top", "intro"],
        icon: <House size={16} />,
        onSelect: () => navigateTo("/"),
      },
      {
        id: "nav-about",
        section: "Navigation",
        title: "About",
        subtitle: "Bio, background, interests, and football live tracker",
        keywords: ["bio", "barcelona", "cricket", "passions"],
        icon: <User size={16} />,
        onSelect: () => navigateTo("/#about"),
      },
      {
        id: "nav-experience",
        section: "Navigation",
        title: "Journey",
        subtitle:
          "Serin AI founding role, LLM evals, Pravi & Intech internships",
        keywords: ["work", "jobs", "serin", "pravi", "intech", "internships"],
        icon: <Briefcase size={16} />,
        onSelect: () => navigateTo("/#journey"),
      },
      {
        id: "nav-projects",
        section: "Navigation",
        title: "Projects",
        subtitle: "Full-stack apps, ML systems, and transit platforms",
        keywords: ["work", "portfolio", "built", "apps"],
        icon: <Folder size={16} />,
        onSelect: () => navigateTo("/#work"),
      },
      {
        id: "nav-education",
        section: "Navigation",
        title: "Education",
        subtitle: "Nirma University B.Tech CSE (Minor in Adaptive AI)",
        keywords: ["college", "university", "nirma", "degree", "cgpa"],
        icon: <GraduationCap size={16} />,
        onSelect: () => navigateTo("/#education"),
      },
      {
        id: "nav-skills",
        section: "Navigation",
        title: "Skills & Stack",
        subtitle: "PyTorch, Next.js, TypeScript, FastAPI, Redis, Transformers",
        keywords: ["tech", "technologies", "tools", "python", "docker"],
        icon: <Wrench size={16} />,
        onSelect: () => navigateTo("/#skills"),
      },
      {
        id: "nav-contact",
        section: "Navigation",
        title: "Contact",
        subtitle: "Send a message or check open project availability",
        keywords: ["reach out", "email", "hire", "message"],
        icon: <Envelope size={16} />,
        onSelect: () => navigateTo("/#contact"),
      },

      // Section 2: Projects
      ...projects.map((p) => ({
        id: `proj-${p.slug}`,
        section: "Projects",
        title: p.title,
        subtitle: p.tags.join(" · "),
        keywords: [p.slug, ...p.tags, p.summary],
        icon: <Folder size={16} />,
        badge: p.featured ? "Featured" : undefined,
        onSelect: () => navigateTo(`/work/${p.slug}`),
      })),

      // Section 3: Actions & Clipboard
      {
        id: "action-copy-email",
        section: "Actions & Clipboard",
        title: "Copy Email Address",
        subtitle: profile.email,
        keywords: ["email", "contact", "copy", "gmail"],
        icon: <Copy size={16} />,
        onSelect: () => copyText(profile.email, "Email"),
      },
      {
        id: "action-copy-url",
        section: "Actions & Clipboard",
        title: "Copy Portfolio URL",
        subtitle: "Share link to this portfolio",
        keywords: ["link", "share", "url", "copy"],
        icon: <Copy size={16} />,
        onSelect: () => copyText(window.location.origin, "Portfolio URL"),
      },
      {
        id: "action-view-resume",
        section: "Actions & Clipboard",
        title: "View Resume (In-Modal)",
        subtitle: "Preview Ansh Bhavsar's resume in interactive viewer",
        keywords: ["cv", "resume", "pdf", "view"],
        icon: <FilePdf size={16} />,
        onSelect: () => {
          onClose();
          resume?.open(null);
        },
      },
      {
        id: "action-download-resume",
        section: "Actions & Clipboard",
        title: "Download Resume PDF",
        subtitle: "Download official resume document",
        keywords: ["cv", "resume", "download", "pdf"],
        icon: <DownloadSimple size={16} />,
        onSelect: () => {
          const a = document.createElement("a");
          a.href = profile.resume;
          a.download = "Ansh_Bhavsar_Resume.pdf";
          a.click();
          showToast("Resume download started!");
        },
      },

      // Section 4: Social & Code
      {
        id: "social-github",
        section: "Social & Code",
        title: "GitHub Profile",
        subtitle: "github.com/AnshBhavsar1654",
        keywords: ["code", "repos", "commits"],
        icon: <BrandIcon name="github" size={16} />,
        external: true,
        onSelect: () => {
          window.open(profile.socials.github, "_blank", "noopener,noreferrer");
          onClose();
        },
      },
      {
        id: "social-linkedin",
        section: "Social & Code",
        title: "LinkedIn Profile",
        subtitle: "Connect professionally on LinkedIn",
        keywords: ["career", "network", "connect"],
        icon: <BrandIcon name="linkedin" size={16} />,
        external: true,
        onSelect: () => {
          window.open(
            profile.socials.linkedin,
            "_blank",
            "noopener,noreferrer"
          );
          onClose();
        },
      },
      {
        id: "social-leetcode",
        section: "Social & Code",
        title: "LeetCode Profile",
        subtitle: "400+ algorithmic problems solved",
        keywords: ["dsa", "algorithms", "interview", "competitive"],
        icon: <BrandIcon name="leetcode" size={16} />,
        external: true,
        onSelect: () => {
          window.open(
            profile.socials.leetcode,
            "_blank",
            "noopener,noreferrer"
          );
          onClose();
        },
      },
      {
        id: "social-huggingface",
        section: "Social & Code",
        title: "Hugging Face Models",
        subtitle: "huggingface.co/ansh164",
        keywords: ["ml", "models", "transformer", "nlp"],
        icon: <BrandIcon name="huggingface" size={16} />,
        external: true,
        onSelect: () => {
          window.open(
            profile.socials.huggingface,
            "_blank",
            "noopener,noreferrer"
          );
          onClose();
        },
      },

      // Section 5: Contact & Connect
      {
        id: "contact-email-client",
        section: "Contact & Connect",
        title: "Send Email Message",
        subtitle: `Open default email client to ${profile.email}`,
        keywords: ["mail", "hire", "collaborate"],
        icon: <Envelope size={16} />,
        onSelect: () => {
          window.location.href = `mailto:${profile.email}`;
          onClose();
        },
      },
      {
        id: "contact-status",
        section: "Contact & Connect",
        title: "Availability Status",
        subtitle: profile.contact.availability,
        keywords: ["status", "open", "roles", "contract"],
        icon: <Compass size={16} />,
        onSelect: () => navigateTo("/#contact"),
      },

      // Section 6: Quick Utilities
      {
        id: "util-scroll-top",
        section: "Quick Utilities",
        title: "Scroll to Top",
        subtitle: "Return to the very beginning of the page",
        keywords: ["top", "up", "beginning"],
        icon: <ArrowRight size={16} className="-rotate-90" />,
        onSelect: () => {
          onClose();
          window.scrollTo({ top: 0, behavior: "smooth" });
        },
      },
    ];
  }, [navigateTo, copyText, resume, showToast, onClose]);

  // Filter items matching query
  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;

    return allItems.filter((item) => {
      const titleMatch = item.title.toLowerCase().includes(q);
      const subtitleMatch = item.subtitle?.toLowerCase().includes(q);
      const sectionMatch = item.section.toLowerCase().includes(q);
      const keywordMatch = item.keywords?.some((k) =>
        k.toLowerCase().includes(q)
      );
      return titleMatch || subtitleMatch || sectionMatch || keywordMatch;
    });
  }, [allItems, query]);

  // Group filtered items by section while preserving group order
  const groupedItems = useMemo(() => {
    const groups: { section: string; items: PaletteItem[] }[] = [];
    filteredItems.forEach((item) => {
      let g = groups.find((x) => x.section === item.section);
      if (!g) {
        g = { section: item.section, items: [] };
        groups.push(g);
      }
      g.items.push(item);
    });
    return groups;
  }, [filteredItems]);

  // Flat array of currently visible items for index-based keyboard navigation
  const flatVisible = useMemo(() => {
    return groupedItems.flatMap((g) => g.items);
  }, [groupedItems]);

  // Derived activeIndex clamped within visible bounds (no cascading setState effect)
  const activeIndex =
    flatVisible.length === 0
      ? 0
      : Math.min(selectedIndex, flatVisible.length - 1);

  // Scroll active item into view
  useEffect(() => {
    const activeEl = listRef.current?.querySelector(
      `[data-palette-index="${activeIndex}"]`
    );
    if (activeEl) {
      activeEl.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex]);

  // Handle arrow navigation and enter
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (flatVisible.length > 0) {
        setSelectedIndex((activeIndex + 1) % flatVisible.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (flatVisible.length > 0) {
        setSelectedIndex(
          (activeIndex - 1 + flatVisible.length) % flatVisible.length
        );
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      const current = flatVisible[activeIndex];
      if (current) {
        current.onSelect();
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh] sm:pt-[14vh]">
      {/* Backdrop overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.12 }}
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Palette Dialog Container */}
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette"
        initial={{ opacity: 0, scale: 0.98, y: -6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: -6 }}
        transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
        className="border-line bg-surface relative z-10 flex w-full max-w-2xl flex-col overflow-hidden rounded-(--radius-m) border shadow-2xl"
        onKeyDown={handleKeyDown}
      >
        {/* Header: Search Input */}
        <div className="border-line relative flex items-center border-b px-4">
          <MagnifyingGlass
            size={18}
            className="text-muted mr-3 shrink-0"
            aria-hidden
          />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-controls="palette-results-list"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Type a command or search projects, stack, actions..."
            className="text-strong placeholder:text-muted h-14 w-full bg-transparent text-base"
            style={{ outline: "none" }}
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              className="text-muted hover:text-strong p-1"
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          ) : (
            <kbd className="border-line bg-surface-2 text-muted hidden rounded-(--radius-s) border px-2 py-0.5 font-mono text-[length:var(--text-caption-s)] sm:inline-block">
              ESC
            </kbd>
          )}
        </div>

        {/* Notification / Toast feedback bar */}
        {toastMessage ? (
          <div className="border-accent/40 bg-accent-wash text-accent flex items-center gap-2 border-b px-4 py-2 text-xs font-medium">
            <Check size={14} weight="bold" />
            <span>{toastMessage}</span>
          </div>
        ) : null}

        {/* Results List */}
        <div
          id="palette-results-list"
          ref={listRef}
          role="listbox"
          className="max-h-[52vh] overflow-y-auto overscroll-contain py-2 select-none"
        >
          {flatVisible.length === 0 ? (
            <div className="text-muted px-6 py-12 text-center text-sm">
              <p className="font-medium">
                No results found for &ldquo;{query}&rdquo;
              </p>
              <p className="mt-1 text-xs opacity-75">
                Try searching for &ldquo;metro&rdquo;, &ldquo;pressure&rdquo;,
                &ldquo;resume&rdquo;, or &ldquo;email&rdquo;
              </p>
            </div>
          ) : (
            groupedItems.map((group) => (
              <div key={group.section} className="mb-2 last:mb-0">
                <div className="text-muted px-4 py-1.5 font-mono text-[length:var(--text-caption-s)] tracking-(--tracking-eyebrow) uppercase">
                  {group.section}
                </div>
                {group.items.map((item) => {
                  const itemIndex = flatVisible.findIndex(
                    (x) => x.id === item.id
                  );
                  const isSelected = itemIndex === activeIndex;

                  return (
                    <div
                      key={item.id}
                      role="option"
                      aria-selected={isSelected}
                      data-palette-index={itemIndex}
                      onClick={() => item.onSelect()}
                      onMouseEnter={() => setSelectedIndex(itemIndex)}
                      className={cn(
                        "mx-2 flex cursor-pointer items-center justify-between rounded-(--radius-s) px-3 py-2.5 transition-colors",
                        isSelected
                          ? "bg-accent-wash text-strong border-accent border-l-2"
                          : "text-body hover:bg-surface-2 hover:text-strong"
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={cn(
                            "shrink-0 transition-colors",
                            isSelected ? "text-accent" : "text-muted"
                          )}
                        >
                          {item.icon}
                        </span>
                        <div className="min-w-0 truncate">
                          <span className="block truncate text-sm font-medium">
                            {item.title}
                          </span>
                          {item.subtitle ? (
                            <span className="text-muted block truncate font-mono text-[length:var(--text-caption-s)]">
                              {item.subtitle}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="ml-3 flex shrink-0 items-center gap-2">
                        {item.badge ? (
                          <span className="border-accent/30 bg-accent-wash text-accent rounded-(--radius-s) border px-1.5 py-0.5 font-mono text-(length:--text-caption-s)">
                            {item.badge}
                          </span>
                        ) : null}
                        {item.external ? (
                          <ArrowUpRight
                            size={14}
                            className={
                              isSelected ? "text-accent" : "text-muted"
                            }
                          />
                        ) : (
                          <ArrowRight
                            size={14}
                            className={cn(
                              "transition-transform",
                              isSelected
                                ? "text-accent translate-x-0.5"
                                : "text-muted opacity-40"
                            )}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer keyboard hints */}
        <div className="border-line bg-surface-2/80 text-muted flex flex-wrap items-center justify-between border-t px-4 py-2 font-mono text-[length:var(--text-caption-s)]">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1">
              <kbd className="border-line bg-surface py-0.2 rounded-(--radius-s) border px-1">
                ↑
              </kbd>
              <kbd className="border-line bg-surface py-0.2 rounded-(--radius-s) border px-1">
                ↓
              </kbd>{" "}
              Navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="border-line bg-surface py-0.2 rounded-(--radius-s) border px-1.5">
                ↵
              </kbd>{" "}
              Select
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="border-line bg-surface py-0.2 rounded-(--radius-s) border px-1.5">
                ESC
              </kbd>{" "}
              Close
            </span>
          </div>
          <div className="hidden sm:block">
            {isMac ? "⌘K" : "Ctrl+K"} anywhere
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// Quick trigger button to drop into Navbars, Heros, or Footers
export function CommandPaletteTrigger({
  className,
  onOpen,
  compact = false,
}: {
  className?: string;
  onOpen?: () => void;
  /** Icon and shortcut only: used where the bar is tight. */
  compact?: boolean;
}) {
  const { open, isMac } = useCommandPalette();

  return (
    <button
      type="button"
      onClick={() => {
        onOpen?.();
        open();
      }}
      aria-label={`Open command palette (${isMac ? "⌘K" : "Ctrl+K"})`}
      className={cn(
        "border-line/70 hover:border-line hover:text-strong hover:bg-surface-2 text-muted group inline-flex h-(--hit-min) min-w-(--hit-min) items-center justify-center gap-(--space-2) border px-(--space-2) font-mono text-xs transition-[color,background-color,border-color,transform] duration-(--dur-fast) ease-(--ease-out) active:scale-(--press-scale) sm:px-(--space-3)",
        className
      )}
    >
      <Command
        size={14}
        className="group-hover:text-accent shrink-0 transition-colors"
      />
      <span className={compact ? "hidden" : "hidden lg:inline"}>Commands</span>
      <kbd className="border-line bg-surface-2 text-muted hidden rounded border px-1.5 py-0.5 text-(length:--text-caption-s) whitespace-nowrap sm:inline-block">
        {isMac ? "⌘K" : "Ctrl K"}
      </kbd>
    </button>
  );
}
