export type ProjectMetric = { value: string; label: string };

export type Project = {
  slug: string;
  title: string;
  category: string;
  // The question the project answers, shown under the title on its page.
  question: string;
  summary: string;
  image: string;
  tags: string[];
  github?: string;
  site?: string; // project website/landing page (link row on detail pages; framed as the card preview when there is no demo)
  demo?: string;
  embedSrc?: string; // framed preview of the demo (e.g. chromeless embed URL)
  featured?: boolean;
  metrics: ProjectMetric[];
  // Screens from the live project, shown as numbered figures.
  gallery: { src: string; alt: string; caption: string }[];
  features: { title: string; text: string; metric?: ProjectMetric }[];
  // How the project works, in order.
  steps: { title: string; note: string }[];
  results?: { columns: string[]; rows: string[][]; finding?: string };
};

// Facts below follow each repository's README (checked December 2026).
export const projects: Project[] = [
  {
    slug: "ahmedabad-metro",
    title: "Ahmedabad Metro Transit Platform",
    category: "Transit routing",
    question:
      "Can one app plan a metro trip door to door, in English, Hindi and Gujarati?",
    summary:
      "Plan journeys, check fares and find stations on the Ahmedabad–Gandhinagar Metro, with an assistant that answers in English, Hindi and Gujarati.",
    image: "/img/project-2.jpg",
    tags: ["Next.js", "TypeScript", "LangGraph", "Gemini", "Redis"],
    github: "https://github.com/AnshBhavsar1654/ahm-metro-nextjs",
    demo: "https://amdavad-metro.vercel.app/",
    featured: true,
    metrics: [
      { value: "50%", label: "faster route API" },
      { value: "3-lang", label: "multilingual support" },
      { value: "~2,000", label: "golden chatbot tests" },
    ],
    gallery: [
      {
        src: "/img/work/ahmedabad-metro-1.jpg",
        alt: "Ahmedabad Metro home page with a journey search over a night view of the river bridge",
        caption:
          "Home: search from any address or landmark, with today's service hours.",
      },
      {
        src: "/img/work/ahmedabad-metro-2.jpg",
        alt: "Metro map page showing the network diagram with coloured lines",
        caption:
          "Metro map: every line on one diagram. Pick a station for its next trains, gates, lifts and fares.",
      },
    ],
    features: [
      {
        title: "Journey planner",
        text: "The quickest route with legs, line changes, fare, journey time and the next timetabled trains, drawn along the real track.",
      },
      {
        title: "Door-to-door planning",
        text: "Start from an address, a landmark or a pasted Google Maps link. Photon finds the place and an OSRM foot router estimates the walk.",
      },
      {
        title: "Assistant in three languages",
        text: "Fares and routes are answered instantly from the app's data; anything else goes to a LangGraph agent on Gemini with racing models, a circuit breaker and a knowledge-base fallback.",
        metric: { value: "3", label: "languages" },
      },
      {
        title: "Parity with the original app",
        text: "A TypeScript migration of the React and FastAPI app. Golden tests pin every route, fare, departure table and almost 2,000 chatbot messages, field for field.",
        metric: { value: "~2,000", label: "golden chatbot tests" },
      },
    ],
    steps: [
      { title: "Network sheets", note: "stations and the fare matrix" },
      { title: "Network build", note: "validated network.json" },
      { title: "Route engine", note: "routes, fares, timetable" },
      { title: "API routes", note: "Next.js route handlers" },
      { title: "Assistant", note: "rules first, then the agent" },
      { title: "Shared state", note: "Upstash Redis" },
    ],
  },
  {
    slug: "clipboard-sync",
    title: "Clipboard Sync",
    category: "Local networking",
    question:
      "Can a phone and a PC share a clipboard without the cloud or a phone app?",
    summary:
      "Share your clipboard between a Windows PC and any phone on the same Wi-Fi — text, photos and files, no cloud or phone app.",
    image: "/img/clipboard-sync.jpg",
    tags: ["Python", "FastAPI", "WebSocket", "Win32", "SQLite"],
    github: "https://github.com/AnshBhavsar1654/Clipboard-Sync",
    site: "https://clipboard-landing-sigma.vercel.app/",
    featured: true,
    metrics: [
      { value: "QR", label: "device pairing" },
      { value: "Offline", label: "no cloud" },
      { value: "200", label: "clips kept in history" },
    ],
    gallery: [
      {
        src: "/img/work/clipboard-sync-1.jpg",
        alt: "ClipBoardSync landing page with a download button and a preview of the desktop app",
        caption:
          "Landing page: one Windows download, then scan a code to pair a phone.",
      },
      {
        src: "/img/work/clipboard-sync-2.jpg",
        alt: "Three setup steps: install, scan the QR code once, then copy and paste",
        caption:
          "Set up once: install, scan the code, then copy on either device.",
      },
    ],
    features: [
      {
        title: "Pair with a QR code",
        text: "Scan the code with the phone camera. Codes are single-use, paired devices keep a server-issued token, and wrong codes lock out after 5 tries.",
        metric: { value: "5", label: "tries before lockout" },
      },
      {
        title: "Works both ways",
        text: "Copy on the PC and it appears on the phone. Share from the phone and it lands on the PC clipboard, ready for Ctrl+V, including photos and files.",
      },
      {
        title: "Searchable history",
        text: "Live search, pins and a Files view. History survives restarts and keeps 200 items for 30 days.",
        metric: { value: "200", label: "clips kept" },
      },
      {
        title: "A real desktop app",
        text: "A WebView2 window, system tray and a global Ctrl+Shift+V quick-paste overlay. A second PC can link in and share everything too.",
      },
    ],
    steps: [
      { title: "Clipboard hook", note: "native Win32 events" },
      { title: "Sync client", note: "asyncio, content hashing" },
      { title: "FastAPI hub", note: "WebSocket fan-out" },
      { title: "History", note: "SQLite with pins" },
      { title: "Phone browser", note: "vanilla HTML and JS" },
    ],
  },
  {
    slug: "pressure-index",
    title: "Pressure Index",
    category: "Applied machine learning",
    question: "Who performs when a T20 match is on the line?",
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
    gallery: [
      {
        src: "/img/work/pressure-index-1.jpg",
        alt: "Pressure Index overview with a featured final, a win-probability chart and the top 10 batters",
        caption:
          "Overview: a featured World Cup final with its win-probability swings, and the top 10 batters under pressure.",
      },
      {
        src: "/img/work/pressure-index-2.jpg",
        alt: "Model Lab page comparing win-probability models in tables",
        caption:
          "Model Lab: every model, how it was validated and what it was compared against.",
      },
      {
        src: "/img/work/pressure-index-3.jpg",
        alt: "Match explorer with a match list and a ball-by-ball win-probability chart",
        caption:
          "Match explorer: 886 top-level and World Cup matches, with pressure deliveries marked.",
      },
    ],
    features: [
      {
        title: "Win probability",
        text: "A logistic model on engineered “resources” features, replaced in the final over by an exact recursion over runs, balls and wickets.",
        metric: { value: "0.919", label: "chase ROC-AUC" },
      },
      {
        title: "Pressure balls",
        text: "Each ball's stakes are the expected swing in win probability over every possible outcome. The top 20%, and every knockout ball, count as pressure.",
        metric: { value: "20%", label: "highest-stakes balls" },
      },
      {
        title: "Player ratings",
        text: "Runs added per 100 pressure balls, shrunk toward each player's usual level with empirical Bayes until the pressure record is long.",
        metric: { value: "K = 200", label: "shrinkage prior" },
      },
      {
        title: "Similar players",
        text: "Cosine similarity over 11–12 style and pressure features, naming the traits two players share. Split-half overlap is about three times chance.",
        metric: { value: "3×", label: "chance, split-half" },
      },
    ],
    steps: [
      { title: "Cricsheet data", note: "IPL 2022–26 and T20Is" },
      { title: "Match state", note: "before every ball" },
      { title: "Run expectancy", note: "monotonic gradient boosting" },
      { title: "Win probability", note: "logistic, exact last over" },
      { title: "Stakes", note: "expected swing per ball" },
      { title: "Ratings", note: "empirical-Bayes shrinkage" },
      { title: "Dashboard", note: "Next.js on Vercel" },
    ],
    results: {
      columns: ["Win-probability model", "Chase AUC", "Chase Brier"],
      rows: [
        ["Logistic on engineered features (production)", "0.919", "0.1154"],
        ["Gradient boosting", "0.912", "0.1217"],
        ["Gradient boosting + isotonic calibration", "0.911", "0.1221"],
      ],
      finding:
        "Future pressure output is mostly general skill. In walk-forward backtests a player's usual level predicts next season about as well as the pressure rating, so “clutch” lift is shown but never scored.",
    },
  },
  {
    slug: "en-gu-transformer",
    title: "English–Gujarati Neural Machine Translation",
    category: "Machine translation",
    question:
      "How far can a Transformer trained from scratch take English to Gujarati?",
    summary:
      "Translate English to Gujarati with a 60.5M-parameter Transformer built from scratch in PyTorch, served on CPU by FastAPI on Cloud Run.",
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
    gallery: [
      {
        src: "/img/work/en-gu-transformer-1.jpg",
        alt: "Translation demo showing an English sentence and its Gujarati translation",
        caption:
          "Live demo: a translation from the deployed model, with its latency and model version.",
      },
    ],
    features: [
      {
        title: "Built from scratch",
        text: "A Transformer encoder–decoder with SentencePiece tokenization and batched beam search, trained with mixed precision on the first million corpus pairs.",
        metric: { value: "60.5M", label: "parameters" },
      },
      {
        title: "Gated releases",
        text: "MLflow tracks runs and the champion and previous models. A promotion gate checks evaluation isolation, translation quality, checkpoint size and CPU latency.",
      },
      {
        title: "Served on CPU",
        text: "FastAPI on Cloud Run scales to zero, with limits on length, sentence count and beam size, and a feedback endpoint for corrections.",
      },
      {
        title: "Monitored",
        text: "Prometheus metrics, Grafana dashboards, Evidently drift reports and a fixed 200-pair quality canary.",
        metric: { value: "200", label: "canary pairs" },
      },
    ],
    steps: [
      { title: "Clean corpus", note: "English–Gujarati pairs" },
      { title: "Tokenizer", note: "SentencePiece" },
      { title: "Train", note: "PyTorch, mixed precision" },
      { title: "Evaluate", note: "frozen test split" },
      { title: "Promotion gate", note: "quality, size, latency" },
      { title: "Serve", note: "FastAPI on Cloud Run" },
      { title: "Monitor", note: "Prometheus, drift, canary" },
    ],
    results: {
      columns: ["Kaggle test split, beam 5", "Score"],
      rows: [
        ["BLEU", "16.68"],
        ["chrF++", "40.48"],
        ["TER (lower is better)", "74.96"],
      ],
      finding:
        "Translation works sentence by sentence, and quality drops on long, informal or specialised text. The frozen evaluation set overlaps the training data, so the Kaggle split is the score to report.",
    },
  },
  {
    slug: "cm-outreach-dashboard",
    title: "CM Outreach Dashboard",
    category: "Geospatial dashboard",
    question:
      "Where has the outreach reached, and which districts are still waiting?",
    summary:
      "Track Gujarat CM outreach events on a live map, with district coverage, event types and monthly trends.",
    image: "/img/project-1.jpg",
    tags: ["Next.js", "React", "Leaflet", "Recharts"],
    github: "https://github.com/AnshBhavsar1654/CM-Dashboard",
    demo: "https://cm-dashboard-two.vercel.app/",
    featured: false,
    metrics: [
      { value: "District", label: "deep-linked filters" },
      { value: "Geo", label: "marker clustering" },
      { value: "6 h", label: "data cache" },
    ],
    gallery: [
      {
        src: "/img/work/cm-outreach-dashboard-1.jpg",
        alt: "Overview page with event totals, event types and a district coverage map",
        caption:
          "Overview: totals, events by type, and a coverage ring listing the districts not yet visited.",
      },
      {
        src: "/img/work/cm-outreach-dashboard-2.jpg",
        alt: "Map of Gujarat with clustered event markers and district boundaries",
        caption:
          "Map view: every event, clustered where they are dense, with event-density shading.",
      },
    ],
    features: [
      {
        title: "Coverage at a glance",
        text: "Headline totals, events by type, and a district coverage ring that names the districts not yet visited.",
      },
      {
        title: "Map view",
        text: "A Leaflet map of every event with marker clustering, density shading and district boundaries.",
      },
      {
        title: "Trends and distribution",
        text: "Recharts views of monthly trends and how events split across types and districts, with filters you can share as a link.",
      },
      {
        title: "A spreadsheet as the source",
        text: "All data comes from one Excel workbook read with exceljs. Edit it and refresh; production caches it for 6 hours.",
        metric: { value: "6 h", label: "data cache" },
      },
    ],
    steps: [
      { title: "Excel workbook", note: "one row per event" },
      { title: "Parse", note: "exceljs" },
      { title: "Server cache", note: "6 hours in production" },
      { title: "Map and charts", note: "Leaflet and Recharts" },
    ],
  },
  {
    slug: "hand-cricket-game",
    title: "Hand Cricket Game",
    category: "Browser game",
    question:
      "Can the schoolyard game hold up against a CPU that learns your habits?",
    summary:
      "Play hand cricket against the computer: pick 0–6 each ball, and if the CPU matches your hand, you're out.",
    image: "/img/hand_cricket.png",
    tags: ["Next.js", "React", "Tailwind CSS", "JavaScript", "Game"],
    github: "https://github.com/AnshBhavsar1654/Hand-Cricket-Game",
    demo: "https://hand-cricket-game-self.vercel.app/",
    featured: false,
    metrics: [
      { value: "0-6", label: "run input range" },
      { value: "3", label: "CPU difficulty levels" },
      { value: "2", label: "game modes" },
    ],
    gallery: [
      {
        src: "/img/work/hand-cricket-game-1.jpg",
        alt: "Hand Cricket start screen with two hands and CPU difficulty options",
        caption:
          "Start screen: choose the CPU's difficulty and the match length.",
      },
      {
        src: "/img/work/hand-cricket-game-2.jpg",
        alt: "An innings in progress with the score, both hands and number buttons 0 to 6",
        caption:
          "An innings in progress: both hands revealed, the score, and the last few balls.",
      },
    ],
    features: [
      {
        title: "Full Match",
        text: "An animated coin toss, two innings, a target chase, and a result screen with the margin. Quick Bat is the endless alternative.",
        metric: { value: "2", label: "game modes" },
      },
      {
        title: "A CPU that reads you",
        text: "Easy plays at random, Medium picks up on your habits, and Hard studies your number frequencies and recent patterns.",
        metric: { value: "3", label: "difficulty levels" },
      },
      {
        title: "Ball-by-ball feel",
        text: "Both hands bob and reveal with a pop, and a strip tracks the last 8 deliveries.",
      },
      {
        title: "Keyboard first",
        text: "Play with 0–6, R to return to the menu and T to toggle the theme. The best score is saved in the browser.",
      },
    ],
    steps: [
      { title: "Toss", note: "call heads or tails" },
      { title: "First innings", note: "set a target" },
      { title: "Innings break", note: "target announced" },
      { title: "Second innings", note: "chase or defend" },
      { title: "Result", note: "by runs or balls to spare" },
    ],
  },
  {
    slug: "cwc23-tableau",
    title: "Cricket World Cup 2023 Analysis",
    category: "Data visualization",
    question: "What decided the 2023 World Cup, by player, team and venue?",
    summary:
      "Explore the 2023 Cricket World Cup in an interactive dashboard: runs, wickets, venues and umpire patterns.",
    image: "/img/world_cup.jpg",
    tags: ["Tableau", "Analytics"],
    github: "https://github.com/AnshBhavsar1654/CWC23-Analysis-Using-Tableau",
    featured: false,
    metrics: [
      { value: "48", label: "matches" },
      { value: "10", label: "teams" },
      { value: "10", label: "venues" },
    ],
    gallery: [
      {
        src: "/img/work/cwc23-tableau-1.jpg",
        alt: "Tableau dashboard with team performance bars, top scorers, wicket-takers and a venue map",
        caption:
          "The dashboard: team performance, top run-scorers and wicket-takers, venues and umpires on one sheet.",
      },
    ],
    features: [
      {
        title: "Players",
        text: "The top run-scorers and leading wicket-takers of the tournament, by team.",
      },
      {
        title: "Teams",
        text: "Runs scored against runs conceded for every side, with a bowling breakdown by team.",
      },
      {
        title: "Venues",
        text: "Average batting scores by ground, and whether batting or bowling first paid off.",
        metric: { value: "10", label: "venues" },
      },
      {
        title: "Umpires",
        text: "How many matches each umpire officiated across the tournament.",
      },
    ],
    steps: [
      { title: "Match data", note: "CSV files" },
      { title: "Workbook", note: "Tableau" },
      { title: "Dashboard", note: "filters and linked charts" },
    ],
  },
];
