"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Scrolling faster than this many milliseconds per screen leaves no time for an entrance to play. */
const HURRY = 650;
/** How long after the last fast movement the page still counts as hurrying. */
const SETTLE = 180;
/** Longer than any entrance, delays included, so putting the normal timing back can't replay one. */
const DONE = 6000;

/** Whether the visitor is flicking through the page right now (see CountUp). */
export const hurrying = () => document.documentElement.dataset.hurry !== undefined;

/**
 * Adds .in to every [data-reveal] element as it scrolls into view. CSS does the animating.
 *
 * Entrances are for people who scroll at reading speed. When someone flicks through the page, everything
 * on screen and for two screens ahead is shown at once, already finished (.now), and so is anything they
 * have jumped past. The images are fetched too, instead of one by one as they come near.
 */
export default function RevealObserver() {
  const pathname = usePathname();
  useEffect(() => {
    const root = document.documentElement;
    // A masked element is fully clipped while hidden, which the browser counts as not intersecting,
    // so its parent is watched instead.
    const watched = new Map<Element, HTMLElement[]>();
    const near = new Set<Element>();
    const timers = new Set<number>();

    const reveal = (target: Element, now: boolean) => {
      const els = watched.get(target);
      if (!els) return;
      watched.delete(target);
      near.delete(target);
      seen.unobserve(target);
      ahead.unobserve(target);
      els.forEach((el) => el.classList.add(...(now ? ["now", "in"] : ["in"])));
      if (now) {
        const t = window.setTimeout(() => {
          timers.delete(t);
          els.forEach((el) => el.classList.remove("now"));
        }, DONE);
        timers.add(t);
      }
    };

    // On screen: play the entrance. Already above the screen: it was passed, so just show it.
    const seen = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && reveal(e.target, hurrying() || e.boundingClientRect.bottom < 0)),
      { rootMargin: "100000px 0px -8% 0px" },
    );
    // On its way: shown early only while hurrying.
    const ahead = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) near.delete(e.target);
          else if (hurrying()) reveal(e.target, true);
          else near.add(e.target);
        }),
      { rootMargin: "0px 0px 200% 0px" },
    );

    document.querySelectorAll<HTMLElement>("[data-reveal]:not(.in)").forEach((el) => {
      const target = el.dataset.reveal === "mask" && el.parentElement ? el.parentElement : el;
      watched.set(target, [...(watched.get(target) ?? []), el]);
    });
    watched.forEach((_, target) => {
      seen.observe(target);
      ahead.observe(target);
    });

    let y = window.scrollY;
    let at = performance.now();
    let settle = 0;
    let fetched = false;
    const onScroll = () => {
      const now = performance.now();
      // px per ms. The first movement after a pause didn't take the whole pause, so the gap is capped.
      const pace = Math.abs(window.scrollY - y) / Math.min(Math.max(now - at, 8), 100);
      y = window.scrollY;
      at = now;
      if (pace < window.innerHeight / HURRY) return;
      root.dataset.hurry = "";
      [...near].forEach((t) => reveal(t, true));
      if (!fetched) {
        fetched = true;
        document.querySelectorAll<HTMLImageElement>("main img[loading=lazy]").forEach((img) => (img.loading = "eager"));
      }
      window.clearTimeout(settle);
      settle = window.setTimeout(() => delete root.dataset.hurry, SETTLE);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      seen.disconnect();
      ahead.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(settle);
      delete root.dataset.hurry;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [pathname]);
  return null;
}
