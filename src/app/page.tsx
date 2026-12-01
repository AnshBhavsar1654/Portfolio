import { Hero } from "@/components/home/hero";
import { HomeNavigation } from "@/components/home/home-navigation";
import { HomeSections } from "@/components/home/home-sections";
import { MountainScenery } from "@/components/home/mountain-scenery";
import styles from "@/components/home/home-presentation.module.css";

export default function Home() {
  return (
    <div className={styles.presentation} data-nav-treatment="index">
      <HomeNavigation />
      <MountainScenery hero={<Hero />} showScrollCue={false}>
        <HomeSections />
      </MountainScenery>
    </div>
  );
}
