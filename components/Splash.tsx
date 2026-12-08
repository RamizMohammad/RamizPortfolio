"use client";

import { useEffect } from "react";
import { achievements } from "@/content/achievements";
import { publicSystems } from "@/content/systems";
import { timeline } from "@/content/timeline";

const KEY = "ramiz-splash";
/** When the curtains have cleared, in ms from navigation start. Matches the CSS timings in globals.css. */
const END = 2300;
/** When the curtains start to lift and the hero's entrance starts playing behind them. */
const LIFT = 1400;

// The boot log: each line ticks in as the counter passes its threshold. Counts come from the content.
const LOG = [
  { at: 8, text: "connecting to portfolio db" },
  { at: 30, text: `loading ${publicSystems.length} systems` },
  { at: 52, text: `loading ${timeline.length} roles` },
  { at: 72, text: `loading ${achievements.length} achievements` },
  { at: 92, text: "warming up the cursor" },
];

/**
 * Runs in <head> before first paint: the splash shows once per visit, never with reduced motion.
 * It hands over to the page at a fixed time even if the page's JavaScript is slow or never runs.
 */
export const splashScript = `try{var d=document.documentElement;if(!sessionStorage.getItem('${KEY}')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){d.dataset.splash='on';sessionStorage.setItem('${KEY}','1');setTimeout(function(){if(d.dataset.splash==='on')d.dataset.splash='lift'},${LIFT});setTimeout(function(){if(d.dataset.splash!=='done')d.dataset.splash='done'},${END})}}catch(e){}`;

/**
 * A short boot screen: the mascot pops in, a counter runs to 100 while boot-log lines tick off, then
 * a paper and a lime curtain sweep up to reveal the hero, whose entrance plays only then.
 *
 * Everything runs on CSS from the first paint (globals.css, "Splash"), so it never waits for this
 * component to hydrate. React only adds the skip: click or any key lifts it straight away.
 */
export default function Splash() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.splash !== "on") return;
    const skip = () => {
      if (root.dataset.splash !== "done") root.dataset.splash = "done";
    };
    window.addEventListener("pointerdown", skip, { once: true });
    window.addEventListener("keydown", skip, { once: true });
    return () => {
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
    };
  }, []);

  return (
    <div className="splash fixed inset-0 z-[500]" aria-hidden="true">
      {/* Curtains: paper on top, lime peeking below it as they sweep up */}
      <div className="splash-curtain splash-lime absolute inset-0 bg-lime" />
      <div className="splash-curtain splash-ink absolute inset-0 grid place-items-center bg-paper">
        <div className="splash-content grid w-[min(560px,88vw)] gap-8">
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- shown before the page is interactive; a plain img loads soonest */}
            <img src="/images/mascot-face.webp" alt="" width={88} height={88} className="splash-face h-[72px] w-[72px] rounded-full border-[2px] border-ink bg-sun md:h-[88px] md:w-[88px]" />
            <div className="grid gap-1">
              <p className="t-h2">Mohammad Ramiz</p>
              <p className="t-label muted">Booting portfolio…</p>
            </div>
          </div>
          <div className="grid gap-4 md:flex md:items-end md:justify-between md:gap-6">
            {/* The digits are drawn by CSS (an animated counter), not text, so they cost no re-renders. */}
            <p className="splash-count font-display text-[clamp(96px,22vw,200px)] leading-[0.8] tabular-nums" />
            <ul className="grid gap-1.5 pb-2 font-mono text-[12px] md:text-right md:text-[13px]">
              {LOG.map((l) => (
                <li key={l.text} className="splash-log" style={{ ["--at" as string]: l.at }}>
                  <span className="muted">$ </span>
                  {l.text}… <span className="text-pink-deep">ok</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="h-2 overflow-hidden rounded-full border-[1.5px] border-ink">
            <div className="splash-bar h-full rounded-full bg-pink-deep" />
          </div>
          <p className="t-micro muted">Click or press any key to skip</p>
        </div>
      </div>
    </div>
  );
}
