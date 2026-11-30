// Never ranked: no bars, percentages or skill levels. Groups only set the
// order of the logo wall (languages, then frameworks and tools, then AI);
// they are not shown as headings. Names grounded in real work only.
export const skillGroups: { title: string; skills: string[] }[] = [
  {
    title: "Languages",
    skills: ["Python", "TypeScript", "JavaScript", "C++"],
  },
  {
    title: "Frameworks & tools",
    skills: [
      "Next.js",
      "FastAPI",
      "React",
      "Flask",
      "PostHog",
      "Streamlit",
      "Leaflet",
      "Vercel",
      "PostgreSQL",
      "Redis",
      "NumPy",
      "Pandas",
      "Tableau",
      "Docker",
      "MLflow",
    ],
  },
  {
    title: "AI",
    skills: [
      "LangChain",
      "LangGraph",
      "PyTorch",
      "Scikit-Learn",
      "Transformers",
      "OpenCV",
    ],
  },
];
