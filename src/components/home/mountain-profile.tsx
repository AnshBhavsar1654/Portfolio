import { type Peak } from "@/lib/landscape/config";
import profiles from "@/content/mountain-profiles.json";

export function ridgeOf(peak: Peak) {
  return profiles[peak.terrain as keyof typeof profiles];
}

export function Ridge({ peak }: { peak: Peak }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 28" fill="none">
      <path
        d={ridgeOf(peak)}
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function elevation(peak: Peak) {
  return `${peak.elevation.toLocaleString("en-US")} m`;
}
