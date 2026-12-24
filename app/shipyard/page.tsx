import NextStop, { TALK } from "@/components/NextStop";
import Trail from "@/components/Trail";
import Store from "@/components/shipyard/Store";
import { storeApps } from "@/content/store";
import { abs, breadcrumbLd, JsonLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Shipyard: free developer tools",
  description: "Free tools by Mohammad Ramiz: VS Code extensions for Python and secret scanning, FastAPI libraries, Android and folder backup, and self-hosted Docker deploys.",
  path: "/shipyard",
});

export default function ShipyardPage() {
  const apps = storeApps.filter((a) => a.kind === "app").length;
  const vscode = storeApps.filter((a) => a.kind === "vscode").length;
  const pip = storeApps.filter((a) => a.kind === "pip").length;
  const chrome = storeApps.filter((a) => a.kind === "chrome").length;
  const docker = storeApps.filter((a) => a.kind === "docker").length;
  return (
    <main id="main" className="edge pb-24 pt-[var(--nav-h)]">
      <JsonLd
        data={[
          breadcrumbLd(["Shipyard", "/shipyard"]),
          { "@type": "ItemList", itemListElement: storeApps.map((a, i) => ({ "@type": "ListItem", position: i + 1, name: a.name, url: abs(`/shipyard/${a.slug}`) })) },
        ]}
      />
      <header className="grid gap-6 pb-14 pt-20 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="grid gap-5">
          <Trail steps={[{ label: "shipyard" }]} />
          <h1 className="t-display">Shipyard</h1>
        </div>
        <div className="grid max-w-[40ch] gap-4">
          <p className="voice-sm">Desktop apps for Windows, Mac and Linux, VS Code extensions, Python libraries, Chrome extensions and Docker images I build. All free, no sign-in.</p>
          <p className="flex flex-wrap gap-2">
            <span className="t-micro rounded-full border-[1.5px] border-ink bg-card px-3 py-1.5">{apps} apps</span>
            {vscode > 0 && <span className="t-micro rounded-full border-[1.5px] border-ink bg-card px-3 py-1.5">{vscode} VS Code extensions</span>}
            {pip > 0 && <span className="t-micro rounded-full border-[1.5px] border-ink bg-card px-3 py-1.5">{pip} Python libraries</span>}
            {chrome > 0 && <span className="t-micro rounded-full border-[1.5px] border-ink bg-card px-3 py-1.5">{chrome} Chrome {chrome === 1 ? "extension" : "extensions"}</span>}
            {docker > 0 && <span className="t-micro rounded-full border-[1.5px] border-ink bg-card px-3 py-1.5">{docker} Docker {docker === 1 ? "image" : "images"}</span>}
            <span className="t-micro rounded-full border-[1.5px] border-ink bg-lime px-3 py-1.5">All free</span>
          </p>
        </div>
      </header>
      <Store apps={storeApps} />
      <NextStop
        tone="lime"
        stops={[
          { href: "/guides", title: "Read a guide", hint: "Fix the problems these tools are built for, step by step." },
          { href: "/#work", title: "How they’re built", hint: "Open the projects in their editor." },
          TALK,
        ]}
      />
    </main>
  );
}
