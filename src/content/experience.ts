export type Experience = {
  org: string;
  role: string;
  period: string;
  location: string;
  // Org/company LinkedIn URL. Links render only when present.
  url?: string;
  bullets: string[];
  tags: string[];
  technologies?: string[];
};

export const experience: Experience[] = [
  {
    org: "Serin AI",
    role: "Founding Engineer",
    period: "Jul 2026 - Present",
    location: "Ahmedabad, India",
    url: "https://linkedin.com/company/serin-labs",
    bullets: [
      "Built a cost-analysis system aggregating 5 billing and usage data sources into daily and per-interview cost breakdowns, implementing transactional synchronization to preserve data integrity during failed or concurrent runs.",
      "Replaced hardcoded reminder-call schedules with dashboard-configurable scheduling, implementing time-zone and calling-window validation, 60-second caching, and fallback to the last valid configuration during database failures.",
      "Developed a keyboard-driven command palette spanning 6 sections, integrating role-aware search results, hierarchical job and candidate navigation, and debounced server-side search.",
      "Instrumented 2 production workflows with PostHog, tracking video-processing latency, frame counts, and failures while linking sign-up and onboarding events to first-touch acquisition data across client- and server-side flows.",
    ],
    tags: [
      "Cost Analysis",
      "Transactional Sync",
      "Command Palette",
      "Observability",
    ],
    technologies: ["Next.js", "TypeScript", "FastAPI", "PostHog"],
  },
  {
    org: "Serin AI",
    role: "LLM Engineering Intern",
    period: "Dec 2025 - Jun 2026",
    location: "Ahmedabad, India",
    url: "https://linkedin.com/company/serin-labs",
    bullets: [
      "Developed a custom LLM-as-a-Judge evaluation framework using task-specific evaluation questions to assess LLM responses across resume screening, AI interviews, and candidate report generation workflows.",
      "Achieved a 35% improvement in prompt evaluation scores through systematic prompt optimization, version tracking, and automated regression analysis.",
      "Prototyped an outbound voice agent to automate candidate interview reminders, integrating conversational AI with scheduled interview information and calling workflows.",
    ],
    tags: [
      "LLM-as-a-Judge",
      "Prompt Optimization",
      "Voice Agents",
      "Eval Regression",
    ],
    technologies: ["Python", "FastAPI"],
  },
  {
    org: "Pravi",
    role: "Technical Intern",
    period: "Aug 2025 - Oct 2025",
    location: "Remote",
    url: "https://linkedin.com/company/pravi-research",
    bullets: [
      "Engineered a Gujarati news-scraping pipeline using Selenium and BeautifulSoup, implementing incremental link extraction and deduplication to handle dynamically recycled content; collected 7,830 unique article URLs.",
      "Developed an image-based extraction pipeline for 3 Gujarati newspaper publications using Gemini, overcoming conventional OCR limitations with multi-column layouts to generate structured article summaries and location data.",
      "Prototyped a retrieval-augmented generation (RAG) system for government-scheme queries using LangChain, Chroma, and local embeddings; evaluated retrieval-based responses against direct LLM queries.",
    ],
    tags: ["Web Scraping", "Gemini Multimodal", "RAG", "ChromaDB"],
    technologies: ["Python", "Selenium", "LangChain"],
  },
  {
    org: "Intech Creative Services",
    role: "AI/ML Intern",
    period: "May 2025 - Jul 2025",
    location: "Ahmedabad, India",
    url: "https://www.linkedin.com/company/intech-creative-services-pvt-ltd",
    bullets: [
      "Developed an LLM-based candidate evaluation system using Python and Azure OpenAI for resume parsing, job-description matching, and candidate scoring; achieved 95% accuracy in assessing candidate suitability against job descriptions across 500+ resumes.",
      "Benchmarked 4 hosted and open-weight LLMs for candidate evaluation, experimenting with 4-bit and 8-bit quantization to assess model performance, memory requirements, and deployment trade-offs under resource constraints.",
      "Automated recruitment coordination using n8n, PostgreSQL, and Google APIs, integrating candidate availability with interview scheduling and achieving workspace initialization times of 2–3 seconds during testing.",
    ],
    tags: ["Azure OpenAI", "Model Quantization", "Workflow Automation"],
    technologies: ["Python", "PostgreSQL", "n8n"],
  },
];

export type Education = {
  school: string;
  degree: string;
  period: string;
  location: string;
  scores: { value: string; label: string }[];
  focus: string[];
  // Optional short paragraph under the degree; renders only when present.
  description?: string;
};

export const education: Education[] = [
  {
    school: "Nirma University",
    degree: "B.Tech in Computer Science, Minor in Adaptive AI",
    period: "Sept 2022 - May 2026",
    location: "Ahmedabad, India",
    scores: [{ value: "9.07", label: "CGPA" }],
    focus: ["Algorithms", "Systems", "ML / DL", "Hackathons", "Applied AI"],
  },
  {
    school: "Hillwoods School",
    degree: "Higher Secondary (PCM)",
    period: "2008 - 2022",
    location: "Gandhinagar, India",
    scores: [
      { value: "97.33%", label: "10th" },
      { value: "97%", label: "12th" },
    ],
    focus: ["Leadership roles", "Extracurriculars", "Inter-school sport"],
  },
];
