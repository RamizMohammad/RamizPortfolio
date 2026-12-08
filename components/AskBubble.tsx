"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ask, EXAMPLES, type Answer, type AskAction, type Hit, type Mood } from "@/content/ask";
import { profile } from "@/content/profile";
import { findEgg } from "./eggs";
import { setLens } from "./lens/useLens";
import { useServerMood } from "./serverMood";

type Message = { id: number; from: "me" | "you"; text: string; answer?: Answer | null };
type Particle = { id: number; char: string; color?: string; x: number; dx: number; r: number; d: number };

/** What floats up for each mood; an empty string is a confetti square. */
const BURST: Record<Mood, string[]> = {
  wave: ["👋", "👋", "✨", "✨"],
  heart: ["💖", "💜", "❤️", "💗", "✨"],
  party: ["🎉", "", "", "", "✨"],
  wink: ["😄", "😉", "✨"],
  bye: ["👋", "👋", "💫"],
  shake: ["🚨", "⚠️"],
};
const CONFETTI = ["#f47a9a", "#d4f25b", "#2f5bea", "#ffcf3a", "#b9a6f5", "#5fd3a4"];

const AVATAR = { src: "/images/ramiz-avatar.webp", alt: `Cartoon avatar of ${profile.name}` };
const SEEN = "ask-hint-seen";
/** The mascot says how the servers are doing once per tab (and again whenever something breaks). */
const SAID = "mascot-said";
/** What people call me: "Ramiz". */
const WHO = profile.lastName || profile.firstName;

/**
 * The small assistant in the bottom corner: my avatar, and a chat that answers questions about my
 * work from the site's own content (content/ask.ts). No language model and nothing sent anywhere.
 */
export default function AskBubble() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState(false);
  const [text, setText] = useState("");
  const [copied, setCopied] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [react, setReact] = useState<{ mood: Mood; n: number } | null>(null);
  const [particles, setParticles] = useState<Particle[]>([]);
  const seq = useRef(0);
  const server = useServerMood();
  const [say, setSay] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  // A one-time "Ask me anything" nudge, a few seconds in, for first-time visitors.
  useEffect(() => {
    let seen = true;
    try {
      seen = !!localStorage.getItem(SEEN);
    } catch {}
    if (seen) return;
    const show = window.setTimeout(() => setHint(true), 4000);
    const hide = window.setTimeout(() => setHint(false), 12000);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, []);

  // Say how the servers are doing: once per tab, after the "Ask me anything" nudge has had its turn,
  // and right away whenever something goes down.
  useEffect(() => {
    if (!server) return;
    let said = "";
    try {
      said = sessionStorage.getItem(SAID) || "";
    } catch {}
    const key = `${server.mood}:${server.line}`;
    if (said === key || (said && server.mood !== "worried")) return;
    const show = window.setTimeout(() => {
      setSay(server.line);
      try {
        sessionStorage.setItem(SAID, key);
      } catch {}
    }, server.mood === "worried" ? 1500 : 14000);
    const hide = window.setTimeout(() => setSay(""), server.mood === "worried" ? 11500 : 22000);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [server]);

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Keep the newest message in view.
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  const toggle = () => {
    setOpen((o) => !o);
    setHint(false);
    try {
      localStorage.setItem(SEEN, "1");
    } catch {}
  };

  const send = (q: string) => {
    const question = q.trim();
    if (!question) return;
    const answer = ask(question);
    setMessages((m) => [
      ...m,
      { id: ++seq.current, from: "me", text: question },
      {
        id: ++seq.current,
        from: "you",
        text: answer?.text || "I couldn't find that on the site. Try a tool, a project or a kind of role, or email him directly.",
        answer,
      },
    ]);
    setText("");
    if (answer?.mood) play(answer.mood);
    if (answer?.egg) window.setTimeout(() => findEgg(answer.egg!), 500);
    if (answer?.mood === "bye") window.setTimeout(() => setOpen(false), 2200);
  };

  /** The avatar reacts, and a handful of emoji (or confetti) float up through the chat. */
  const play = (mood: Mood) => {
    const n = ++seq.current;
    setReact({ mood, n });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const chars = BURST[mood];
    const count = mood === "party" ? 22 : 10;
    const burst: Particle[] = Array.from({ length: count }, (_, i) => {
      const char = chars[i % chars.length];
      return {
        id: n * 100 + i,
        char,
        color: char ? undefined : CONFETTI[i % CONFETTI.length],
        x: 10 + Math.random() * 80,
        dx: (Math.random() - 0.5) * 120,
        r: (Math.random() - 0.5) * 360,
        d: Math.random() * 350,
      };
    });
    setParticles((p) => [...p, ...burst]);
    window.setTimeout(() => setParticles((p) => p.filter((x) => !burst.includes(x))), 2200);
  };

  const run = (a: AskAction) => {
    if (a.type === "copy") {
      navigator.clipboard.writeText(a.text).then(
        () => {
          setCopied(a.label);
          window.setTimeout(() => setCopied(""), 2000);
        },
        () => {},
      );
    } else if (a.type === "lens") {
      setLens(a.lens);
      if (window.location.pathname !== "/") router.push("/#work");
    } else if (a.type === "open") {
      window.open(a.href, "_blank", "noopener,noreferrer");
    } else {
      router.push(a.href);
    }
  };

  const visit = (h: Hit) => (h.external ? window.open(h.href, "_blank", "noopener,noreferrer") : router.push(h.href));

  return (
    <div className="ask-root no-print fixed bottom-[max(20px,env(safe-area-inset-bottom))] right-[max(20px,env(safe-area-inset-right))] z-[85] grid justify-items-end gap-3">
      {open && (
        <section
          id="ask-panel"
          role="dialog"
          aria-label="Ask about my work"
          className="ask-panel relative grid max-h-[min(620px,calc(100svh-140px))] w-[min(380px,calc(100vw-40px))] grid-rows-[auto_1fr_auto] overflow-hidden rounded-[24px] border-[1.5px] border-ink bg-card text-ink shadow-[6px_6px_0_var(--color-ink)]"
        >
          <header className="flex items-center gap-3 border-b-[1.5px] border-ink bg-pink px-4 py-3 text-[#121016]">
            <span key={react?.n ?? 0} className={`inline-grid shrink-0 ${react ? `ask-${react.mood}` : ""}`}>
              <Image src={AVATAR.src} alt="" width={40} height={40} className="h-10 w-10 rounded-full border-[1.5px] border-[#121016]" />
            </span>
            <div className="grid min-w-0 flex-1">
              <p className="t-label truncate">Ask about {WHO}</p>
              <p className="t-micro opacity-70">Answers from this site · no AI model</p>
            </div>
            <button type="button" onClick={toggle} className="btn-ghost btn-sm !px-3" aria-label="Close">
              ✕
            </button>
          </header>

          {particles.length > 0 && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
              {particles.map((p) => (
                <span
                  key={p.id}
                  className={p.char ? "ask-particle" : "ask-particle ask-confetti"}
                  style={{ ["--x" as string]: `${p.x}%`, ["--dx" as string]: `${p.dx}px`, ["--r" as string]: `${p.r}deg`, ["--d" as string]: `${p.d}ms`, background: p.color }}
                >
                  {p.char}
                </span>
              ))}
            </div>
          )}
          <div ref={list} className="grid content-start gap-3 overflow-y-auto overscroll-contain p-4" aria-live="polite">
            <Bubble from="you">
              Hi! 👋 Ask me about {WHO}&rsquo;s work, tools and projects, how to reach him, or just say hello. Try one of these:
            </Bubble>
            <div className="flex flex-wrap gap-1.5">
              {EXAMPLES.map((e) => (
                <button key={e} type="button" onClick={() => send(e)} className="btn-ghost btn-sm nc !normal-case !tracking-normal">
                  {e}
                </button>
              ))}
            </div>

            {messages.map((m) => (
              <div key={m.id} className="grid gap-2">
                <Bubble from={m.from}>{m.text}</Bubble>
                {m.answer?.actions.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {m.answer.actions.map((a) => (
                      <button key={a.label} type="button" onClick={() => run(a)} className="btn-pill btn-sm">
                        {copied === a.label ? "Copied" : a.label}
                      </button>
                    ))}
                  </div>
                ) : null}
                {m.answer?.hits.length ? (
                  <ul className="grid gap-1.5">
                    {m.answer.hits.slice(0, 4).map((h, i) => (
                      <li key={`${h.href}-${i}`}>
                        <button
                          type="button"
                          onClick={() => visit(h)}
                          className="grid w-full gap-0.5 rounded-[14px] border-[1.5px] border-line px-3 py-2 text-left transition-colors hover:border-ink hover:bg-paper"
                        >
                          <span className="t-micro muted">
                            {h.kind}
                            {h.external ? " ↗" : ""}
                          </span>
                          <span className="text-[14px] font-semibold leading-snug">{h.title}</span>
                          <span className="muted line-clamp-2 text-[12.5px] leading-snug">{h.snippet}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}
          </div>

          <form
            className="flex items-center gap-2 border-t-[1.5px] border-ink p-3"
            onSubmit={(e) => {
              e.preventDefault();
              send(text);
            }}
          >
            <label htmlFor="ask-input" className="sr-only">
              Your question
            </label>
            <input
              id="ask-input"
              ref={input}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ask about skills, projects, contact…"
              autoComplete="off"
              maxLength={200}
              className="min-w-0 flex-1 rounded-full border-[1.5px] border-ink bg-paper px-4 py-2.5 text-[14px] outline-none placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
            />
            <button type="submit" className="btn-pill btn-sm" disabled={!text.trim()}>
              Ask
            </button>
          </form>
        </section>
      )}

      <div className="relative">
        {say && !open && (
          <button
            type="button"
            onClick={() => router.push("/infra")}
            className="ask-hint t-label absolute bottom-[calc(100%+10px)] right-0 w-max max-w-[min(300px,calc(100vw-40px))] rounded-[16px] rounded-br-[4px] border-[1.5px] border-ink bg-card px-3.5 py-2 text-left normal-case text-ink"
          >
            {say} <span className="whitespace-nowrap underline">Live infra →</span>
          </button>
        )}
        {hint && !say && !open && (
          <button
            type="button"
            onClick={toggle}
            className="ask-hint t-label absolute bottom-[calc(100%+10px)] right-0 whitespace-nowrap rounded-[16px] rounded-br-[4px] border-[1.5px] border-ink bg-card px-3.5 py-2 text-ink"
          >
            Ask me anything 👋
          </button>
        )}
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls="ask-panel"
          aria-label={open ? "Close the assistant" : "Ask about my work"}
          data-cursor="ask"
          className={`ask-button group relative grid h-16 w-16 place-items-center rounded-full border-[1.5px] border-ink bg-pink shadow-[3px_3px_0_var(--color-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 ${server ? `mascot-${server.mood}` : ""}`}
        >
          <span key={react?.n ?? 0} className={`block h-full w-full ${react ? `ask-${react.mood}` : ""}`}>
            <Image src={AVATAR.src} alt={AVATAR.alt} width={64} height={64} className="h-full w-full rounded-full object-cover" />
          </span>
          <span className="t-micro absolute -left-1.5 -top-1.5 rounded-full border-[1.5px] border-ink bg-lime px-1.5 py-0.5 text-[#121016]">{open ? "✕" : "Ask"}</span>
          {server && !open && (
            <>
              <span className="mascot-badge absolute -bottom-1 -left-1 grid h-6 w-6 place-items-center rounded-full border-[1.5px] border-ink bg-card text-[13px]" title={`Servers: ${server.label.toLowerCase()}`} aria-hidden="true">
                {server.badge}
              </span>
              {server.mood === "sleepy" && (
                <span className="mascot-zzz pointer-events-none absolute -right-1 -top-3" aria-hidden="true">
                  <span>z</span>
                  <span>z</span>
                  <span>z</span>
                </span>
              )}
              {server.mood === "hot" && <span className="mascot-drop pointer-events-none absolute right-0 top-1 text-[14px]" aria-hidden="true">💧</span>}
              <span className="sr-only">Servers: {server.line}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function Bubble({ from, children }: { from: "me" | "you"; children: React.ReactNode }) {
  return from === "me" ? (
    <p className="nc max-w-[85%] justify-self-end rounded-[18px] rounded-br-[4px] bg-ink px-3.5 py-2 text-[14px] leading-snug text-card">{children}</p>
  ) : (
    <p className="nc max-w-[92%] justify-self-start rounded-[18px] rounded-bl-[4px] border-[1.5px] border-line bg-paper px-3.5 py-2 text-[14px] leading-snug">{children}</p>
  );
}
