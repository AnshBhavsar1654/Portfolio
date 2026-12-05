"use client";

import { usePathname } from "next/navigation";
import { HomeNavigation } from "@/components/home/home-navigation";

export function SiteNav() {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return <HomeNavigation mode="site" />;
}
