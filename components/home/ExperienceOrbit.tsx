"use client";

import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { findEgg } from "@/components/eggs";
import { lensTags } from "@/content/lens";
import type { TimelineEntry } from "@/content/timeline";
import type { Orbit, OrbitCard, Theme } from "./orbit/scene";

export type Stop = { t: TimelineEntry; n: string; of: string; current: boolean; badge: string | null; tone: string };

type Mode = "list" | "orbit";

/** Reads a font stack from the page, so the card textures use the site's own faces. */
function fontStack(name: string, fallback: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

let gl: boolean | null = null;
/** The page's colours right now, for the card textures and outlines. */
function themeNow(): Theme {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string, f: string) => cs.getPropertyValue(n).trim() || f;
  return { card: v("--color-card", "#ffffff"), ink: v("--color-ink", "#121016"), muted: v("--color-muted", "#55516a"), shadow: v("--color-ink", "#121016") };
}

function webgl() {
  if (gl === null) {
    try {
      const c = document.createElement("canvas");
      gl = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      gl = false;
    }
  }
  return gl;
}

const WIDE = "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
/** Wide screen, motion allowed, WebGL available. Decided at hydration, before the visitor gets here. */
const wantsOrbit = () => window.matchMedia(WIDE).matches && webgl();

/**
 * The Experience orbit. On wide screens with motion allowed and WebGL available, the whole section
 * pins: the heading, odometer and stop list sit in a column on the left, and scrolling travels a
 * three.js helix of cards round a vertical particle EXPERIENCE on the right (orbit/scene.ts).
 * three.js is only fetched once the section is near. Everywhere else, and for screen readers always,
 * the heading sits on top and the stops are a plain list.
 */
export default function ExperienceOrbit({ stops, text, side }: { stops: Stop[]; text: ReactNode; side: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const aside = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const orbit = useRef<Orbit | null>(null);
  const wide = useSyncExternalStore(subscribe, wantsOrbit, () => false);
  const [failed, setFailed] = useState(false);
  const mode: Mode = wide && !failed ? "orbit" : "list";
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (mode !== "orbit") return;
    const r = root.current;
    const st = stage.current;
    const cv = canvas.current;
    if (!r || !st || !cv) return;
    let disposed = false;
    let o: Orbit | null = null;
    let visible = false;
    let raf = 0;

    const progress = () => {
      const span = r.offsetHeight - st.offsetHeight;
      const top = r.getBoundingClientRect().top - parseFloat(getComputedStyle(st).top || "0");
      const k = span > 0 ? Math.min(1, Math.max(0, -top / span)) : 0;
      return k * (stops.length - 1);
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => o?.setProgress(progress()));
    };
    // Centre the scene in the space right of the column.
    const size = () => {
      const w = st.clientWidth;
      const h = st.clientHeight;
      const col = aside.current ? aside.current.getBoundingClientRect().right - st.getBoundingClientRect().left : 0;
      o?.resize(w, h, col / 2);
    };
    const run = () => o?.setRunning(visible && !document.hidden);

    // The heading column is re-rendered here after the page's reveal-on-scroll observer has run, so
    // reveal it ourselves when the stage comes into view.
    const reveal = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      st.querySelectorAll("[data-reveal]:not(.in)").forEach((el) => el.classList.add("in"));
      reveal.disconnect();
    });
    reveal.observe(st);

    // Load three.js and build the scene once the section is within a screen of the viewport.
    const near = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting || o || disposed) return;
        near.disconnect();
        await document.fonts.ready;
        const { createOrbit } = await import("./orbit/scene");
        if (disposed) return;
        const fonts = { display: fontStack("--font-display", "Impact, sans-serif"), sans: fontStack("--font-sans", "system-ui, sans-serif"), mono: fontStack("--font-mono", "monospace") };
        const cards: OrbitCard[] = stops.map((s) => ({
          n: s.n,
          of: s.of,
          kind: s.current ? "Now" : s.t.kind,
          title: s.t.title,
          org: s.t.org,
          period: s.t.period,
          points: s.t.points,
          tags: s.t.tags ?? [],
          badge: s.badge,
          tone: s.tone,
        }));
        try {
          o = createOrbit(cv, cards, fonts, themeNow(), setActive);
        } catch {
          setFailed(true);
          return;
        }
        orbit.current = o;
        size();
        o.setProgress(progress());
        run();
        setReady(true);
      },
      { rootMargin: "100% 0px" },
    );
    near.observe(r);
    // Only draw while the stage is on screen.
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      run();
    });
    seen.observe(st);
    const ro = new ResizeObserver(size);
    ro.observe(st);
    // Repaint the cards when the theme toggles.
    const mo = new MutationObserver(() => o?.setTheme(themeNow()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", run);
    return () => {
      disposed = true;
      reveal.disconnect();
      near.disconnect();
      seen.disconnect();
      ro.disconnect();
      mo.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", run);
      o?.dispose();
      orbit.current = null;
    };
  }, [mode, stops]);

  /** Scroll so the ring turns to stop i. */
  const jump = (i: number) => {
    const r = root.current;
    const st = stage.current;
    if (!r || !st) return;
    const span = r.offsetHeight - st.offsetHeight;
    const top = r.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(st).top || "0");
    window.scrollTo({ top: top + (span * i) / Math.max(1, stops.length - 1) + 2, behavior: "smooth" });
  };

  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const o = orbit.current;
    if (!o) return;
    const r = e.currentTarget.getBoundingClientRect();
    const hit = o.pick(e.clientX - r.left, e.clientY - r.top);
    if (typeof hit !== "number") return;
    if (hit === active) findEgg("honk");
    else jump(hit);
  };

  const now = stops[active];

  return (
    <div ref={root} data-mode={mode} className="orbit relative" style={{ ["--n" as string]: stops.length }}>
      {mode === "orbit" ? (
        <div ref={stage} className="orbit-stage overflow-hidden">
          <canvas ref={canvas} onClick={onClick} className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`} aria-hidden="true" />
          {!ready && <p className="t-label muted absolute inset-y-0 right-0 grid w-[62%] place-items-center">Warming up the orbit…</p>}

          {/* The section's own heading, odometer and stops, pinned beside the scene. */}
          <div ref={aside} className="orbit-aside absolute inset-y-0 left-[var(--edge)] z-[1] grid w-[min(440px,34vw)] content-center gap-7">
            {text}
            <nav aria-label="Experience stops" className="grid gap-2.5 font-mono">
              <p className="t-micro muted">Where have I been?</p>
              <ol className="grid gap-1">
                {stops.map((s, i) => (
                  <li key={s.n}>
                    <button
                      type="button"
                      onClick={() => jump(i)}
                      aria-current={i === active ? "step" : undefined}
                      className={`group flex w-fit max-w-full items-baseline gap-2 rounded-full border-[1.5px] px-2.5 py-1 text-left text-[12px] uppercase tracking-[0.08em] transition-colors duration-300 ${i === active ? "border-ink bg-[var(--tone)] text-[#121016]" : "border-transparent text-muted hover:text-ink"}`}
                      style={{ ["--tone" as string]: s.tone }}
                    >
                      <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-0.5">{i === active ? "→" : "–"}</span>
                      <span className="truncate">
                        {Math.floor(s.t.span?.[0] ?? 0)} · {s.t.org}
                        {s.current ? " · now" : s.t.org !== s.t.kind ? ` · ${s.t.kind}` : ""}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
            {side}
          </div>
          <p className="t-micro absolute right-[var(--edge)] top-6 z-[1] rounded-full border-[1.5px] border-ink bg-card px-3 py-1.5 font-mono" aria-hidden="true">
            {now.n} / {now.of} · {Math.floor(now.t.span?.[0] ?? 0)} · scroll ↓
          </p>
          <p className="sr-only" aria-live="polite">
            {now.t.title} at {now.t.org}, {now.t.period}
          </p>
        </div>
      ) : (
        <div className="grid gap-10 pb-12 pt-16 lg:grid-cols-[1fr_auto] lg:items-start">
          {text}
          {side}
        </div>
      )}

      {/* The stops as plain cards: the layout on phones and with reduced motion, and what screen readers get. */}
      <ol className={mode === "orbit" ? "sr-only" : "orbit-list grid gap-5"}>
        {stops.map((s) => (
          <li key={s.n}>
            <article className="orbit-card relative grid gap-4 rounded-[24px] border-[1.5px] border-ink bg-card p-6 md:p-7" style={{ ["--tone" as string]: s.tone }} data-reveal>
              <div className="t-micro flex items-center justify-between gap-3 font-mono tracking-[0.14em]">
                <span className="rounded-full border-[1.5px] border-ink bg-[var(--tone)] px-2.5 py-1 text-[#121016]">→ {s.current ? "Now" : s.t.kind}</span>
                <span className="muted">
                  {s.n} / {s.of}
                </span>
              </div>
              {s.badge && <span className="t-micro w-fit rotate-[2deg] rounded-full border-[1.5px] border-ink bg-sun px-3 py-1 font-mono text-[#121016]">★ {s.badge}</span>}
              <div className="grid gap-1.5">
                <h3 className="font-display text-[clamp(30px,7vw,44px)] uppercase leading-[0.95]">{s.t.title}</h3>
                <p className="t-label font-mono normal-case tracking-[0.06em]">
                  <span className="font-semibold">{s.t.org}</span> <span className="muted">· {s.t.period}</span>
                </p>
              </div>
              <ul className="grid gap-1.5 text-[15.5px] leading-snug">
                {s.t.points.map((p) => (
                  <li key={p} className="grid grid-cols-[20px_1fr]" data-lens-tags={lensTags(p)}>
                    <span aria-hidden="true">→</span>
                    {p}
                  </li>
                ))}
              </ul>
              {s.t.tags && (
                <ul className="flex flex-wrap gap-1.5" aria-label="Technologies">
                  {s.t.tags.map((tag) => (
                    <li key={tag} className="t-micro rounded-full border-[1.5px] border-ink px-2.5 py-1 font-mono">
                      {tag}
                    </li>
                  ))}
                </ul>
              )}
            </article>
          </li>
        ))}
      </ol>
    </div>
  );
}
