export type Project = {
  slug: string;
  title: string;
  summary: string;
  image: string;
  tags: string[];
  github?: string;
  site?: string; // project website/landing page (link row on detail pages; framed as the card preview when there is no demo)
  demo?: string;
  embedSrc?: string; // framed preview of the demo (e.g. chromeless embed URL)
  featured?: boolean;
  metrics: { value: string; label: string }[];
  highlights: string[]; // 2 to 3 short points, each ≤ 140 chars (plan §5.3, TODO(ansh) review)
};

export const projects: Project[] = [
  {
    slug: "ahmedabad-metro",
    title: "Ahmedabad Metro Transit Platform",
    summary:
      "Multilingual transit platform with route planning, fares, station discovery, interactive maps, and timetables in English, Hindi, and Gujarati.",
    image: "/img/project-2.jpg",
    tags: ["Next.js", "TypeScript", "LangGraph", "Gemini", "Redis"],
    github: "https://github.com/AnshBhavsar1654/ahm-metro-nextjs",
    demo: "https://amdavad-metro.vercel.app/",
    featured: true,
    metrics: [
      { value: "50%", label: "faster route API" },
      { value: "3-lang", label: "multilingual support" },
      { value: "2,000", label: "golden test cases" },
    ],
    highlights: [
      "Multilingual transit platform with route planning, fare calculation, station discovery, interactive maps, and timetables in 3 languages.",
      "Combined deterministic route/fare responses with a LangGraph-Gemini assistant, verified across 2,000 chatbot golden tests.",
      "Implemented Redis caching, request rate limits, and server-side Google Places integration with OpenStreetMap fallback.",
    ],
  },
  {
    slug: "clipboard-sync",
    title: "Clipboard Sync",
    summary:
      "Share your clipboard between a Windows PC and any phone on the same Wi-Fi — text, photos and files, no cloud or phone app.",
    image: "/img/clipboard-sync.jpg",
    tags: ["Python", "FastAPI", "WebSocket", "Win32"],
    github: "https://github.com/AnshBhavsar1654/Clipboard-Sync",
    site: "https://clipboard-landing-sigma.vercel.app/",
    featured: true,
    metrics: [
      { value: "QR", label: "device pairing" },
      { value: "Offline", label: "no cloud" },
    ],
    highlights: [
      "Copies text, photos and files between a Windows PC and any phone browser over the same Wi-Fi — no cloud, no accounts, no phone app.",
      "FastAPI hub with WebSocket fan-out, SQLite history with search and pins, single-use QR/6-digit pairing and brute-force lockouts.",
      "Ships as a Windows desktop app (WebView2 shell, system tray, quick-paste hotkey) built with PyInstaller and tested with pytest.",
    ],
  },
  {
    slug: "pressure-index",
    title: "Pressure Index",
    summary:
      "Machine-learning analytics pipeline processing 638,406 ball-by-ball records across 2,836 T20 matches to quantify match pressure, win probability, and player ratings.",
    image: "/img/interest-cricket.jpg",
    tags: ["Python", "scikit-learn", "Pandas", "Next.js"],
    github: "https://github.com/AnshBhavsar1654/Pressure-Index",
    demo: "https://cricket-pressure-index.vercel.app/",
    featured: true,
    metrics: [
      { value: "638k+", label: "balls analyzed" },
      { value: "0.919", label: "chase ROC-AUC" },
      { value: "2,836", label: "T20 matches" },
    ],
    highlights: [
      "Built an ML analytics pipeline on 638,406 ball-by-ball records across 2,836 T20 matches to quantify match pressure and win probability.",
      "Developed logistic win-probability and gradient-boosted run-expectancy models, achieving 0.919 ROC-AUC on chase predictions.",
      "Validated player ratings using empirical-Bayes shrinkage and walk-forward backtesting, presented in an interactive Next.js dashboard.",
    ],
  },
  {
    slug: "en-gu-transformer",
    title: "English–Gujarati Neural Machine Translation",
    summary:
      "Translate English to Gujarati with a 60.5M-parameter Transformer built from scratch in PyTorch, with MLflow tracking and Dockerized FastAPI serving.",
    image: "/img/project-3.png",
    tags: ["PyTorch", "SentencePiece", "FastAPI", "MLflow", "Docker"],
    github: "https://github.com/AnshBhavsar1654/en-gu-transformer",
    demo: "https://anshbhavsar1654.github.io/en-gu-transformer",
    featured: false,
    metrics: [
      { value: "60.5M", label: "parameters" },
      { value: "16.68", label: "BLEU score" },
      { value: "40.48", label: "chrF++ score" },
    ],
    highlights: [
      "Implemented a 60.5M-parameter Transformer encoder-decoder from scratch in PyTorch with SentencePiece and batched beam search.",
      "Trained on ~976,000 sentence pairs using mixed precision, achieving 16.68 BLEU and 40.48 chrF++ on a 2,000-sentence test set.",
      "Built a reproducible training and eval pipeline with MLflow tracking, promotion checks, Dockerized FastAPI inference, and CI/CD.",
    ],
  },
  {
    slug: "cm-outreach-dashboard",
    title: "CM Outreach Dashboard",
    summary:
      "Track Gujarat CM outreach on a live map with shareable district filters, clustering and trend charts.",
    image: "/img/project-1.jpg",
    tags: ["React", "Leaflet", "Recharts"],
    github: "https://github.com/AnshBhavsar1654/CM-Dashboard",
    demo: "https://cm-dashboard-two.vercel.app/",
    featured: false,
    metrics: [
      { value: "District", label: "deep-linked filters" },
      { value: "Geo", label: "marker clustering" },
    ],
    highlights: [
      "Maps CM outreach events across Gujarat with marker clustering for dense areas.",
      "District-level filters are deep-linkable, so any filtered view can be shared as a URL.",
      "Recharts trend charts sit alongside the map for time-based patterns.",
    ],
  },
  {
    slug: "hand-cricket-game",
    title: "Hand Cricket Game",
    summary:
      "Play hand cricket in the browser: call 0-6 each ball with live scores and a saved best, made for phones.",
    image: "/img/hand_cricket.png",
    tags: ["JavaScript", "LocalStorage", "Game"],
    github: "https://github.com/AnshBhavsar1654/Hand-Cricket-Game",
    demo: "https://hand-cricket-game-self.vercel.app/",
    featured: false,
    metrics: [{ value: "0-6", label: "run input range" }],
    highlights: [
      "Classic hand cricket in the browser: pick a number from 0 to 6 each ball and the score updates live.",
      "Best score persists between visits via LocalStorage.",
      "Mobile-first layout, built in plain JavaScript with no framework.",
    ],
  },
  {
    slug: "cwc23-tableau",
    title: "Cricket World Cup 2023 Analysis",
    summary:
      "Explore the 2023 Cricket World Cup in an interactive dashboard: runs, wickets, venues and umpire patterns.",
    image: "/img/world_cup.jpg",
    tags: ["Tableau", "Analytics"],
    github: "https://github.com/AnshBhavsar1654/CWC23-Analysis-Using-Tableau",
    featured: false,
    metrics: [{ value: "Visual", label: "tournament insights" }],
    highlights: [
      "Tableau dashboard covering runs, wickets and venues from the 2023 tournament.",
      "Includes umpire patterns alongside the player and team statistics.",
      "Built to answer questions interactively rather than as static charts.",
    ],
  },
];
