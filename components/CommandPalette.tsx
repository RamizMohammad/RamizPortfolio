"use client";

import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { useEffect, useMemo, useState } from "react";
import { ask, EXAMPLES, isQuestion, type AskAction, type Hit } from "@/content/ask";
import { profile } from "@/content/profile";
import { publicSystems } from "@/content/systems";
import { SECTIONS } from "./nav";
import { switchTheme } from "./ThemeToggle";
import { bootAscii } from "./ascii/events";
import { setLens } from "./lens/useLens";

type Item = { group: string; label: string; hint?: string; detail?: string; run: () => void };

/** ⌘K / Ctrl+K: jump to any section or project, copy the email, open links, or ask about my work. */
export default function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const [note, setNote] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("open-palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("open-palette", onOpen);
    };
  }, []);

  const items = useMemo<Item[]>(() => {
    const go = (path: string) => () => {
      setOpen(false);
      router.push(path);
    };
    const visit = (href: string) => () => {
      setOpen(false);
      window.open(href, "_blank", "noopener,noreferrer");
    };
    return [
      ...SECTIONS.map((s) => ({ group: "Sections", label: s.label, run: go(`/#${s.id}`) })),
      ...publicSystems.map((s) => ({ group: "Projects", label: s.name, hint: s.shipsAs, run: go(`/work/${s.slug}`) })),
      { group: "Pages", label: "Shipyard", hint: "Apps, extensions and libraries to install", run: go("/shipyard") },
      { group: "Pages", label: "Guides", hint: "How-tos for FastAPI and Android", run: go("/guides") },
      { group: "Pages", label: "Live infra", hint: "My server, in real time", run: go("/infra") },
      { group: "Pages", label: "All achievements", run: go("/achievements") },
      { group: "Pages", label: "Résumé", run: go("/resume") },
      {
        group: "Actions",
        label: "Copy email",
        hint: profile.email,
        run: () => {
          navigator.clipboard.writeText(profile.email).then(
            () => setNote("Email copied"),
            () => setNote(profile.email),
          );
        },
      },
      { group: "Actions", label: "Download résumé PDF", run: visit(profile.resume) },
      {
        group: "Actions",
        label: "Boot text mode (ASCII)",
        run: () => {
          setOpen(false);
          window.setTimeout(() => (document.documentElement.dataset.ascii !== undefined ? window.dispatchEvent(new Event("exit-ascii")) : bootAscii()), 120);
        },
      },
      {
        group: "Actions",
        label: "Switch day / night mode",
        run: () => {
          setOpen(false);
          // Let the dialog close first so the reveal plays over the page.
          window.setTimeout(() => switchTheme(), 120);
        },
      },
      ...profile.links.map((l) => ({ group: "Links", label: l.label, hint: l.handle, run: visit(l.href) })),
    ];
  }, [router]);

  const q = query.trim().toLowerCase();
  const filtered = q ? items.filter((i) => `${i.group} ${i.label} ${i.hint ?? ""}`.toLowerCase().includes(q)) : items;

  // Ask: answered from the site's own content, in the browser (content/ask.ts).
  const answer = useMemo(() => (q.length >= 2 ? ask(q) : null), [q]);
  const asking = !!answer && (isQuestion(q) || filtered.length === 0);
  const answerItems = useMemo<Item[]>(() => {
    if (!answer) return [];
    const close = () => setOpen(false);
    const act = (a: AskAction): Item => ({
      group: "Do",
      label: a.label,
      run: () => {
        if (a.type === "copy") {
          navigator.clipboard.writeText(a.text).then(
            () => setNote("Copied"),
            () => setNote(a.text),
          );
        } else if (a.type === "lens") {
          setLens(a.lens);
          close();
          if (window.location.pathname !== "/") router.push("/#work");
        } else if (a.type === "open") {
          close();
          window.open(a.href, "_blank", "noopener,noreferrer");
        } else {
          close();
          router.push(a.href);
        }
      },
    });
    const hit = (h: Hit): Item => ({
      group: h.kind,
      label: h.title,
      detail: h.snippet,
      run: () => {
        close();
        if (h.external) window.open(h.href, "_blank", "noopener,noreferrer");
        else router.push(h.href);
      },
    });
    return [...answer.actions.map(act), ...answer.hits.map(hit)];
  }, [answer, router]);

  const examples: Item[] = EXAMPLES.map((e) => ({ group: "Ask", label: e, run: () => setQuery(e) }));
  const taken = new Set(answerItems.map((i) => i.label));
  const shown = !q ? [...examples, ...items] : asking ? [...answerItems, ...filtered.filter((i) => !taken.has(i.label))] : [...filtered, ...answerItems.filter((i) => !filtered.some((f) => f.label === i.label))];
  const current = Math.min(index, Math.max(shown.length - 1, 0));

  const onOpenChange = (o: boolean) => {
    setOpen(o);
    setQuery("");
    setIndex(0);
    setNote("");
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((current + 1) % Math.max(shown.length, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((current - 1 + shown.length) % Math.max(shown.length, 1));
    } else if (e.key === "Enter" && shown[current]) {
      e.preventDefault();
      shown[current].run();
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-paper/85" />
        <Dialog.Content
          className="fixed left-1/2 top-[12vh] z-[81] grid w-[min(600px,calc(100vw-32px))] -translate-x-1/2 gap-4 rounded-[12px] border border-line bg-paper p-6 outline-none"
          onKeyDown={onKeyDown}
        >
          <Dialog.Title className="t-label muted">Command menu</Dialog.Title>
          <Dialog.Description className="sr-only">Type to filter, use the arrow keys to choose, Enter to open.</Dialog.Description>
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIndex(0);
            }}
            placeholder="Jump to… or ask about my work"
            aria-label="Search sections, projects and links, or ask a question"
            aria-controls="palette-list"
            aria-activedescendant={shown[current] ? `palette-${current}` : undefined}
            className="t-h2 nc w-full rounded-none border-b border-ink bg-transparent px-0.5 pb-2 text-ink placeholder:text-muted focus:outline-none"
          />
          {asking && answer?.text && (
            <div role="status" aria-live="polite" className="grid gap-1.5 rounded-[12px] border border-line bg-card p-4">
              <p className="t-micro muted">Answer · from this site</p>
              <p className="nc text-[15px] leading-snug">{answer.text}</p>
            </div>
          )}
          <ul id="palette-list" role="listbox" aria-label="Results" className="-mx-2 max-h-[52vh] overflow-y-auto">
            {shown.map((item, i) => (
              <li
                key={`${item.group}-${item.label}-${i}`}
                id={`palette-${i}`}
                role="option"
                aria-selected={i === current}
                onPointerMove={() => setIndex(i)}
                onClick={item.run}
                className={`flex cursor-pointer items-baseline justify-between gap-4 rounded-[12px] px-3 py-2.5 ${i === current ? "bg-card" : ""}`}
              >
                <span className="grid min-w-0 gap-1">
                  <span className="t-label">
                    <span className="muted mr-3">{item.group}</span>
                    {item.label}
                  </span>
                  {item.detail && <span className="nc muted line-clamp-2 text-[13px] leading-snug">{item.detail}</span>}
                </span>
                {item.hint && <span className="t-micro muted nc truncate">{item.hint}</span>}
              </li>
            ))}
            {shown.length === 0 && <li className="t-label muted px-3 py-2.5">No matches</li>}
          </ul>
          <p role="status" className="t-micro muted">
            {note || (q ? "↑ ↓ to choose · Enter to open · Esc to close" : "Ask in plain words, or jump anywhere · ↑ ↓ Enter · Esc")}
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
