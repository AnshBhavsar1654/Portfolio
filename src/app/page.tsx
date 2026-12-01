import { OpeningHero } from "@/components/home/opening-hero";
import { HomeNavigation } from "@/components/home/home-navigation";
import { HomeSections } from "@/components/home/home-sections";
import { MountainScenery } from "@/components/home/mountain-scenery";
import styles from "@/components/home/home-presentation.module.css";

export default function Home() {
  return (
    <div
      className={styles.presentation}
      data-nav-treatment="index"
      data-opening
    >
      <HomeNavigation />
      <MountainScenery hero={<OpeningHero />} showScrollCue={false}>
        <HomeSections />
      </MountainScenery>
    </div>
  );
}
