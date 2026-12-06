import type { Metadata } from "next";
import { Horizon } from "@/components/site/horizon";
import { Section } from "@/components/site/section";
import { WorkFilter } from "./work-filter";

export const metadata: Metadata = { title: "Projects" };

export default function WorkPage() {
  return (
    <div className="relative isolate">
      <Horizon placement="sky" />
      <Section first className="pt-28 md:pt-32">
        <h1 className="font-display text-strong text-[length:var(--text-display-l)] leading-(--leading-display) font-[450] tracking-(--tracking-heading) text-balance">
          All projects
        </h1>
        <div className="mt-6">
          <WorkFilter />
        </div>
      </Section>
      <Horizon placement="ground" />
    </div>
  );
}
