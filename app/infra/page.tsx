/*
 * Live view of my servers, fed by infra/status-api through nginx. The endpoint comes from
 * NEXT_PUBLIC_INFRA_URL; without it the page shows a "not connected yet" card.
 */
import type { Metadata } from "next";
import LiveInfra from "@/components/infra/LiveInfra";

export const metadata: Metadata = {
  title: "Live infra",
  description: "The servers Mohammad Ramiz runs, live: the Docker services on each one behind nginx, whether each is up, and how hard every machine is working.",
  alternates: { canonical: "/infra" },
};

export default function InfraPage() {
  return (
    <main id="main" className="edge pb-24 pt-[var(--nav-h)]">
      <header className="grid gap-6 pb-14 pt-20 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="grid gap-5">
          <p className="t-label muted">~/infra</p>
          <h1 className="t-display">Live infra</h1>
        </div>
        <p className="voice-sm max-w-[42ch]">
          The servers I run myself: Docker services behind nginx, watched by Beszel. This page reads them live, so what you see is what is running right now.
        </p>
      </header>
      <LiveInfra url={process.env.NEXT_PUBLIC_INFRA_URL} />
    </main>
  );
}
