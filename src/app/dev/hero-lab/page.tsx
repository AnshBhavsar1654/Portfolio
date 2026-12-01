import { notFound } from "next/navigation";
import { HomeSections } from "@/components/home/home-sections";
import { MountainScenery } from "@/components/home/mountain-scenery";
import { Hero } from "@/components/home/hero";
import { HomeNavigation } from "@/components/home/home-navigation";
import presentation from "@/components/home/home-presentation.module.css";
import { heroOptions, navOptions } from "./study-options";
import styles from "./study.module.css";

export const metadata = {
  title: "Hero and Navigation studies",
  robots: { index: false, follow: false },
};

export default async function Page({
  searchParams,
}: PageProps<"/dev/hero-lab">) {
  if (process.env.NODE_ENV !== "development") notFound();
  const query = await searchParams;
  const hero =
    heroOptions.find((item) => item.id === query.hero) ?? heroOptions[0];
  const nav = navOptions.find((item) => item.id === query.nav) ?? navOptions[0];

  return (
    <div
      className={`${presentation.presentation} ${styles.lab}`}
      data-nav-treatment={nav.id}
    >
      <HomeNavigation treatment={nav.id} scenerySlotId="preview-scenery-slot" />
      <MountainScenery
        hero={<Hero treatment={hero.id} />}
        navSlotId="preview-scenery-slot"
        showScrollCue={false}
      >
        <HomeSections />
      </MountainScenery>
      <aside id="compare" className={styles.review}>
        <details open>
          <summary>Compare studies</summary>
          <form action="/dev/hero-lab">
            <label>
              Hero{" "}
              <select name="hero" defaultValue={hero.id}>
                {heroOptions.map(({ id, label }) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Navigation{" "}
              <select name="nav" defaultValue={nav.id}>
                {navOptions.map(({ id, label }) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit">Apply</button>
          </form>
        </details>
      </aside>
    </div>
  );
}
