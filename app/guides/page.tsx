import Link from "next/link";
import { guides, type Guide } from "@/content/guides";
import { abs, breadcrumbLd, JsonLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Guides: Python, FastAPI and Android",
  description: "Step-by-step guides with code that was run first: finding a FastAPI memory leak, serving React from FastAPI, and backing up an Android phone without root.",
  path: "/guides",
});

const TONE: Record<Guide["tone"], string> = { pink: "bg-pink", lime: "bg-lime", blue: "bg-blue text-card", sun: "bg-sun", violet: "bg-violet", mint: "bg-mint" };

export default function GuidesPage() {
  return (
    <main id="main" className="edge pb-24 pt-[var(--nav-h)]">
      <JsonLd
        data={[
          breadcrumbLd(["Guides", "/guides"]),
          { "@type": "ItemList", itemListElement: guides.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: g.title, url: abs(`/guides/${g.slug}`) })) },
        ]}
      />
      <header className="grid gap-6 pb-14 pt-20 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="grid gap-5">
          <p className="t-label muted">~/guides</p>
          <h1 className="t-display">Guides</h1>
        </div>
        <p className="voice-sm max-w-[42ch]">Problems I ran into while building my own tools, and how to solve them.</p>
      </header>
      <ul className="grid gap-5 lg:grid-cols-3">
        {guides.map((g) => (
          <li key={g.slug} className="grid">
            <Link href={`/guides/${g.slug}`} className="group grid grid-rows-[auto_1fr] overflow-hidden rounded-[24px] border-[1.5px] border-ink bg-card transition-transform duration-300 hover:-translate-y-1">
              <h2 className={`t-h2 flex min-h-[190px] items-end border-b-[1.5px] border-ink p-6 !text-[clamp(30px,2.8vw,42px)] ${TONE[g.tone]}`}>{g.title}</h2>
              <span className="grid content-between gap-6 p-6">
                <span className="text-[15.5px] leading-snug">{g.description}</span>
                <span className="t-label group-hover:text-blue">Read the guide →</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
