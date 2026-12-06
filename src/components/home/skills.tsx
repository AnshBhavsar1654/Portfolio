import { ShapesIcon } from "@phosphor-icons/react/dist/ssr/Shapes";
import {
  siCplusplus,
  siDocker,
  siFastapi,
  siFlask,
  siHuggingface,
  siJavascript,
  siLangchain,
  siLanggraph,
  siLeaflet,
  siMlflow,
  siNextdotjs,
  siNumpy,
  siOpencv,
  siPandas,
  siPostgresql,
  siPosthog,
  siPytorch,
  siPython,
  siReact,
  siRedis,
  siScikitlearn,
  siStreamlit,
  siTypescript,
  siVercel,
} from "simple-icons";
import { skillGroups } from "@/content/skills";
import { cn } from "@/lib/cn";

// Logo wall: one flat grid of square tiles, no group headings. Each tile is
// the real brand mark (ink at rest, official colour on hover) (a neutral Phosphor glyph for
// concepts simple-icons doesn't cover) over its name in mono. The order
// follows skillGroups so what leads the work comes first, but nothing is
// labelled or ranked. Official colours live as --brand-* token pairs in
// folio/colors.css.

const TABLEAU_PATH =
  "M11.25 7h1.5v4.25H17v1.5h-4.25V17h-1.5v-4.25H7v-1.5h4.25ZM11.5 .5h1v2h2v1h-2v2h-1v-2h-2v-1h2ZM11.5 18.5h1v2h2v1h-2v2h-1v-2h-2v-1h2ZM.5 11.5h2v-2h1v2h2v1h-2v2h-1v-2h-2ZM18.5 11.5h2v-2h1v2h2v1h-2v2h-1v-2h-2Z";

type Brand = { path: string; cls: string; needsLightBacking?: boolean };

// Brand marks with their official-colour tokens. "Transformers" shares the
// Hugging Face mark because the library is part of the HF ecosystem.
const BRAND: Record<string, Brand> = {
  "Next.js": { path: siNextdotjs.path, cls: "text-brand-nextdotjs" },
  FastAPI: { path: siFastapi.path, cls: "text-brand-fastapi" },
  Flask: { path: siFlask.path, cls: "text-brand-flask" },
  React: { path: siReact.path, cls: "text-brand-react" },
  Leaflet: { path: siLeaflet.path, cls: "text-brand-leaflet" },
  TypeScript: { path: siTypescript.path, cls: "text-brand-typescript" },
  JavaScript: { path: siJavascript.path, cls: "text-brand-javascript" },
  PostHog: {
    path: siPosthog.path,
    cls: "text-brand-posthog",
    needsLightBacking: true,
  },
  Streamlit: { path: siStreamlit.path, cls: "text-brand-streamlit" },
  Vercel: { path: siVercel.path, cls: "text-brand-vercel" },
  Python: { path: siPython.path, cls: "text-brand-python" },
  PyTorch: { path: siPytorch.path, cls: "text-brand-pytorch" },
  "Scikit-Learn": { path: siScikitlearn.path, cls: "text-brand-scikitlearn" },
  Transformers: { path: siHuggingface.path, cls: "text-brand-huggingface" },
  OpenCV: {
    path: siOpencv.path,
    cls: "text-brand-opencv",
    needsLightBacking: true,
  },
  Redis: { path: siRedis.path, cls: "text-brand-redis" },
  NumPy: {
    path: siNumpy.path,
    cls: "text-brand-numpy",
    needsLightBacking: true,
  },
  "C++": {
    path: siCplusplus.path,
    cls: "text-brand-cplusplus",
    needsLightBacking: true,
  },
  PostgreSQL: { path: siPostgresql.path, cls: "text-brand-postgresql" },
  LangChain: { path: siLangchain.path, cls: "text-brand-langchain" },
  LangGraph: { path: siLanggraph.path, cls: "text-brand-langgraph" },
  Pandas: {
    path: siPandas.path,
    cls: "text-brand-pandas",
    needsLightBacking: true,
  },
  Docker: { path: siDocker.path, cls: "text-brand-docker" },
  MLflow: { path: siMlflow.path, cls: "text-brand-mlflow" },
  // Tableau is not in simple-icons: hand-drawn mark of its plus-sign grid.
  Tableau: { path: TABLEAU_PATH, cls: "text-brand-tableau" },
};

// Marks rest in the notebook's ink so the wall stays within the scene's
// palette. On hover the official brand colour fades in over the ink layer.
function SkillMark({ name }: { name: string }) {
  const brand = BRAND[name];
  if (!brand) {
    return (
      <span aria-hidden className="grid size-9 shrink-0 place-items-center">
        <ShapesIcon className="text-muted size-7" />
      </span>
    );
  }
  const glyph = (cls: string) => (
    <svg viewBox="0 0 24 24" className={cn("size-7 fill-current", cls)}>
      <path d={brand.path} />
    </svg>
  );
  return (
    <span
      aria-hidden
      className="grid size-9 shrink-0 *:col-start-1 *:row-start-1 *:grid *:size-full *:place-items-center *:rounded-(--radius-s)"
    >
      <span>{glyph("text-muted")}</span>
      <span
        className={cn(
          "opacity-0 transition-opacity duration-(--dur-fast) ease-(--ease-out) [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100",
          brand.needsLightBacking && "bg-(--brand-dark-mark-bg)"
        )}
      >
        {glyph(brand.cls)}
      </span>
    </span>
  );
}

export function Skills() {
  const all = skillGroups.flatMap((g) => g.skills);
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))] gap-3">
      {all.map((s) => (
        <li
          key={s}
          className="group border-line bg-surface text-body flex min-h-24 flex-col items-center justify-center gap-3 rounded-(--radius-s) border px-2 py-4 text-center"
        >
          <SkillMark name={s} />
          <span className="text-body font-mono text-xs leading-tight">{s}</span>
        </li>
      ))}
    </ul>
  );
}
