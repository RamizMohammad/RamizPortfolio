"use client";

import { useCallback, useRef } from "react";
import Words from "@/components/Words";
import { profile } from "@/content/profile";
import { timeline } from "@/content/timeline";
import { findEgg } from "@/components/eggs";
import ExperienceOrbit, { type Stop } from "./ExperienceOrbit";
import SectionLabel from "./SectionLabel";

// Oldest first: the ring turns from where I started to where I am now.
const entries = [...timeline].sort((a, b) => (a.span?.[0] ?? 0) - (b.span?.[0] ?? 0));
const START = entries[0]?.span?.[0] ?? 2021;
const COMPANIES = new Set(entries.filter((t) => t.kind === "Work" || t.kind === "Internship").map((t) => t.org)).size;
const TONES = ["#b9a6f5", "#5fd3a4", "#ffcf3a", "#d4f25b", "#f47a9a"];
const pad = (n: number) => String(n).padStart(2, "0");

const stops: Stop[] = entries.map((t, i) => {
  const ongoing = !!t.span && t.span[1] === null;
  const current = ongoing && t.kind === "Work";
  const next = entries[i + 1];
  const badge =
    i === 0
      ? "First commit"
      : current
        ? "You are here"
        : t.kind === "Education"
          ? "Degree"
          : t.kind === "Freelance"
            ? "Side quest"
            : t.kind === "Internship" && next?.org === t.org
              ? "Got the offer"
              : t.kind === "Internship"
                ? "Level up"
                : null;
  return {
    t,
    n: pad(i + 1),
    of: pad(entries.length),
    current,
    badge,
    tone: TONES[i % TONES.length],
  };
});

/**
 * Experience as an orbit: every stop is a glass card on a ring around a glowing core, and scrolling
 * turns the ring from the first commit to today (ExperienceOrbit). The header keeps the odometer.
 */
export default function Experience() {
  const odo = useRef<HTMLDivElement>(null);

  // Odometer: years on the road, from the first stop to today (read on the client, so it never goes
  // stale). A callback ref, because the panel is drawn again when the orbit takes over the layout.
  const setOdo = useCallback((o: HTMLDivElement | null) => {
    odo.current = o;
    if (!o) return;
    const d = new Date();
    const now = d.getFullYear() + (d.getMonth() + (d.getDate() - 1) / 31) / 12;
    const value = Math.min(99.99, Math.max(0, now - START)).toFixed(2).padStart(5, "0");
    o.dataset.value = value;
    o.querySelectorAll<HTMLElement>("[data-digit]").forEach((col) => {
      col.style.setProperty("--n", value[Number(col.dataset.digit)]);
    });
    const sr = o.querySelector("[data-sr]");
    if (sr) sr.textContent = `${Number(value)} years on the road`;
  }, []);

  const leet = () => {
    const o = odo.current;
    if (!o || o.dataset.leet) return;
    o.dataset.leet = "1";
    const set = (v: string) => o.querySelectorAll<HTMLElement>("[data-digit]").forEach((c) => c.style.setProperty("--n", v[Number(c.dataset.digit)]));
    set("13.37");
    findEgg("leet");
    window.setTimeout(() => {
      set(o.dataset.value ?? "00.00");
      delete o.dataset.leet;
    }, 2800);
  };

  return (
    <section id="experience" aria-labelledby="experience-title" className="edge overflow-x-clip pb-6">
      <SectionLabel id="experience">Experience</SectionLabel>

      <ExperienceOrbit
        stops={stops}
        text={
          <div className="grid gap-6">
            <p className="t-label" data-reveal>
              Experience · <span className="text-pink-deep">The orbit so far</span>
            </p>
            <h2 id="experience-title" className="t-display split" data-reveal>
              <span className="block">
                <Words text="Miles" />
              </span>
              <span className="block pl-[0.5em]">
                <Words text="travelled" />
                <span aria-hidden="true" className="ml-[0.04em] inline-block h-[0.14em] w-[0.14em] bg-pink-deep" />
              </span>
            </h2>
            <p className="orbit-blurb voice-sm muted ink-in max-w-[46ch]" data-reveal>
              Building since 2021: my own products first, then freelance Android, a B.Tech in AI and ML, internships at Bluestock and Moglix, and now software engineer at Moglix.
            </p>
          </div>
        }
        side={
          <div className="orbit-side grid justify-items-start gap-5">
            <div
              ref={setOdo}
              onClick={leet}
              className="odo w-[min(100%,330px)] cursor-pointer select-none rotate-[1.5deg] rounded-[20px] border-[1.5px] border-ink bg-ink p-5 text-card shadow-[6px_6px_0_0_var(--color-pink-deep)]"
              data-reveal
            >
              <span data-sr className="sr-only" />
              <div className="t-micro flex justify-between gap-4 opacity-80" aria-hidden="true">
                <span>Odometer</span>
                <span>Since {Math.floor(START)}</span>
              </div>
              <div className="my-3.5 flex items-end gap-1.5" aria-hidden="true">
                {"00.00".split("").map((ch, i) =>
                  ch === "." ? (
                    <span key={i} className="pb-1 font-display text-[28px] leading-none">
                      .
                    </span>
                  ) : (
                    <span key={i} className={`h-12 w-10 overflow-hidden rounded-md border-[1.5px] ${i === 4 ? "border-pink-deep bg-pink-deep text-[#121016]" : "border-[#3a3447] bg-[#1d1a24] text-[#f2eefb]"}`}>
                      <span data-digit={i} className="odo-col block" style={{ ["--i" as string]: i }}>
                        {Array.from({ length: 10 }, (_, d) => (
                          <span key={d} className="block h-[45px] text-center font-display text-[30px] leading-[45px]">
                            {d}
                          </span>
                        ))}
                      </span>
                    </span>
                  ),
                )}
                <span className="t-label pb-1 pl-1 normal-case opacity-80">yrs</span>
              </div>
              <div className="t-micro flex justify-between gap-4" aria-hidden="true">
                <span>
                  {entries.length} stops · {COMPANIES} companies
                </span>
                <span className="flex items-center gap-1.5 text-pink">
                  <span className="dot pulse !h-1.5 !w-1.5 !bg-pink" /> Still going
                </span>
              </div>
            </div>
            <a href={profile.resume} className="t-label border-b-[1.5px] border-ink pb-1 hover:text-blue">
              Download résumé ↓
            </a>
          </div>
        }
      />
    </section>
  );
}
