# Ansh Bhavsar Portfolio

Personal portfolio built with Next.js App Router, React, TypeScript, Tailwind CSS,
Motion, and Three.js.

## Development

```sh
npm ci
npm run dev
npm run ci
```

`npm run ci` checks formatting, lint, types, and the production build. The npm
install, dev, and build scripts copy the PDF.js runtime and worker into
`public/pdfjs/`.

Set `NEXT_PUBLIC_SITE_URL` to the canonical production URL. When it is unset,
the app uses `VERCEL_PROJECT_PRODUCTION_URL`, then `http://localhost:3000`.

## Routes

- `/` opens the mountain hero, About, Journey, selected work, toolkit, quotes, and contact.
- `/work` lists projects with filters. `/work/[slug]` shows an individual project.
- `/journey/[slug]` shows a role or education entry. `/contact` opens the contact form.
- `/resume` redirects to the PDF. Résumé links also open the in-page viewer.
- `/projects` and `/projects/[slug]` redirect to their `/work` equivalents.
- `/api/barcelona-match` provides the About section's match data.

## Source layout

- `src/app/` contains routes, metadata, the application shell, and font loading.
- `src/content/` contains portfolio copy and data.
- `src/components/home/` contains the hero, navigation rail, and homepage sections.
- `src/components/site/` contains shared UI, including the command palette and résumé viewer.
- `src/lib/landscape/` contains the heightfield renderer and scene presets.
- `src/styles/folio/` contains the shared palette, typography, spacing, and motion tokens.

Use the homepage's Atmosphere controls to check lighting, camera framing,
contours, and motion. The renderer includes an SVG fallback for browsers without WebGL.

## The Eight Thousanders — Between Earth and Sky

The homepage follows Cho Oyu, Everest, Annapurna and K2 before returning to
Gokyo at night. Open the mountain atlas from the summit indicator to explore
all fourteen peaks and change the light. Closing it restores the portfolio view.

The app serves preprocessed Copernicus elevation grids and Sentinel-2 masks
from `public/landscape/`. No geospatial API key or Python installation is needed
to run the site. See [the landscape guide](docs/landscape.md) for the offline
build, renderer, measurements, limitations and data credits.
