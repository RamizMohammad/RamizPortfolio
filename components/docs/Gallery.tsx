"use client";

import Image from "next/image";
import { useRef } from "react";

type Shot = { src: string; title: string; text: string };

/** Screenshots in a row that snaps from one to the next: swipe, scroll, arrow keys or the two buttons. */
export default function Gallery({ shots, width, height }: { shots: Shot[]; width: number; height: number }) {
  const row = useRef<HTMLUListElement>(null);
  const step = (dir: 1 | -1) => {
    const el = row.current;
    const first = el?.querySelector("li");
    if (!el || !first) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * (first.getBoundingClientRect().width + 20), behavior: still ? "auto" : "smooth" });
  };
  return (
    <div className="grid min-w-0 gap-4">
      <ul
        ref={row}
        tabIndex={0}
        aria-label="Screenshots"
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-3"
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          step(e.key === "ArrowRight" ? 1 : -1);
        }}
      >
        {shots.map((s) => (
          <li key={s.src} className="w-[min(820px,86%)] shrink-0 snap-start">
            <figure className="grid gap-3">
              <Image src={s.src} alt={`Dockup, ${s.title.toLowerCase()}: ${s.text}`} width={width} height={height} sizes="(min-width: 1024px) 820px, 86vw" className="h-auto w-full rounded-[18px] border-[1.5px] border-ink" />
              <figcaption className="text-[15px] leading-snug">
                <strong>{s.title}.</strong> {s.text}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <button type="button" className="btn-ghost btn-sm" onClick={() => step(-1)} aria-label="Previous screenshot">
          ← Previous
        </button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => step(1)} aria-label="Next screenshot">
          Next →
        </button>
      </div>
    </div>
  );
}
