import type { Metadata } from "next";
import { Section } from "@/components/site/section";
import { WorkFilter } from "./work-filter";

export const metadata: Metadata = { title: "Projects" };

export default function WorkPage() {
  return (
    <Section first className="pt-28 md:pt-32">
      <h1 className="font-display text-strong text-[length:var(--text-display-l)] leading-[1.05] font-[450] tracking-[-0.025em] text-balance">
        All projects
      </h1>
      <div className="mt-6">
        <WorkFilter />
      </div>
    </Section>
  );
}
