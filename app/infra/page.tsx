/*
 * Live view of my servers, fed by infra/status-api through nginx. The endpoint comes from
 * NEXT_PUBLIC_INFRA_URL; without it the page shows a "not connected yet" card.
 */
import { pageMeta } from "@/lib/seo";
import NextStop, { TALK } from "@/components/NextStop";
import Trail from "@/components/Trail";
import LiveInfra from "@/components/infra/LiveInfra";

export const metadata = pageMeta({
  title: "Live server status",
  description: "The servers Mohammad Ramiz runs himself, in real time: which Docker services are up behind nginx, and how hard each machine is working.",
  path: "/infra",
});

export default function InfraPage() {
  return (
    <main id="main" className="edge pb-24 pt-[var(--nav-h)]">
      <header className="grid gap-6 pb-14 pt-20 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="grid gap-5">
          <Trail steps={[{ label: "infra" }]} />
          <h1 className="t-display">Live infra</h1>
        </div>
        <p className="voice-sm max-w-[42ch]">
          The servers I run myself: Docker services behind nginx, watched by Beszel. This page reads them live, so what you see is what is running right now.
        </p>
      </header>
      <LiveInfra url={process.env.NEXT_PUBLIC_INFRA_URL} />
      <NextStop
        tone="mint"
        stops={[
          { href: "/#architecture", title: "See how it fits together", hint: "Pick a system and follow the data through it, one step at a time." },
          { href: "/shipyard/dockup", title: "Dockup", hint: "My self-hosted push-to-deploy tool for Docker Compose." },
          TALK,
        ]}
      />
    </main>
  );
}
