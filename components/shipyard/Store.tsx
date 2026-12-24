"use client";

import Image from "next/image";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { OS_LABEL, platformsOf, type OS, type StoreApp } from "@/content/store";
import { CardChrome, TabBanner, type Platform } from "./Glimpse";

// Written out in full so Tailwind sees every class.
const TONE: Record<StoreApp["tone"], string> = {
  pink: "bg-pink",
  lime: "bg-lime",
  blue: "bg-blue text-card",
  sun: "bg-sun",
  violet: "bg-violet",
  mint: "bg-mint",
};

const FILTERS = [
  { id: "all", label: "All", group: "Discover" },
  { id: "windows", label: "Windows apps", group: "Desktop apps" },
  { id: "macos", label: "Mac apps", group: "Desktop apps" },
  { id: "linux", label: "Linux apps", group: "Desktop apps" },
  { id: "vscode", label: "VS Code extensions", group: "Developer tools" },
  { id: "pip", label: "Python libraries", group: "Developer tools" },
  { id: "chrome", label: "Chrome extensions", group: "Developer tools" },
  { id: "docker", label: "Docker Hub", group: "Developer tools" },
] as const;
type Filter = (typeof FILTERS)[number]["id"];
const isOS = (f: Filter): f is OS => f === "windows" || f === "macos" || f === "linux";
const GROUPS = [...new Set(FILTERS.map((f) => f.group))];
const isFilter = (v: unknown): v is Filter => FILTERS.some((f) => f.id === v);

/** The All tab's shelves, one per kind; "See all" opens that kind's tab. */
const SHELVES: { kind: StoreApp["kind"]; title: string; blurb: string; tab: Filter }[] = [
  { kind: "app", title: "Desktop apps", blurb: "Installers for Windows, with Mac and Linux builds where they exist.", tab: "windows" },
  { kind: "vscode", title: "VS Code extensions", blurb: "Editor tools from the Visual Studio Marketplace.", tab: "vscode" },
  { kind: "pip", title: "Python libraries", blurb: "Published on PyPI, one pip install away.", tab: "pip" },
  { kind: "chrome", title: "Chrome extensions", blurb: "For Chrome, Edge and Brave.", tab: "chrome" },
  { kind: "docker", title: "Docker images", blurb: "Self-hosted services, ready to pull from Docker Hub.", tab: "docker" },
];

/** Whether an item belongs on a tab. */
const inFilter = (a: StoreApp, f: Filter) => (isOS(f) ? a.kind === "app" && platformsOf(a).includes(f) : f === "all" || a.kind === f);

/** Plain-text search over what a listing says about itself. */
const matches = (a: StoreApp, q: string) =>
  !q || [a.name, a.tagline, a.category, a.about, a.publisher, ...(a.features ?? [])].some((t) => t?.toLowerCase().includes(q));

/** Shown in place of the grid when a tab has nothing in it yet. */
const EMPTY: Partial<Record<Filter, { mark: string; tone: string; title: string; body: string }>> = {
  macos: { mark: "⌘", tone: "bg-ink text-card", title: "Mac apps are on the way", body: "Native macOS builds of my desktop tools will land here, as signed .dmg downloads." },
  linux: { mark: "$_", tone: "bg-sun", title: "Linux apps are on the way", body: "Linux builds of my desktop tools will land here as .deb and AppImage downloads." },
  pip: { mark: "py", tone: "bg-sun", title: "Python libraries are on the way", body: "Libraries I publish to PyPI will land here, each with its pip install line." },
  chrome: { mark: "◎", tone: "bg-pink", title: "Chrome extensions are on the way", body: "Browser tools I build will land here, with a Chrome Web Store link once they are listed." },
  docker: { mark: "▤", tone: "bg-blue text-card", title: "Docker images are on the way", body: "Images I publish to Docker Hub will land here, each with its docker pull line and the tags to use." },
  vscode: { mark: "{ }", tone: "bg-blue text-card", title: "VS Code extensions are on the way", body: "Editor tools I’m building for my own workflow will land here first, with a link to each one on the Visual Studio Marketplace." },
};

/** The build to offer for an app on a given tab: that OS's own build when it has one. */
const fileFor = (a: StoreApp, os?: OS) => (os && a.osDownloads?.[os]) || a.download;

/** ?app=slug opens that app's page, so a link can point straight at one. */
const noop = () => () => {};
const readParam = () => new URLSearchParams(window.location.search).get("app");
/** ?tab=docker opens that tab, so a link can point at a whole category. */
const readTab = () => new URLSearchParams(window.location.search).get("tab");

function Icon({ a, size = "md" }: { a: StoreApp; size?: "sm" | "md" | "lg" }) {
  const box =
    size === "lg" ? "h-24 w-24 rounded-[26px] text-[52px] md:h-32 md:w-32 md:text-[68px]" : size === "sm" ? "h-12 w-12 rounded-[14px] text-[26px]" : "h-16 w-16 rounded-[18px] text-[34px]";
  return a.logo ? (
    <Image src={a.logo.src} alt={a.logo.alt} width={a.logo.width} height={a.logo.height} className={`${box} shrink-0 border-[1.5px] border-[#121016] bg-white object-cover`} />
  ) : (
    <span aria-hidden="true" className={`${box} grid shrink-0 place-items-center border-[1.5px] border-[#121016] bg-white font-display text-[#121016]`}>
      {a.name[0].toUpperCase()}
    </span>
  );
}

/** Version · size · date, as small chips. */
function Meta({ a, os }: { a: StoreApp; os?: OS }) {
  const f = fileFor(a, os);
  const size = f === a.download ? a.size : f.size;
  const bits = [a.version && `v${a.version}`, size, a.released].filter(Boolean) as string[];
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Release">
      {bits.map((b) => (
        <li key={b} className="t-micro rounded-full border-[1.5px] border-ink px-2.5 py-1">
          {b}
        </li>
      ))}
      {a.kind === "app" &&
        platformsOf(a).map((p) => (
          <li key={p} className={`t-micro rounded-full border-[1.5px] border-ink px-2.5 py-1 ${p === os ? "bg-ink text-card" : "bg-paper"}`}>
            {OS_LABEL[p]}
          </li>
        ))}
    </ul>
  );
}

function GetButton({ a, os, className = "btn-pill", compact = false }: { a: StoreApp; os?: OS; className?: string; compact?: boolean }) {
  const f = fileFor(a, os);
  const size = compact ? undefined : f === a.download ? a.size : f.size;
  const label = compact
    ? a.kind === "chrome"
      ? "Download"
      : a.kind === "docker"
        ? "Pull"
        : "Get"
    : a.kind === "chrome" ? "Download" : a.kind === "pip" ? "View on PyPI" : a.kind === "docker" ? "View on Docker Hub" : os && os !== "windows" && f !== a.download ? `Get for ${OS_LABEL[os]}` : "Get";
  return (
    <a href={f.href} className={className} rel="noopener noreferrer" data-cursor="get it">
      {label}
      {size ? ` · ${size}` : ""}
    </a>
  );
}

function CopyLine({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-2 rounded-[14px] border-[1.5px] border-ink bg-ink p-2 pl-4 text-card">
      <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-[12.5px]">{text}</code>
      <button
        type="button"
        className="btn-ghost btn-sm shrink-0"
        onClick={() =>
          navigator.clipboard.writeText(text).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
          })
        }
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

/** The app's own page, as a dialog: what it is, how to install it, every download and the release details. */
/** Other registries a Docker image is pushed to: downloads whose "file" is an image name, not a file. */
const otherRegistries = (a: StoreApp) => (a.kind === "docker" ? (a.downloads ?? []).filter((d) => d.file.includes("/") && !/\.\w+$/.test(d.file)) : []);
const registryOf = (image: string) => (image.startsWith("ghcr.io/") ? "GitHub Container Registry" : image.includes(".") && image.split("/")[0].includes(".") ? image.split("/")[0] : "Docker Hub");

/** A pull line with the registry it comes from. */
function Pull({ from, text }: { from: string; text: string }) {
  return (
    <div className="grid gap-1.5">
      <p className="t-micro muted">From {from}</p>
      <CopyLine text={text} />
    </div>
  );
}

function Details({ a, onClose }: { a: StoreApp; onClose: () => void }) {
  const registries = otherRegistries(a);
  const info = [
    ["Version", a.version],
    ["Released", a.released],
    ["Download size", a.size],
    ["Runs on", a.kind === "app" ? platformsOf(a).map((p) => OS_LABEL[p]).join(", ") : undefined],
    ["Requires", a.requires],
    ["Publisher", a.publisher ?? "Mohammad Ramiz"],
    ["Price", "Free"],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <div className="viewer-ide relative grid max-h-full w-full max-w-[920px] overflow-y-auto rounded-[28px] border-[1.5px] border-ink bg-card text-ink">
      <div className={`grid gap-6 rounded-t-[26px] border-b-[1.5px] border-ink p-6 md:grid-cols-[auto_1fr] md:items-center md:p-8 ${TONE[a.tone]}`}>
        <Icon a={a} size="lg" />
        <div className="grid gap-3">
          <p className="t-label">
            {a.category}
            {a.publisher ? ` · ${a.publisher}` : ""}
          </p>
          <Dialog.Title className="t-h1 !text-[clamp(40px,5vw,72px)]">{a.name}</Dialog.Title>
          <Dialog.Description className="voice-sm max-w-[48ch]">{a.tagline}</Dialog.Description>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <GetButton a={a} />
            <Link href={`/shipyard/${a.slug}`} className="btn-ghost">
              Full page
            </Link>
            {a.system && (
              <Link href={`/work/${a.system}`} className="btn-ghost">
                Case study
              </Link>
            )}
          </div>
        </div>
        <Dialog.Close className="btn-ghost btn-sm absolute right-4 top-4" onClick={onClose}>
          Close
        </Dialog.Close>
      </div>

      <div className="grid gap-10 p-6 md:grid-cols-[3fr_2fr] md:p-8">
        <div className="grid content-start gap-8">
          <section className="grid gap-3">
            <h3 className="t-label muted">About</h3>
            <p className="voice-sm">{a.about}</p>
          </section>

          {a.features?.length ? (
            <section className="grid gap-3">
              <h3 className="t-label muted">Features</h3>
              <ul className="grid gap-2">
                {a.features.map((f) => (
                  <li key={f} className="flex gap-3 text-[15px]">
                    <span aria-hidden="true" className="mt-[7px] h-2 w-2 shrink-0 rounded-full bg-pink-deep" />
                    {f}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="grid gap-3">
            <h3 className="t-label muted">Install</h3>
            {a.install && (registries.length ? <Pull from={registryOf(a.download.file)} text={a.install} /> : <CopyLine text={a.install} />)}
            {registries.map((r) => (
              <Pull key={r.file} from={registryOf(r.file)} text={`docker pull ${r.file}:latest`} />
            ))}
            {a.steps?.length ? (
              <ol className="grid gap-2">
                {a.steps.map((s, i) => (
                  <li key={s} className="flex gap-3 text-[15px]">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-[1.5px] border-ink font-display text-[13px]">{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
            ) : null}
            {!a.install && !a.steps?.length && (
              <p className="text-[15px]">
                Download <span className="font-mono text-[13px]">{a.download.file}</span> and run it. If Windows SmartScreen warns about an unknown publisher, choose <strong>More info</strong>, then <strong>Run anyway</strong>.
              </p>
            )}
          </section>
        </div>

        <aside className="grid content-start gap-8">
          <dl className="grid gap-0 rounded-[18px] border-[1.5px] border-ink">
            {info.map(([k, v], i) => (
              <div key={k} className={`grid grid-cols-[110px_1fr] gap-3 px-4 py-3 ${i ? "border-t-[1.5px] border-line" : ""}`}>
                <dt className="t-micro muted pt-0.5">{k}</dt>
                <dd className="text-[14px] font-medium">{v}</dd>
              </div>
            ))}
          </dl>

          <section className="grid gap-3">
            <h3 className="t-label muted">{a.kind === "vscode" || a.kind === "pip" || a.kind === "docker" ? "Get it" : "Downloads"}</h3>
            <ul className="grid gap-2">
              {[a.download, ...Object.values(a.osDownloads ?? {}), ...(a.downloads ?? [])].filter((d, i, all) => all.findIndex((x) => x.href === d.href) === i).map((d, i) => (
                <li key={d.href}>
                  <a href={d.href} rel="noopener noreferrer" className="group flex items-center justify-between gap-3 rounded-[14px] border-[1.5px] border-ink px-4 py-3 transition-colors hover:bg-ink hover:text-card">
                    <span className="grid min-w-0">
                      <span className="text-[14px] font-semibold">{i === 0 ? a.download.label : d.label}</span>
                      <span className="truncate font-mono text-[11.5px] opacity-70">{d.file}</span>
                    </span>
                    <span aria-hidden="true">{d.href.startsWith("http") && !/\.(exe|msi|msix|whl|deb|zip|ya?ml|ps1)$/i.test(d.href) ? "↗" : "↓"}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>

          {a.links?.length ? (
            <ul className="t-label flex flex-wrap gap-x-5 gap-y-2">
              {a.links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} target="_blank" rel="noopener noreferrer" className="link">
                    {l.label} ↗
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

/** A real link to the app's page that opens the dialog on a plain click, so search engines and new tabs get the page. */
const peek = (open: () => void) => (e: React.MouseEvent) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
  e.preventDefault();
  open();
};

/** One listing: icon, name, publisher and kind, a two-line pitch, release chips, then Details and Get. */
function Card({ a, i, os, tab, onOpen }: { a: StoreApp; i: number; os?: OS; tab?: Platform; onOpen: () => void }) {
  return (
    <article className="store-card group grid grid-rows-[auto_1fr_auto] overflow-hidden rounded-[24px] border-[1.5px] border-ink bg-card transition-transform duration-300 hover:-translate-y-1" style={{ ["--rd" as string]: `${i * 70}ms` }}>
      {tab ? <CardChrome tab={tab} a={a} /> : <span aria-hidden="true" />}
      <div className="grid content-start gap-4 p-5">
        <div className="flex items-start gap-4">
          <button type="button" onClick={onOpen} aria-label={`Open ${a.name}`} className={`grid shrink-0 place-items-center rounded-[20px] border-[1.5px] border-ink p-2 ${TONE[a.tone]}`}>
            <span className="transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">
              <Icon a={a} size="sm" />
            </span>
          </button>
          <div className="grid min-w-0 gap-1.5">
            <Link href={`/shipyard/${a.slug}`} onClick={peek(onOpen)} className="t-h2 truncate text-left !text-[24px] !leading-none hover:text-blue">
              {a.name}
            </Link>
            <p className="t-micro muted truncate">{a.publisher ?? "Mohammad Ramiz"}</p>
            <p className="flex flex-wrap items-center gap-1.5">
              <span className={`t-micro rounded-full border-[1.5px] border-ink px-2 py-0.5 ${TONE[a.tone]}`}>{KIND_LABEL[a.kind]}</span>
              <span className="t-micro muted">{a.category.replace(/^VS Code · |^Python library · /, "")}</span>
            </p>
          </div>
        </div>
        <p className="line-clamp-2 text-[14.5px] leading-snug">{a.tagline}</p>
        <Meta a={a} os={os} />
      </div>
      <div className="flex items-center justify-between gap-2 border-t-[1.5px] border-ink px-5 py-3">
        <span className="t-label">Free</span>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onOpen} className="btn-ghost btn-sm">
            Details
          </button>
          <GetButton a={a} os={os} compact className="btn-pill btn-sm" />
        </div>
      </div>
    </article>
  );
}

/** A row on the All tab: a heading, a See all button and the first few listings of one kind. */
function Shelf({ title, blurb, apps, onSeeAll, onOpen }: { title: string; blurb: string; apps: StoreApp[]; onSeeAll: () => void; onOpen: (slug: string) => void }) {
  return (
    <section className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b-[1.5px] border-ink pb-3">
        <div className="grid gap-1">
          <h3 className="t-h2 !text-[28px]">{title}</h3>
          <p className="muted text-[14px]">{blurb}</p>
        </div>
        <button type="button" onClick={onSeeAll} className="btn-ghost btn-sm">
          See all {apps.length} →
        </button>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {apps.slice(0, 3).map((a, i) => (
          <Card key={a.slug} a={a} i={i} onOpen={() => onOpen(a.slug)} />
        ))}
      </div>
    </section>
  );
}

const KIND_LABEL: Record<StoreApp["kind"], string> = { app: "Desktop app", vscode: "VS Code extension", pip: "Python library", chrome: "Chrome extension", docker: "Docker image" };

/**
 * The All tab's scrolling banner: every item in turn, as a big colour block. It moves on by itself
 * every few seconds, holds still while hovered, focused, paused (the site's motion toggle) or under
 * reduced motion, and can be swiped, arrowed or jumped through with the dots.
 */
function Showcase({ apps, onOpen }: { apps: StoreApp[]; onOpen: (slug: string) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [hold, setHold] = useState(false);

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const n = (i + apps.length) % apps.length;
    el.scrollTo({ left: n * el.clientWidth, behavior: "smooth" });
  };

  // Track which slide is showing, however it got there (swipe, arrows, dots or autoplay).
  const onScroll = () => {
    const el = track.current;
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  useEffect(() => {
    const still = () => hold || document.documentElement.hasAttribute("data-paused") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setInterval(() => !still() && go(index + 1), 5000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, hold]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Everything in the Shipyard"
      className="store-card relative"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocusCapture={() => setHold(true)}
      onBlurCapture={() => setHold(false)}
    >
      <div ref={track} onScroll={onScroll} className="showcase flex snap-x snap-mandatory overflow-x-auto rounded-[32px] border-[1.5px] border-ink">
        {apps.map((a, i) => (
          <article
            key={a.slug}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${apps.length}: ${a.name}`}
            className={`grid w-full shrink-0 snap-start gap-8 p-7 md:min-h-[380px] md:grid-cols-[1fr_auto] md:items-center md:p-10 ${TONE[a.tone]}`}
          >
            <div className="grid content-center gap-4">
              <p className="t-label">
                {String(i + 1).padStart(2, "0")} / {String(apps.length).padStart(2, "0")} · {KIND_LABEL[a.kind]}
                {a.version ? ` · v${a.version}` : ""}
                {a.released ? ` · ${a.released}` : ""}
              </p>
              <h2 className="t-h1">{a.name}</h2>
              <p className="voice max-w-[26ch]">{a.tagline}</p>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <GetButton a={a} />
                <button type="button" onClick={() => onOpen(a.slug)} className="btn-ghost">
                  Details
                </button>
              </div>
            </div>
            <div className="hidden justify-self-end pr-6 md:block">
              <div className={i % 2 ? "rotate-[5deg]" : "rotate-[-6deg]"}>
                <Icon a={a} size="lg" />
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Choose a slide">
          {apps.map((a, i) => (
            <button
              key={a.slug}
              type="button"
              onClick={() => go(i)}
              aria-label={`Show ${a.name}`}
              aria-current={i === index ? "true" : undefined}
              className={`h-2.5 rounded-full border-[1.5px] border-ink transition-all duration-300 ${i === index ? "w-8 bg-ink" : "w-2.5 bg-transparent hover:bg-ink/30"}`}
            />
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => go(index - 1)} className="btn-ghost btn-sm" aria-label="Previous">
            ←
          </button>
          <button type="button" onClick={() => go(index + 1)} className="btn-ghost btn-sm" aria-label="Next">
            →
          </button>
        </div>
      </div>
    </section>
  );
}

export default function Store({ apps }: { apps: StoreApp[] }) {
  const fromUrl = useSyncExternalStore(noop, readParam, () => null);
  const tabFromUrl = useSyncExternalStore(noop, readTab, () => null);
  const [chosen, setChosen] = useState<string | null | undefined>(undefined);
  const [picked, setPicked] = useState<Filter | undefined>(undefined);
  const [query, setQuery] = useState("");
  const top = useRef<HTMLDivElement>(null);

  const filter: Filter = picked ?? (isFilter(tabFromUrl) ? tabFromUrl : "all");
  const openSlug = chosen === undefined ? fromUrl : chosen;
  const open = apps.find((a) => a.slug === openSlug);
  const q = query.trim().toLowerCase();

  const setParam = (key: string, value: string | null) => {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
    window.history.replaceState(null, "", url);
  };
  const show = (slug: string | null) => {
    setChosen(slug);
    setParam("app", slug);
  };
  const pick = (f: Filter, scroll = false) => {
    setPicked(f);
    setParam("tab", f === "all" ? null : f);
    if (scroll) top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const os = isOS(filter) ? filter : undefined;
  const list = apps.filter((a) => inFilter(a, filter) && matches(a, q));
  const current = FILTERS.find((f) => f.id === filter)!;
  // The Mac banner already says its builds are on the way, so it needs no empty card too.
  const empty = !q && !list.length && filter !== "macos" ? EMPTY[filter] : undefined;
  // Each platform's tab borrows a little of that platform's look; "All" stays in the site's own theme.
  const tab = filter === "all" ? undefined : (filter as Platform);
  // The All tab browses by shelf; a search, or any other tab, shows one grid.
  const browsing = filter === "all" && !q;

  return (
    <div ref={top} className="grid scroll-mt-[calc(var(--nav-h)+16px)] gap-8 lg:grid-cols-[230px_1fr] lg:gap-10">
      {/* Categories: a row of pills on small screens, a sticky sidebar on large ones */}
      <nav aria-label="Categories" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:sticky lg:top-[calc(var(--nav-h)+16px)] lg:mx-0 lg:grid lg:content-start lg:gap-7 lg:self-start lg:overflow-visible lg:p-0">
        {GROUPS.map((g) => (
          <div key={g} className="contents lg:grid lg:gap-1.5">
            <p className="t-label muted hidden pb-1 lg:block">{g}</p>
            {FILTERS.filter((f) => f.group === g).map((f) => {
              const n = apps.filter((a) => inFilter(a, f.id)).length;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={filter === f.id}
                  onClick={() => pick(f.id)}
                  className="btn-ghost btn-sm shrink-0 gap-2 lg:flex lg:w-full lg:justify-between"
                >
                  <span>{f.label}</span>
                  <span className="t-micro opacity-60">{n}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="grid min-w-0 content-start gap-8">
        {/* Search */}
        <label className="flex items-center gap-3 rounded-full border-[1.5px] border-ink bg-card px-5 py-3 focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-blue">
          <span aria-hidden="true" className="text-[18px] leading-none">
            ⌕
          </span>
          <span className="sr-only">Search the Shipyard</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder="Search apps, extensions, libraries and images"
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} className="t-micro muted hover:text-ink" aria-label="Clear search">
              Clear
            </button>
          )}
        </label>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="t-h2">{q ? `Results for “${query.trim()}”` : browsing ? "Featured" : current.label}</h2>
          <p className="t-label muted">
            {list.length} {list.length === 1 ? "item" : "items"}
            {q && filter !== "all" ? ` in ${current.label}` : ""}
          </p>
        </div>

        {browsing ? (
          <>
            <Showcase key="showcase" apps={apps} onOpen={show} />
            {SHELVES.map((sh) => {
              const items = apps.filter((a) => a.kind === sh.kind);
              return items.length ? <Shelf key={sh.kind} title={sh.title} blurb={sh.blurb} apps={items} onSeeAll={() => pick(sh.tab, true)} onOpen={show} /> : null;
            })}
          </>
        ) : (
          <>
            {tab && !q && (list.length > 0 || tab === "macos") && <TabBanner key={`banner-${tab}`} tab={tab} apps={list} onOpen={show} />}

            {/* Keyed by filter so the cards replay their entrance on every switch */}
            <div key={filter} className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((a, i) => (
                <Card key={a.slug} a={a} i={i} os={os} tab={q ? undefined : tab} onOpen={() => show(a.slug)} />
              ))}
              {empty && (
                <div className="store-card grid content-center justify-items-start gap-4 rounded-[24px] border-[1.5px] border-dashed border-ink p-6 sm:col-span-2 xl:col-span-3">
                  <span aria-hidden="true" className={`grid h-16 w-16 place-items-center rounded-[18px] border-[1.5px] border-ink font-mono text-[24px] font-bold ${empty.tone}`}>
                    {empty.mark}
                  </span>
                  <p className="t-h2">{empty.title}</p>
                  <p className="voice-sm muted max-w-[52ch]">{empty.body}</p>
                </div>
              )}
              {q && !list.length && (
                <div className="grid justify-items-start gap-4 rounded-[24px] border-[1.5px] border-dashed border-ink p-6 sm:col-span-2 xl:col-span-3">
                  <p className="t-h2">Nothing matches “{query.trim()}”</p>
                  <p className="voice-sm muted max-w-[52ch]">Try a shorter word, or search everything instead of one category.</p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => setQuery("")} className="btn-ghost btn-sm">
                      Clear search
                    </button>
                    {filter !== "all" && (
                      <button type="button" onClick={() => pick("all")} className="btn-pill btn-sm">
                        Search all of Shipyard
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {(filter === "all" || filter === "windows") && <p className="t-label muted pt-4">If Windows SmartScreen warns about an unknown publisher, choose More info, then Run anyway.</p>}
      </div>

      <Dialog.Root open={!!open} onOpenChange={(o) => !o && show(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="viewer-overlay fixed inset-0 z-[90] bg-ink/70 backdrop-blur-sm" />
          <Dialog.Content className="fixed inset-0 z-[91] flex items-center justify-center p-3 outline-none md:p-6" onClick={(e) => e.target === e.currentTarget && show(null)}>
            {open && <Details a={open} onClose={() => show(null)} />}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
