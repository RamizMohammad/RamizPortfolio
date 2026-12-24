"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/*
 * Sections far from the screen are skipped until they come near (see "performance" in globals.css) and
 * stand in as empty boxes of a guessed height. With guesses, a link to a section lands in the wrong place
 * and the page stretches under a fast scroll. So at the visitor's first move, each section is laid out one
 * time, one by one while the browser is idle, and its real height is remembered from then on. Loading the
 * page costs nothing extra.
 */
const FIRST_MOVE = ["pointermove", "pointerdown", "touchstart", "wheel", "scroll", "keydown"] as const;
const frame = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
const idle = () => new Promise<void>((r) => (typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(() => r(), { timeout: 1500 }) : window.setTimeout(r, 60)));

export default function SectionSizes() {
  const pathname = usePathname();
  useEffect(() => {
    const all = () => [...document.querySelectorAll<HTMLElement>("main > section")];
    const show = (s: HTMLElement) => (s.style.contentVisibility = "visible");
    const rest = (s: HTMLElement) => s.style.removeProperty("content-visibility");
    let run = 0;
    let done = false;

    const oneByOne = async () => {
      const mine = ++run;
      done = false;
      for (const s of all()) {
        await idle();
        if (mine !== run) return;
        show(s);
        await frame();
        rest(s);
      }
      done = true;
    };
    /** Someone is going to a section right now: lay them all out before the browser works out where it is. */
    const atOnce = () => {
      const mine = ++run;
      done = true;
      const sections = all();
      sections.forEach(show);
      void document.documentElement.offsetHeight;
      frame().then(() => mine === run && sections.forEach(rest));
    };

    const target = window.location.hash.length > 1 && document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    if (target) {
      atOnce();
      target.scrollIntoView({ behavior: "instant" });
    }
    const start = () => {
      FIRST_MOVE.forEach((t) => window.removeEventListener(t, start));
      if (!done) oneByOne();
    };
    FIRST_MOVE.forEach((t) => window.addEventListener(t, start, { passive: true }));

    const onClick = (e: MouseEvent) => {
      if (!done && (e.target as Element | null)?.closest?.('a[href^="#"]')) atOnce();
    };
    // A new width means new heights: turning a phone round, or resizing the window.
    let width = window.innerWidth;
    let later = 0;
    const onResize = () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      window.clearTimeout(later);
      later = window.setTimeout(oneByOne, 400);
    };
    document.addEventListener("click", onClick, { capture: true });
    window.addEventListener("resize", onResize);
    return () => {
      run++;
      all().forEach(rest);
      window.clearTimeout(later);
      FIRST_MOVE.forEach((t) => window.removeEventListener(t, start));
      document.removeEventListener("click", onClick, { capture: true });
      window.removeEventListener("resize", onResize);
    };
  }, [pathname]);
  return null;
}
