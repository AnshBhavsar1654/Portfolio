import { silhouette } from "@/lib/landscape/silhouette";
import styles from "./horizon.module.css";

// The homepage range at blue hour, carried onto inner pages. "sky" is a quiet
// backdrop behind the page top (needs a positioned, isolated ancestor);
// "ground" closes the page on the ridgeline with the last light on the summit.
export function Horizon({ placement }: { placement: "sky" | "ground" }) {
  const ground = placement === "ground";
  return (
    <div className={ground ? styles.ground : styles.sky} aria-hidden="true">
      <svg
        viewBox={silhouette.bandViewBox}
        preserveAspectRatio="xMidYMin slice"
        className={styles.scene}
      >
        <path className={styles.far} d={silhouette.farRidge} />
        {ground && (
          <path
            className={styles.rim}
            d={silhouette.rimEdge}
            fill="none"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        )}
        <path className={styles.near} d={silhouette.nearRidge} />
      </svg>
    </div>
  );
}
