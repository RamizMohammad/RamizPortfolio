# mohammadramiz.in

Personal portfolio of Mohammad Ramiz, a backend software engineer. A bold, playful site: a giant condensed wordmark over a waving pink ribbon, cartoon stickers of a backend engineer's tools floating around it, pill controls, and each project on its own flat colour block.

## Stack

Next.js 16 (App Router, static) · React 19 · TypeScript · Tailwind CSS 4 · Radix UI. No 3D and no animation library: the ribbon is a 2D canvas, everything else is CSS.

## Run

```bash
npm install
npm run dev
```

`npm run check` runs lint, type checks and a production build.

## Where things live

| Path | What |
| --- | --- |
| `db/` | The Postgres schema and seed for all site content, and how to update it (see `db/README.md`). |
| `content/` | Typed access to the content; `data.json` is the snapshot pulled from the database before each build. |
| `content/seo.ts` | The title, description and page copy search engines see for each app and case study. |
| `content/dockup-docs.ts` | Dockup's documentation, shown at `/shipyard/dockup/docs`. Update `RELEASE` and `MODIFIED` with each release. |
| `content/guides.ts` | The how-to guides at `/guides`; each one's text is in `components/guides/`. |
| `lib/firebase.ts`, `components/Analytics.tsx` | Firebase Analytics: runs on the live domain only, after the page is idle. |
| `lib/seo.tsx`, `lib/og.tsx` | Page metadata, structured data and the share images. |
| `components/home/` | The home page sections, in page order in `app/page.tsx`. |
| `components/` | Shared pieces: header, command palette (⌘K), terminal, architecture diagram, footer. |
| `app/globals.css` | The design tokens and the few classes the whole site is built from. |
| `public/images/` | Optimised WebP images: portrait, logos, product screenshots, certificates. |

## Design rules

- **Colours:** lavender paper `#ebe8f6`, ink `#121016`, white cards, and candy accents used as flat blocks: pink `#f47a9a`, lime `#d4f25b`, blue `#2f5bea`, sun `#ffcf3a`, violet `#b9a6f5`, mint `#5fd3a4`.
- **Type:** Anton for display (always uppercase, tight leading), Inter for everything else; `.voice` is the large sentence-case line, `.t-label` the small uppercase one.
- **Controls:** pills only — `.btn-pill` (ink) for the main action, `.btn-ghost` (white, ink outline) for the rest.
- **Hero:** the wordmark letters slide in as slices; stickers (`components/hero/Stickers.tsx`) pop in and bob; the ribbon (`components/hero/Ribbon.tsx`) waves behind. A pause button stops all looping motion, and reduced motion shows a still frame.

## Adding a project

Add an entry to `content/systems.ts`. Public entries get a case study at `/work/<slug>` automatically. Add an `architecture` block (nodes on a small grid, each tagged with a layer) to feature it in the Architecture section, and a `screen` to show a screenshot of the live product.

## Being found in search

- Every page sets its metadata with `pageMeta()`. Without it a page inherits the home page's share title and link.
- Every Shipyard app gets a page at `/shipyard/<slug>` automatically. Add an entry in `content/seo.ts` to write its search title and text; without one it uses the tagline.
- Add a guide by adding a row to `content/guides.ts`, its text in `components/guides/`, and a line in `BODY` in `app/guides/[slug]/page.tsx`. Run the code in it first.
- AI agents get a Markdown version of every page: `/<page>.md`, or the page itself requested with `Accept: text/markdown`. `lib/markdown.ts` writes it from the page's own component, so there is nothing to keep in sync. Add a new page to `PAGES` in `lib/agent-pages.tsx` and to `next.config.ts`. `/llms.txt` lists them all.
- The sitemap, share images and structured data follow from those files. Never add ratings or reviews that don't exist.

## Deploying (Vercel)

`vercel.json` sets the framework to Next.js, which overrides the project's old Vite preset (that
preset looked for a `dist` folder and failed with `STATIC_BUILD_NO_OUT_DIR`). In the Vercel project
settings, leave **Output Directory** empty / default. Optionally add `PORTFOLIO_DB_KEY` under
Environment Variables so each deploy pulls the latest content from the database (see `db/README.md`).
