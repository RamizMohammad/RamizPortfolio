import Image from "next/image";
import Link from "next/link";
import Words from "@/components/Words";
import { storeApps, type StoreApp } from "@/content/store";
import SectionLabel from "./SectionLabel";
import ServerCards from "./ServerCards";

const TONE: Record<StoreApp["tone"], string> = { pink: "bg-pink", lime: "bg-lime", blue: "bg-blue text-card", sun: "bg-sun", violet: "bg-violet", mint: "bg-mint" };
const KIND: Record<StoreApp["kind"], string> = { app: "Desktop app", vscode: "VS Code", pip: "Python library", chrome: "Chrome", docker: "Docker image" };

function Icon({ a }: { a: StoreApp }) {
  const box = "h-12 w-12 rounded-[14px] border-[1.5px] border-[#121016] bg-white";
  return a.logo ? (
    <Image src={a.logo.src} alt="" width={a.logo.width} height={a.logo.height} className={`${box} object-cover`} />
  ) : (
    <span aria-hidden="true" className={`${box} grid place-items-center font-display text-[26px] text-[#121016]`}>
      {a.name[0].toUpperCase()}
    </span>
  );
}

/** A row's heading: what it is, and a link to the page that has the rest. */
function RowHead({ title, note, href, cta }: { title: string; note: string; href: string; cta: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="grid gap-1">
        <h3 className="t-h2 !text-[28px]">{title}</h3>
        <p className="t-micro muted">{note}</p>
      </div>
      <Link href={href} className="t-label link">
        {cta}
      </Link>
    </div>
  );
}

/** Below the commit log: the servers I run, live, and the things I've shipped that anyone can install. */
export default function Running() {
  return (
    <section id="running" aria-labelledby="running-title" className="edge pb-24">
      <SectionLabel id="running">Live &amp; shipped</SectionLabel>
      <div className="grid gap-4 pb-12 pt-16 lg:grid-cols-[1fr_auto] lg:items-end">
        <h2 id="running-title" className="t-h1 split" data-reveal>
          <Words text="Running & shipped." />
        </h2>
        <p className="voice-sm muted ink-in max-w-[44ch]" data-reveal>
          The servers I run myself, read live, and the apps and tools I&rsquo;ve put out for anyone to install.
        </p>
      </div>

      <div className="grid gap-12">
        <div className="pop-in grid gap-5" data-reveal>
          <RowHead title="Servers" note="Live from Beszel · tap one for the full view" href="/infra" cta="Live infra →" />
          <ServerCards url={process.env.NEXT_PUBLIC_INFRA_URL} />
        </div>

        {storeApps.length > 0 && (
          <div className="pop-in grid gap-5" data-reveal style={{ ["--rd" as string]: "120ms" }}>
            <RowHead title="Shipyard" note={`${storeApps.length} apps, extensions and libraries · all free`} href="/shipyard" cta="Open the Shipyard →" />
            <ul className="ship-row flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2">
              {storeApps.map((a) => (
                <li key={a.slug} className="shrink-0 snap-start">
                  <Link href={`/shipyard?app=${a.slug}`} className="group grid h-full w-[min(240px,70vw)] content-start gap-4 rounded-[24px] border-[1.5px] border-ink bg-card p-5 transition-transform duration-300 hover:-translate-y-1">
                    <span className="flex items-center gap-3">
                      <span className={`grid shrink-0 place-items-center rounded-[18px] border-[1.5px] border-ink p-1.5 transition-transform duration-300 group-hover:-rotate-6 ${TONE[a.tone]}`}>
                        <Icon a={a} />
                      </span>
                      <span className="grid min-w-0 gap-1">
                        <span className="truncate text-[17px] font-semibold leading-tight">{a.name}</span>
                        <span className={`t-micro w-fit rounded-full border-[1.5px] border-ink px-2 py-0.5 ${TONE[a.tone]}`}>{KIND[a.kind]}</span>
                      </span>
                    </span>
                    <span className="line-clamp-2 text-[14px] leading-snug">{a.tagline}</span>
                  </Link>
                </li>
              ))}
              <li className="shrink-0 snap-start">
                <Link href="/shipyard" className="grid h-full w-[min(200px,60vw)] place-content-center gap-2 rounded-[24px] border-[1.5px] border-ink bg-ink p-5 text-center text-card transition-transform duration-300 hover:-translate-y-1">
                  <span className="font-display text-[44px] leading-none">{storeApps.length}</span>
                  <span className="t-label">See them all →</span>
                </Link>
              </li>
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
