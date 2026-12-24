"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

// Overlays nobody needs for the first screen. None is in the page's first download: they load once
// the page has finished loading and the browser is idle.
const CommandPalette = dynamic(() => import("./CommandPalette"), { ssr: false });
const AskBubble = dynamic(() => import("./AskBubble"), { ssr: false });
const Cursor = dynamic(() => import("./Cursor"), { ssr: false });
const AsciiMode = dynamic(() => import("./ascii/AsciiMode"), { ssr: false });
const EasterEggs = dynamic(() => import("./EasterEggs"), { ssr: false });
const Analytics = dynamic(() => import("./Analytics"), { ssr: false });

/** Events that open one of the overlays. If one fires before they have loaded, it is replayed after. */
const WAKE = ["open-palette", "boot-ascii", "egg"] as const;

export default function LazyExtras() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let idle = 0;
    const go = () => setReady(true);
    const ric = typeof window.requestIdleCallback === "function";
    const whenIdle = () => {
      idle = ric ? window.requestIdleCallback(go, { timeout: 2500 }) : window.setTimeout(go, 1);
    };
    // Text mode carried over from an earlier page needs its overlay straight away.
    if (document.documentElement.dataset.ascii !== undefined) idle = window.setTimeout(go, 0);
    else if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });

    // Something asked for an overlay early: load now, then hand the event on once they are mounted.
    const pending: Event[] = [];
    const early = (e: Event) => {
      if (e instanceof CustomEvent && e.detail === "__replay") return;
      pending.push(e);
      go();
    };
    const keys = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") go();
    };
    WAKE.forEach((t) => window.addEventListener(t, early));
    window.addEventListener("keydown", keys);
    (window as unknown as { __extrasPending?: Event[] }).__extrasPending = pending;
    return () => {
      window.removeEventListener("load", whenIdle);
      if (ric) window.cancelIdleCallback(idle);
      clearTimeout(idle);
      WAKE.forEach((t) => window.removeEventListener(t, early));
      window.removeEventListener("keydown", keys);
    };
  }, []);

  // Replay anything that arrived before the overlays were listening.
  useEffect(() => {
    if (!ready) return;
    const w = window as unknown as { __extrasPending?: Event[] };
    const pending = w.__extrasPending ?? [];
    if (!pending.length) return;
    const t = window.setTimeout(() => {
      for (const e of pending.splice(0)) {
        window.dispatchEvent(e instanceof CustomEvent ? new CustomEvent(e.type, { detail: e.detail }) : new Event(e.type));
      }
    }, 400);
    return () => clearTimeout(t);
  }, [ready]);

  if (!ready) return null;
  return (
    <>
      <CommandPalette />
      <AskBubble />
      <Cursor />
      <AsciiMode />
      <EasterEggs />
      <Analytics />
    </>
  );
}
