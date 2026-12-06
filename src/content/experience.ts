type JourneyOverview = {
  slug: string;
  // Short place name for the homepage elevation ruler.
  marker: string;
  summary: string;
  image: string;
  // First day of the final month. Omit while the entry is ongoing.
  endDate?: string;
  // One line about the organisation, shown on the detail page.
  context?: string;
};

// A headline number already stated in the detail's text.
export type JourneyMetric = { value: string; label: string };

export type JourneyDetail = {
  title: string;
  text: string;
  metric?: JourneyMetric;
};

const serinLogo = "/img/journey/serin.webp";

export type Experience = JourneyOverview & {
  org: string;
  role: string;
  period: string;
  startDate: string;
  location: string;
  // Org/company LinkedIn URL. Links render only when present.
  url?: string;
  bullets: string[];
  // Shorter detail-page versions of the bullets.
  details: JourneyDetail[];
  tags: string[];
  technologies?: string[];
};

export const experience: Experience[] = [
  {
    slug: "serin-founding-engineer",
    marker: "Serin AI",
    summary:
      "I built cost tracking, configurable reminder calls, keyboard-first search, and production monitoring for an AI hiring platform.",
    image: serinLogo,
    org: "Serin AI",
    role: "Founding Engineer",
    period: "Jul 2026 - Present",
    startDate: "2026-07-01",
    location: "Ahmedabad, India",
    context:
      "Serin is an AI interview platform that interviews and scores every candidate against a role's requirements.",
    url: "https://linkedin.com/company/serin-labs",
    details: [
      {
        title: "Cost analysis",
        text: "Built a cost-analysis system combining 5 billing and usage sources into daily and per-interview breakdowns, with transactional sync to preserve data integrity during failed or concurrent runs.",
        metric: { value: "5", label: "billing and usage sources" },
      },
      {
        title: "Configurable reminder calls",
        text: "Replaced hardcoded reminder-call schedules with dashboard controls, time-zone and calling-window validation, 60-second caching, and last-valid-configuration fallback during database failures.",
        metric: { value: "60s", label: "configuration cache" },
      },
      {
        title: "Command palette",
        text: "Developed a keyboard-driven command palette across 6 sections, with role-aware results, hierarchical job and candidate navigation, and debounced server-side search.",
        metric: { value: "6", label: "searchable sections" },
      },
      {
        title: "Production observability",
        text: "Instrumented 2 production workflows with PostHog to track video-processing latency, frame counts, and failures; linked sign-up and onboarding events to first-touch acquisition across client and server.",
        metric: { value: "2", label: "workflows instrumented" },
      },
    ],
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
    slug: "serin-llm-engineering-intern",
    marker: "Serin AI",
    summary:
      "I built an LLM evaluation framework for hiring workflows, improved prompt evaluation scores by 35%, and prototyped a voice agent for interview reminders.",
    image: serinLogo,
    org: "Serin AI",
    role: "LLM Engineering Intern",
    period: "Dec 2025 - Jun 2026",
    startDate: "2025-12-01",
    location: "Ahmedabad, India",
    endDate: "2026-06-01",
    context:
      "Serin is an AI interview platform that interviews and scores every candidate against a role's requirements.",
    url: "https://linkedin.com/company/serin-labs",
    details: [
      {
        title: "LLM-as-a-Judge evaluation",
        text: "Built a custom LLM-as-a-Judge framework with task-specific evaluation questions for resume screening, AI interviews, and candidate report generation.",
        metric: { value: "3", label: "hiring workflows evaluated" },
      },
      {
        title: "Prompt optimization",
        text: "Improved prompt evaluation scores by 35% through systematic prompt optimization, version tracking, and automated regression analysis.",
        metric: { value: "35%", label: "higher evaluation scores" },
      },
      {
        title: "Outbound voice agent",
        text: "Prototyped an outbound voice agent for candidate interview reminders, integrating conversational AI with scheduled interview data and calling workflows.",
      },
    ],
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
    slug: "pravi-technical-intern",
    marker: "Pravi",
    summary:
      "I automated the collection and structuring of Gujarati news and prototyped a retrieval system for questions about government schemes.",
    image: "/img/journey/pravi.webp",
    org: "Pravi",
    role: "Technical Intern",
    period: "Aug 2025 - Oct 2025",
    startDate: "2025-08-01",
    location: "Remote",
    endDate: "2025-10-01",
    context:
      "Pravi Research works at the intersection of governance, policy and technology, consulting for governments, businesses and multilateral agencies across India.",
    url: "https://linkedin.com/company/pravi-research",
    details: [
      {
        title: "Gujarati news scraper",
        text: "Engineered a Gujarati news-scraping pipeline with Selenium and BeautifulSoup, using incremental link extraction and deduplication to handle dynamically recycled content; collected 7,830 unique article URLs.",
        metric: { value: "7,830", label: "unique article URLs" },
      },
      {
        title: "Daily news pipeline",
        text: "Built an automated pipeline to fetch news from 3 Gujarati publications daily at a fixed time, with Gemini parsing unstructured text into structured news within the pipeline.",
        metric: { value: "3", label: "publications fetched daily" },
      },
      {
        title: "Government-scheme RAG",
        text: "Prototyped a government-scheme RAG system with LangChain, Chroma, and local embeddings; evaluated retrieval-based responses against direct LLM queries.",
      },
    ],
    bullets: [
      "Engineered a Gujarati news-scraping pipeline using Selenium and BeautifulSoup, implementing incremental link extraction and deduplication to handle dynamically recycled content; collected 7,830 unique article URLs.",
      "Built an automated pipeline to fetch news from 3 Gujarati newspaper publications daily at a fixed time, using Gemini within the pipeline to parse unstructured text into structured news.",
      "Prototyped a retrieval-augmented generation (RAG) system for government-scheme queries using LangChain, Chroma, and local embeddings; evaluated retrieval-based responses against direct LLM queries.",
    ],
    tags: ["Web Scraping", "Gemini Multimodal", "RAG", "ChromaDB"],
    technologies: ["Python", "Selenium", "LangChain"],
  },
  {
    slug: "intech-ai-ml-intern",
    marker: "Intech",
    summary:
      "I built an AI system that matches résumés to job descriptions, benchmarked models for deployment, and automated interview coordination.",
    image: "/img/journey/intech.webp",
    org: "Intech Creative Services",
    role: "AI/ML Intern",
    period: "May 2025 - Jul 2025",
    startDate: "2025-05-01",
    location: "Ahmedabad, India",
    endDate: "2025-07-01",
    context:
      "Intech is an enterprise technology and IT services company building data, cloud and AI/ML solutions for businesses.",
    url: "https://www.linkedin.com/company/intech-creative-services-pvt-ltd",
    details: [
      {
        title: "Candidate evaluation",
        text: "Built a Python and Azure OpenAI candidate evaluation system for resume parsing, job-description matching, and scoring; achieved 95% accuracy in assessing suitability across 500+ resumes.",
        metric: { value: "95%", label: "suitability accuracy" },
      },
      {
        title: "Model benchmarking",
        text: "Benchmarked 4 hosted and open-weight LLMs for candidate evaluation, testing 4-bit and 8-bit quantization to compare performance, memory requirements, and deployment trade-offs under resource constraints.",
        metric: { value: "4", label: "LLMs benchmarked" },
      },
      {
        title: "Recruitment automation",
        text: "Automated recruitment coordination with n8n, PostgreSQL, and Google APIs, connecting candidate availability to interview scheduling and achieving workspace initialization in 2 to 3 seconds during testing.",
        metric: { value: "2–3s", label: "workspace initialization" },
      },
    ],
    bullets: [
      "Developed an LLM-based candidate evaluation system using Python and Azure OpenAI for resume parsing, job-description matching, and candidate scoring; achieved 95% accuracy in assessing candidate suitability against job descriptions across 500+ resumes.",
      "Benchmarked 4 hosted and open-weight LLMs for candidate evaluation, experimenting with 4-bit and 8-bit quantization to assess model performance, memory requirements, and deployment trade-offs under resource constraints.",
      "Automated recruitment coordination using n8n, PostgreSQL, and Google APIs, integrating candidate availability with interview scheduling and achieving workspace initialization times of 2 to 3 seconds during testing.",
    ],
    tags: ["Azure OpenAI", "Model Quantization", "Workflow Automation"],
    technologies: ["Python", "PostgreSQL", "n8n"],
  },
];

export type Education = JourneyOverview & {
  school: string;
  degree: string;
  period: string;
  startDate: string;
  location: string;
  scores: { value: string; label: string }[];
  focus: string[];
  // Optional short paragraph under the degree; renders only when present.
  description?: string;
};

export const education: Education[] = [
  {
    slug: "nirma-university",
    marker: "Nirma",
    summary:
      "I studied computer science with a minor in Adaptive AI, focusing on algorithms, systems, and applied machine learning.",
    image: "/img/journey/nirma-campus.jpg",
    school: "Nirma University",
    degree: "B.Tech in Computer Science, Minor in Adaptive AI",
    period: "Sept 2022 - May 2026",
    startDate: "2022-09-01",
    endDate: "2026-05-01",
    location: "Ahmedabad, India",
    context:
      "Nirma University's 120-acre campus sits on the Sarkhej-Gandhinagar Highway in Ahmedabad.",
    scores: [{ value: "9.07", label: "CGPA" }],
    focus: ["Algorithms", "Systems", "ML / DL", "Hackathons", "Applied AI"],
  },
  {
    slug: "hillwoods-school",
    marker: "Hillwoods",
    summary:
      "I studied physics, chemistry, and mathematics alongside leadership roles, extracurricular activities, and inter-school sports.",
    image: "/img/journey/hillwoods.webp",
    school: "Hillwoods School",
    degree: "Higher Secondary (PCM)",
    period: "2020 - 2022",
    startDate: "2020-01-01",
    // Year-level dates: two academic years.
    endDate: "2021-12-01",
    location: "Gandhinagar, India",
    context:
      "Hillwoods School, established in 2001, is a CBSE-affiliated school in Gandhinagar.",
    scores: [
      { value: "97.33%", label: "10th" },
      { value: "97%", label: "12th" },
    ],
    focus: ["Leadership roles", "Extracurriculars", "Inter-school sport"],
  },
];

export const journey = [
  ...experience.map((entry) => ({
    ...entry,
    kind: "work" as const,
    title: entry.role,
    institution: entry.org,
  })),
  ...education.map((entry, index) => ({
    ...entry,
    kind: "education" as const,
    title: entry.degree,
    institution: entry.school,
    educationStart: index === 0,
  })),
].sort((a, b) => b.startDate.localeCompare(a.startDate));

export type JourneyEntry = (typeof journey)[number];
