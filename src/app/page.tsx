import { OpeningHero } from "@/components/home/opening-hero";
import { HomeNavigation } from "@/components/home/home-navigation";
import { HomeSections } from "@/components/home/home-sections";
import { MountainScenery } from "@/components/home/mountain-scenery";
import presentation from "@/components/home/home-presentation.module.css";
import editorial from "@/components/home/editorial-sections.module.css";
import styles from "@/components/home/home-sections.module.css";

export default function Home() {
  return (
    <div
      className={`${presentation.presentation} ${styles.homepage} ${editorial.editorial}`}
      data-opening
      data-home-page
      data-lenis-prevent-wheel
    >
      <HomeNavigation />
      <MountainScenery hero={<OpeningHero />}>
        <HomeSections />
      </MountainScenery>
    </div>
  );
}
