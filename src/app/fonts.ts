import {
  Hanken_Grotesk,
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  Newsreader,
} from "next/font/google";

// Body copy and UI. Hanken Grotesk: calm, slightly humanist, reads well small
// against the ink ground.
export const sans = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

// Hero display & technical interface voice: IBM Plex Sans Light/Regular gives
// razor-sharp engineering precision over the nocturnal alpine relief.
export const grotesk = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600"],
  variable: "--font-grotesk",
  display: "swap",
});

// Data: eyebrows, dates, tags, metrics, elevation ruler coordinates.
export const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

// Display serif: preserved for reading section headings.
export const serif = Newsreader({
  subsets: ["latin"],
  axes: ["opsz"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});
