"use client";

import { useEffect, useRef, useState } from "react";
import { LAYERS, type ArchEdge, type ArchNode, type ArchStep, type Layer } from "@/content/types";

const COL = 232;
const NODE_W = 188;
const NODE_H = 66;
const ROW = 100;
const PAD = 20;

// Theme colours, set through style so they follow day and night mode.
const INK = "var(--color-ink)"; // lines, labels, outlines
const MUTED = "var(--color-muted)";
const DARK = "#121016"; // text on a layer's colour, day and night
const PACKET = "var(--color-pink-deep)";

/** Each layer's colour, the same as its block in the Stack section. */
export const LAYER_FILL: Record<Layer, string> = {
  interface: "var(--color-pink)",
  api: "var(--color-violet)",
  automation: "var(--color-lime)",
  data: "var(--color-sun)",
  infra: "var(--color-mint)",
};
const STEP_MS = 2600;

const layerIndex = (l: Layer) => LAYERS.findIndex((x) => x.id === l) + 1;

type Props = {
  name: string;
  nodes: ArchNode[];
  edges: ArchEdge[];
  caption: string;
  /** What happens along the way, for "Follow the data". Without it, the walk goes edge by edge. */
  steps?: ArchStep[];
  /** Start the walk once by itself when the diagram comes into view. */
  autoplay?: boolean;
  /** Lights up every component of this layer. */
  layer?: Layer | null;
  /** Called with the layer under the pointer or keyboard focus, or null when nothing is highlighted. */
  onHighlight?: (layer: Layer | null) => void;
};

/**
 * A system as a map: components are boxes in their layer's colour, data flow is lines with packets running
 * along them. Point at a box to see what it talks to, or follow the data through it step by step.
 */
export default function ArchitectureDiagram({ name, nodes, edges, caption, steps, autoplay = false, layer = null, onHighlight }: Props) {
  const [hot, setHot] = useState<string | null>(null);
  const [step, setStep] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const figure = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const cols = Math.max(...nodes.map((n) => n.x)) + 1;
  const rows = Math.max(...nodes.map((n) => n.y)) + 1;
  const W = PAD * 2 + (cols - 1) * COL + NODE_W;
  const H = PAD * 2 + (rows - 1) * ROW + NODE_H + 34;
  const id = name.toLowerCase().replace(/\W+/g, "-");

  const pos = (n: ArchNode) => ({ x: PAD + n.x * COL, y: PAD + n.y * ROW });
  const walk: ArchStep[] = steps ?? edges.map((e) => ({ from: e.from, to: e.to, text: `${byId[e.from].label} → ${byId[e.to].label}${e.label ? ` (${e.label})` : ""}` }));
  const now = step === null ? null : walk[step];

  // The walk moves itself along while playing, and rests on the last step.
  useEffect(() => {
    if (!playing || step === null) return;
    const t = window.setTimeout(() => (step < walk.length - 1 ? setStep(step + 1) : (setPlaying(false), setStep(null))), STEP_MS);
    return () => window.clearTimeout(t);
  }, [playing, step, walk.length]);

  useEffect(() => {
    if (!autoplay || !figure.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setStep((s) => s ?? 0);
        setPlaying(true);
      },
      { threshold: 0.4 },
    );
    io.observe(figure.current.querySelector("svg")!);
    return () => io.disconnect();
  }, [autoplay]);

  // On a phone the map is wider than the screen, so it slides along with the walk.
  const at = now ? (byId[now.from].x + byId[now.to].x) / 2 : null;
  useEffect(() => {
    const el = scroller.current;
    if (at === null || !el || el.scrollWidth <= el.clientWidth) return;
    el.scrollTo({ left: ((PAD + at * COL + NODE_W / 2) / W) * el.scrollWidth - el.clientWidth / 2, behavior: "smooth" });
  }, [at, W]);

  const go = (to: number) => {
    setPlaying(false);
    setStep((to + walk.length) % walk.length);
  };
  const toggle = () => {
    setPlaying(!playing);
    if (step === null) setStep(0);
  };
  const highlight = (nodeId: string | null) => {
    if (nodeId) {
      setPlaying(false);
      setStep(null);
    }
    setHot(nodeId);
    onHighlight?.(nodeId ? byId[nodeId].layer : null);
  };
  const related = (e: ArchEdge) => (now ? e.from === now.from && e.to === now.to : hot !== null && (e.from === hot || e.to === hot));
  const focused = now !== null || hot !== null || layer !== null;

  return (
    <figure ref={figure} className="grid min-w-0 gap-6">
      <div ref={scroller} className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" style={{ minWidth: 640 }} role="img" aria-label={`Architecture of ${name}. The components are listed below.`}>
          <defs>
            <marker id={`arrow-${id}`} viewBox="0 0 8 8" refX="7" refY="4" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" orient="auto">
              <path d="M0,0 L8,4 L0,8 z" style={{ fill: INK }} />
            </marker>
          </defs>
          {edges.map((e, i) => {
            const a = pos(byId[e.from]);
            const b = pos(byId[e.to]);
            const forward = byId[e.to].x > byId[e.from].x;
            const sameCol = byId[e.to].x === byId[e.from].x;
            let d: string;
            let lx: number;
            let ly: number;
            let anchor: "middle" | "start" = "middle";
            if (sameCol) {
              const down = b.y > a.y;
              const x = a.x + NODE_W / 2, y1 = down ? a.y + NODE_H : a.y, y2 = down ? b.y - 4 : b.y + NODE_H + 4;
              d = `M${x} ${y1} L${x} ${y2}`;
              lx = x + 10;
              ly = (y1 + y2) / 2 + 4;
              anchor = "start";
            } else if (forward) {
              const x1 = a.x + NODE_W, y1 = a.y + NODE_H / 2, x2 = b.x - 4, y2 = b.y + NODE_H / 2;
              const mx = (x1 + x2) / 2;
              d = `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`;
              lx = mx;
              ly = (y1 + y2) / 2 - 9;
            } else {
              // Return paths run underneath the diagram so they never cross a node.
              const x1 = a.x + NODE_W / 2, y1 = a.y + NODE_H, x2 = b.x + NODE_W / 2 + 18, y2 = b.y + NODE_H + 4;
              const low = Math.max(y1, y2) + 26;
              d = `M${x1} ${y1} L${x1} ${low} L${x2} ${low} L${x2} ${y2}`;
              lx = (x1 + x2) / 2;
              ly = low - 7;
            }
            const on = related(e);
            return (
              <g key={i} className="arch-edge" opacity={focused && !on ? 0.22 : 1} style={{ transition: "opacity 200ms" }}>
                <path id={`${id}-edge-${i}`} d={d} fill="none" style={{ stroke: INK }} strokeWidth={on ? 3 : 1.5} strokeDasharray={e.dashed ? "4 5" : undefined} markerEnd={`url(#arrow-${id})`} />
                <circle className="packet" r={on ? 7 : 4} style={{ fill: PACKET, transition: "r 200ms" }}>
                  <animateMotion dur={`${2.4 + (i % 3) * 0.5}s`} begin={`-${i * 0.35}s`} repeatCount="indefinite">
                    <mpath href={`#${id}-edge-${i}`} />
                  </animateMotion>
                </circle>
                {e.label && (
                  <text x={lx} y={ly} textAnchor={anchor} fontFamily="var(--font-sans)" fontWeight="500" fontSize="10" style={{ fill: MUTED, textTransform: "uppercase" }}>
                    {e.label}
                  </text>
                )}
              </g>
            );
          })}
          {nodes.map((n) => {
            const p = pos(n);
            const on = hot === n.id || now?.to === n.id;
            const near = on || layer === n.layer || edges.some((e) => related(e) && (e.from === n.id || e.to === n.id));
            return (
              <g key={n.id} transform={`translate(${p.x} ${p.y})`} opacity={focused && !near ? 0.28 : 1} style={{ transition: "opacity 200ms" }} onPointerEnter={() => highlight(n.id)} onPointerLeave={() => highlight(null)}>
                <g className="arch-node" style={{ ["--i" as string]: n.x + n.y * 0.5 }}>
                  <rect x="4" y="5" width={NODE_W} height={NODE_H} rx="14" style={{ fill: INK }} />
                  <g className="arch-face" data-on={on || undefined}>
                    <rect width={NODE_W} height={NODE_H} rx="14" style={{ fill: LAYER_FILL[n.layer], stroke: INK }} strokeWidth="1.5" />
                    <text x="14" y="28" fontFamily="var(--font-sans)" fontSize="13" fontWeight="600" style={{ fill: DARK, textTransform: "uppercase" }}>
                      {n.label}
                    </text>
                    <text x="14" y="48" fontFamily="var(--font-sans)" fontSize="12" style={{ fill: DARK }}>
                      {n.detail}
                    </text>
                    <text x={NODE_W - 12} y="18" textAnchor="end" fontFamily="var(--font-sans)" fontWeight="600" fontSize="9" style={{ fill: DARK }}>
                      L{layerIndex(n.layer)}
                    </text>
                  </g>
                </g>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[20px] border-[1.5px] border-ink bg-card p-3 md:flex-nowrap">
        <div className="flex shrink-0 gap-2">
          <button type="button" className="btn-pill" onClick={toggle}>
            {playing ? "Pause" : step === null ? "Follow the data" : "Play"}
          </button>
          <button type="button" className="btn-ghost" onClick={() => go(step === null ? walk.length - 1 : step - 1)} aria-label="Previous step">
            ←
          </button>
          <button type="button" className="btn-ghost" onClick={() => go(step === null ? 0 : step + 1)} aria-label="Next step">
            →
          </button>
        </div>
        <p className="min-h-[3em] min-w-0 flex-1 basis-[260px] content-center text-[15.5px] leading-[1.5]" aria-live={playing ? "off" : "polite"}>
          {now ? (
            <span key={step} className="arch-say">
              <strong className="mr-2 tabular-nums">
                {step! + 1}/{walk.length}
              </strong>
              {now.text}
            </span>
          ) : (
            <span className="muted">See how it works, one step at a time.</span>
          )}
        </p>
      </div>
      <figcaption className="grid gap-4">
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-6" aria-label={`Components of ${name}`}>
          {nodes.map((n) => (
            <li key={n.id} className="dash-t">
              <button
                type="button"
                aria-pressed={hot === n.id}
                onFocus={() => highlight(n.id)}
                onBlur={() => highlight(null)}
                onPointerEnter={() => highlight(n.id)}
                onPointerLeave={() => highlight(null)}
                className="grid w-full gap-1 py-3 text-left uppercase transition-opacity aria-pressed:opacity-100"
              >
                <span className="t-micro muted flex items-center gap-1.5">
                  <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[3px] border border-ink" style={{ background: LAYER_FILL[n.layer] }} />
                  L{layerIndex(n.layer)} · {LAYERS.find((l) => l.id === n.layer)?.label}
                </span>
                <span className="t-label">{n.label}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="t-micro muted">{caption}</p>
      </figcaption>
    </figure>
  );
}
