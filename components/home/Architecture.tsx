"use client";

import Words from "@/components/Words";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import ArchitectureDiagram, { LAYER_FILL } from "@/components/ArchitectureDiagram";
import { ARCHITECTURE as DOCKUP } from "@/content/dockup-docs";
import { featuredSystems } from "@/content/systems";
import { LAYERS, type ArchEdge, type ArchNode, type ArchStep, type Layer } from "@/content/types";
import SectionLabel from "./SectionLabel";

type Entry = { slug: string; name: string; logo?: string; map: { nodes: ArchNode[]; edges: ArchEdge[]; steps?: ArchStep[]; caption: string }; href: string; more: string };

/** Dockup has documentation instead of a case study, so its map comes from there. The rest are the featured systems. */
const ENTRIES: Entry[] = [
  { slug: "dockup", name: "Dockup", logo: "/images/logos/dockup.webp", map: DOCKUP, href: "/shipyard/dockup/docs", more: "Dockup documentation" },
  ...featuredSystems.filter((s) => s.slug !== "dockup").map((s) => ({ slug: s.slug, name: s.name, logo: s.logo, map: s.architecture!, href: `/work/${s.slug}`, more: `${s.name} case study` })),
];

/** The diagram is the object here; it gets the width of two columns because it is read, not glanced at. */
export default function Architecture() {
  const [active, setActive] = useState(ENTRIES[0].slug);
  const [hot, setHot] = useState<Layer | null>(null);
  const [layer, setLayer] = useState<Layer | null>(null);
  const s = ENTRIES.find((x) => x.slug === active)!;
  const used = new Set(s.map.nodes.map((n) => n.layer));

  return (
    <section id="architecture" aria-labelledby="architecture-title" className="edge">
      <SectionLabel id="architecture">Architecture</SectionLabel>
      <div className="grid min-h-[100svh] content-center gap-[41px] py-24 lg:grid-cols-[3fr_7fr]">
        <div className="grid content-start gap-8">
          <h2 id="architecture-title" className="t-h1 split" data-reveal>
            <Words text="Five layers, one system." />
          </h2>
          <p className="voice ink-in" data-reveal>
            Every system I build sits on five layers. Pick one and follow the data through it.
          </p>
          <div role="tablist" aria-label="Featured systems" className="flex flex-wrap gap-2">
            {ENTRIES.map((x) => (
              <button
                key={x.slug}
                role="tab"
                type="button"
                id={`tab-${x.slug}`}
                aria-selected={active === x.slug}
                aria-controls="arch-panel"
                onClick={() => setActive(x.slug)}
                className="btn-ghost"
              >
                {x.logo && <Image src={x.logo} alt="" width={22} height={22} className="-ml-1 h-[22px] w-[22px] rounded-[6px] bg-white object-cover" />}
                {x.name}
              </button>
            ))}
          </div>
          <ol className="t-label grid" aria-label="The five layers">
            {LAYERS.map((l, i) => (
              <li key={l.id} onPointerEnter={() => used.has(l.id) && setLayer(l.id)} onPointerLeave={() => setLayer(null)} className={`dash-t flex items-center justify-between py-2.5 transition-opacity ${used.has(l.id) ? "" : "opacity-40"} ${hot === l.id ? "underline decoration-dashed underline-offset-4" : ""}`}>
                <span className="flex items-center">
                  <span aria-hidden="true" className="mr-3 h-4 w-4 rounded-[5px] border-[1.5px] border-ink" style={{ background: LAYER_FILL[l.id] }} />
                  <span className="muted mr-3">L{i + 1}</span>
                  {l.label}
                </span>
                <span className="muted">{used.has(l.id) ? "In use" : "—"}</span>
              </li>
            ))}
          </ol>
        </div>
        <div id="arch-panel" role="tabpanel" aria-labelledby={`tab-${active}`} className="grid min-w-0 content-center gap-6" data-reveal>
          <ArchitectureDiagram key={s.slug} name={s.name} {...s.map} autoplay layer={layer} onHighlight={setHot} />
          <Link href={s.href} className="t-label link w-fit">
            {s.more} →
          </Link>
        </div>
      </div>
    </section>
  );
}
