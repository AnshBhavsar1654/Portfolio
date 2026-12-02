import { projects } from "./projects";

const presentation = {
  "en-gu-transformer": {
    title: "English–Gujarati Transformer",
    category: "Machine translation",
    summary:
      "I trained a Transformer from scratch to translate English into Gujarati, then packaged it for CPU inference and tracked model quality across releases.",
  },
  "ahmedabad-metro": {
    title: "Ahmedabad Metro",
    category: "Transit routing",
    summary:
      "Riders can plan transfers and check fares in three languages. A shared route engine gives the map and the AI assistant consistent answers.",
  },
  "clipboard-sync": {
    title: "Clipboard Sync",
    category: "Local networking",
    summary:
      "A Windows app pairs with a phone browser and uses WebSockets to share text, photos, and files over Wi-Fi without a cloud account.",
  },
  "pressure-index": {
    title: "Pressure Index",
    category: "Applied machine learning",
    summary:
      "Ball-by-ball models estimate how much each delivery could swing a T20 match, then rate players on the deliveries that mattered most.",
  },
};

export type SelectedProjectId = keyof typeof presentation;

function isSelectedProject(slug: string): slug is SelectedProjectId {
  return Object.hasOwn(presentation, slug);
}

export const selectedProjects = projects.flatMap((project) => {
  const { slug } = project;
  return isSelectedProject(slug)
    ? [
        {
          ...project,
          ...presentation[slug],
          slug,
          metrics:
            slug === "ahmedabad-metro"
              ? project.metrics.filter(
                  ({ label }) => label === "multilingual support"
                )
              : project.metrics.slice(0, 2),
        },
      ]
    : [];
});

export const translationSample = {
  input: "What is your name?",
  output: "તમારું નામ શું છે?",
  steps: ["SentencePiece", "Encoder", "Decoder", "Beam search"],
};

// Ball-by-ball model estimates from web/public/matches/1.json in Pressure Index.
export const pressureSample = {
  match: "England vs West Indies",
  date: "22 January 2022",
  team: "England",
  probability: [
    0.516, 0.507, 0.497, 0.488, 0.479, 0.531, 0.37, 0.365, 0.359, 0.354, 0.39,
    0.242, 0.108, 0.107, 0.106, 0.105, 0.105, 0.105,
  ],
  events: [
    { after: 5, name: "Roy wicket" },
    { after: 10, name: "Banton wicket" },
    { after: 11, name: "Ali wicket" },
  ],
};
