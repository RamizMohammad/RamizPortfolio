import Words from "@/components/Words";
import InfraBanner from "./InfraBanner";
import SectionLabel from "./SectionLabel";
import ShipyardBanner from "./ShipyardBanner";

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

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="pop-in grid" data-reveal>
          <InfraBanner url={process.env.NEXT_PUBLIC_INFRA_URL} />
        </div>
        <div className="pop-in grid" data-reveal style={{ ["--rd" as string]: "120ms" }}>
          <ShipyardBanner />
        </div>
      </div>
    </section>
  );
}
