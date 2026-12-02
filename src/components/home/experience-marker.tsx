import { BookOpen, BriefcaseBusiness } from "lucide-react";
import styles from "./experience-list.module.css";
export function ExperienceMarker({
  kind,
  startDate,
}: {
  kind: "work" | "education";
  startDate: string;
}) {
  return (
    <>
      <span className={styles.year} data-experience-year>
        {startDate.slice(0, 4)}
      </span>
      <span className={styles.node}>
        {kind === "work" ? (
          <BriefcaseBusiness aria-hidden="true" />
        ) : (
          <BookOpen aria-hidden="true" />
        )}
        <span className="sr-only">
          {kind === "work" ? "Work" : "Education"}
        </span>
      </span>
    </>
  );
}
