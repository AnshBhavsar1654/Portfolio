"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// One IntersectionObserver follows scroll and reports the active home section.
// It re-attaches on route change: the nav lives in the layout, so the home
// sections mount and unmount underneath it as you move between pages.
export function useActiveSection(ids: string[]) {
  const [active, setActive] = useState<string>("");
  const pathname = usePathname();

  useEffect(() => {
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    for (const s of sections) observer.observe(s);
    return () => observer.disconnect();
  }, [ids, pathname]);

  // Home sections only exist on "/", so no section is active anywhere else.
  return pathname === "/" ? active : "";
}
