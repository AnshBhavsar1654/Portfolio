import { BookOpen, BriefcaseBusiness } from "lucide-react";
import styles from "./experience-list.module.css";
export function ExperienceMarker({ kind }: { kind: "work" | "education" }) {
  return (
    <span className={styles.node}>
      {kind === "work" ? (
        <BriefcaseBusiness aria-hidden="true" />
      ) : (
        <BookOpen aria-hidden="true" />
      )}
      <span className="sr-only">{kind === "work" ? "Work" : "Education"}</span>
    </span>
  );
}
