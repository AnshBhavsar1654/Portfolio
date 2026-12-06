import { journey, type JourneyEntry } from "@/content/experience";

const monthIndex = (iso: string) => {
  const [year, month] = iso.split("-").map(Number);
  return year * 12 + month - 1;
};

const now = () => {
  const date = new Date();
  return date.getFullYear() * 12 + date.getMonth();
};

const endIndex = (entry: JourneyEntry) =>
  entry.endDate ? monthIndex(entry.endDate) : now();

/** Inclusive length of an entry, e.g. "3 yrs 9 mos". Ongoing entries run to the build month. */
export function journeyDuration(entry: JourneyEntry) {
  const months = endIndex(entry) - monthIndex(entry.startDate) + 1;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const unit = (value: number, word: string) =>
    `${value} ${word}${value === 1 ? "" : "s"}`;
  return [years && unit(years, "yr"), rest && unit(rest, "mo")]
    .filter(Boolean)
    .join(" ");
}

/** Oldest-first order, so chapter one is the earliest entry. */
export const journeyChapters = [...journey].reverse();

export function journeyChapter(entry: JourneyEntry) {
  const index = journeyChapters.findIndex(({ slug }) => slug === entry.slug);
  return {
    number: index + 1,
    total: journeyChapters.length,
    previous: journeyChapters[index - 1],
    next: journeyChapters[index + 1],
  };
}

/** Entries of the other kind (work vs. education) whose dates overlap this one. */
export function journeyAlongside(entry: JourneyEntry) {
  const start = monthIndex(entry.startDate);
  const end = endIndex(entry);
  return journeyChapters.filter(
    (other) =>
      other.kind !== entry.kind &&
      monthIndex(other.startDate) <= end &&
      endIndex(other) >= start
  );
}

export const journeyYear = (entry: JourneyEntry) => entry.startDate.slice(0, 4);
