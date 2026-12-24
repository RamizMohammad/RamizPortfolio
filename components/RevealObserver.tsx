"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { followScroll, scrollSpeed } from "./scrollPace";

/** An entrance starts this long before a fast scroll would bring its element on screen, in ms. */
const LEAD = 60;

/**
 * Adds .in to every [data-reveal] element as it scrolls into view. CSS does the animating, and
 * scrollPace plays it as fast as the visitor is scrolling: relaxed at reading pace, a quick snap on a flick.
 */
export default function RevealObserver() {
  const pathname = usePathname();
  useEffect(() => {
    // A masked element is fully clipped while hidden, which the browser counts as not intersecting,
    // so its parent is watched instead.
    const watched = new Map<Element, HTMLElement[]>();
    const near = new Set<Element>();
    const reveal = (target: Element) => {
      watched.get(target)?.forEach((el) => el.classList.add("in"));
      watched.delete(target);
      near.delete(target);
      seen.unobserve(target);
      soon.unobserve(target);
    };

    // The margin reaches far above the screen, so anything jumped past is shown too.
    const seen = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && reveal(e.target)), { rootMargin: "100000px 0px -8% 0px" });
    const soon = new IntersectionObserver((entries) => entries.forEach((e) => (e.isIntersecting ? near.add(e.target) : near.delete(e.target))), { rootMargin: "0px 0px 150% 0px" });

    document.querySelectorAll<HTMLElement>("[data-reveal]:not(.in)").forEach((el) => {
      const target = el.dataset.reveal === "mask" && el.parentElement ? el.parentElement : el;
      watched.set(target, [...(watched.get(target) ?? []), el]);
    });
    watched.forEach((_, target) => {
      seen.observe(target);
      soon.observe(target);
    });

    const stop = followScroll(() => {
      if (scrollSpeed() <= 0) return;
      const edge = window.innerHeight + scrollSpeed() * LEAD;
      [...near].filter((t) => t.getBoundingClientRect().top < edge).forEach(reveal);
    });
    return () => {
      stop();
      seen.disconnect();
      soon.disconnect();
    };
  }, [pathname]);
  return null;
}
