/** How-to guides at /guides/<slug>. Each one's text is a component in components/guides/, listed in app/guides/[slug]/page.tsx. */
export type Guide = {
  slug: string;
  /** The page's heading. */
  title: string;
  /** For the browser tab and search results; " — Mohammad Ramiz" is added, so keep it near 43 characters. */
  seoTitle: string;
  description: string;
  /** Two or three words for the share image and the card. */
  short: string;
  published: string;
  modified: string;
  about: string[];
  tone: "pink" | "lime" | "blue" | "sun" | "violet" | "mint";
  /** The Shipyard app it goes with. */
  app: string;
};

export const guides: Guide[] = [
  {
    slug: "fastapi-memory-leak",
    title: "How to find a memory leak in a FastAPI app",
    seoTitle: "How to find a FastAPI memory leak",
    description: "Tell a real leak from normal growth, find the endpoint and the exact line with tracemalloc, and fix it. With measured memory numbers and what tracing costs.",
    short: "Find a FastAPI memory leak",
    published: "2026-12-25",
    modified: "2026-12-25",
    about: ["FastAPI", "Memory leak", "tracemalloc", "Python"],
    tone: "pink",
    app: "leakyspanner",
  },
  {
    slug: "serve-react-from-fastapi",
    title: "How to serve a React app from FastAPI",
    seoTitle: "How to serve a React app from FastAPI",
    description: "Serve a Vite build and your API from one server: app.frontend() on FastAPI 0.138 and later, a safe catch-all for older versions, and one-command dev.",
    short: "Serve React from FastAPI",
    published: "2026-12-25",
    modified: "2026-12-25",
    about: ["FastAPI", "React", "Vite", "Single-page application"],
    tone: "blue",
    app: "fastreact",
  },
  {
    slug: "back-up-android-phone-to-pc-without-root",
    title: "How to back up an Android phone to a PC without root",
    seoTitle: "Back up Android to a PC without root",
    description: "What a computer can copy from a stock Android phone over USB, what it can't, why adb backup now gives an empty file, and what to export by hand before a reset.",
    short: "Android backup, no root",
    published: "2026-12-25",
    modified: "2026-12-25",
    about: ["Android", "Backup", "Android Debug Bridge"],
    tone: "sun",
    app: "snapy",
  },
];

export const getGuide = (slug: string) => guides.find((g) => g.slug === slug);
