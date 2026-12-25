import NextStop, { TALK } from "@/components/NextStop";
import Trail from "@/components/Trail";

export default function NotFound() {
  return (
    <main id="main" className="edge grid min-h-[100svh] content-center gap-8 pt-[var(--nav-h)]">
      <Trail steps={[{ label: "404" }]} />
      <h1 className="t-display">Route not found.</h1>
      <p className="voice max-w-[32ch]">This address doesn&rsquo;t exist. Try one of these instead.</p>
      <NextStop
        tone="pink"
        stops={[
          { href: "/", title: "Back home", hint: "Start from the top.", label: "Wrong turn" },
          { href: "/shipyard", title: "Shipyard", hint: "Free tools to install." },
          TALK,
        ]}
      />
    </main>
  );
}
