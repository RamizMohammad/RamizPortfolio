import Image from "next/image";
import type { StoreApp } from "@/content/store";

/**
 * A glimpse of each platform's own look, used only on that platform's tab: the site's theme stays
 * in charge everywhere else. Every mark here is drawn generically (window buttons, a terminal,
 * an editor), never a vendor's logo.
 */
export type Platform = "windows" | "macos" | "linux" | "vscode" | "pip" | "chrome" | "docker";

const SEGOE = { fontFamily: '"Segoe UI Variable", "Segoe UI", system-ui, sans-serif' };
const SF = { fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif' };
const UBUNTU = { fontFamily: 'Ubuntu, "Cantarell", system-ui, sans-serif' };

/** The image a Docker card pulls: the name from its install line ("docker pull user/image:tag"), else user/slug. */
const imageOf = (a: StoreApp) => a.install?.match(/docker\s+pull\s+(\S+)/)?.[1] ?? `ramizmohammad/${a.slug}`;

function MiniIcon({ a, size = 32, radius = 8 }: { a: StoreApp; size?: number; radius?: number }) {
  return a.logo ? (
    <Image src={a.logo.src} alt="" width={size} height={size} className="shrink-0 bg-white object-cover" style={{ width: size, height: size, borderRadius: radius }} />
  ) : (
    <span className="grid shrink-0 place-items-center bg-white font-display text-[#121016]" style={{ width: size, height: size, fontSize: size * 0.55, borderRadius: radius }}>
      {a.name[0].toUpperCase()}
    </span>
  );
}

/** Newest first, by the release date as shown ("21 Sep 2026"); undated items last. */
const byRelease = (apps: StoreApp[]) => [...apps].sort((x, y) => (Date.parse(y.released ?? "") || 0) - (Date.parse(x.released ?? "") || 0));

/** Anything in a banner that stands for an app opens that app's page. */
function Open({ a, onOpen, className, children }: { a: StoreApp; onOpen: (slug: string) => void; className?: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={() => onOpen(a.slug)} aria-label={`Open ${a.name}`} className={className}>
      {children}
    </button>
  );
}

const Lights = () => (
  <span className="flex gap-1.5" aria-hidden="true">
    <i className="h-3 w-3 rounded-full bg-[#ff5f57]" />
    <i className="h-3 w-3 rounded-full bg-[#febc2e]" />
    <i className="h-3 w-3 rounded-full bg-[#28c840]" />
  </span>
);

/** The thin title bar a card wears on its platform's tab. */
export function CardChrome({ tab, a }: { tab: Platform; a: StoreApp }) {
  const base = "flex h-8 shrink-0 items-center gap-2 border-b-[1.5px] border-ink px-3 text-[12px]";
  switch (tab) {
    case "windows":
      return (
        <div className={`${base} justify-between bg-white text-[#1b1b1b]`} style={SEGOE} aria-hidden="true">
          <span className="truncate">{a.name}</span>
          <span className="flex items-center gap-4 text-[13px] text-[#5d5d5d]">
            <span>—</span>
            <span className="text-[11px]">▢</span>
            <span className="transition-colors group-hover:text-[#c42b1c]">✕</span>
          </span>
        </div>
      );
    case "macos":
      return (
        <div className={`${base} relative bg-[#ececec] text-[#3a3a3a]`} style={SF} aria-hidden="true">
          <Lights />
          <span className="absolute inset-x-0 text-center font-medium">{a.name}</span>
        </div>
      );
    case "linux":
      return (
        <div className={`${base} relative justify-end bg-[#2c2c2c] text-[#eee]`} style={UBUNTU} aria-hidden="true">
          <span className="absolute inset-x-0 text-center font-medium">ramiz@shipyard: ~/{a.slug}</span>
          <span className="relative flex gap-1.5">
            <i className="h-3.5 w-3.5 rounded-full bg-[#4a4a4a]" />
            <i className="h-3.5 w-3.5 rounded-full bg-[#4a4a4a]" />
            <i className="h-3.5 w-3.5 rounded-full bg-[#e95420]" />
          </span>
        </div>
      );
    case "vscode":
      return (
        <div className={`${base} !gap-0 !px-0 bg-[#252526] text-[#cccccc]`} aria-hidden="true">
          <span className="flex h-full items-center gap-2 border-t-2 border-[#3794ff] bg-[#1e1e1e] px-3 font-mono text-[11.5px] text-white">
            {a.slug}.vsix <span className="text-[#8b8b8b]">×</span>
          </span>
        </div>
      );
    case "pip":
      return (
        <div className={`${base} bg-[#1b2733] font-mono text-[11.5px] text-[#e7eef5]`} aria-hidden="true">
          <span className="text-[#ffd43b]">&gt;&gt;&gt;</span>
          <span className="truncate">import {a.slug.replace(/-/g, "_")}</span>
        </div>
      );
    case "chrome":
      return (
        <div className={`${base} items-end !pb-0 bg-[#dee1e6] text-[#3c4043]`} aria-hidden="true">
          <span className="flex h-6 items-center gap-1.5 rounded-t-[8px] bg-white px-3 text-[11.5px]">
            <span className="text-[13px]">🧩</span>
            {a.name}
          </span>
        </div>
      );
    case "docker":
      return (
        <div className={`${base} bg-[#0b2a45] font-mono text-[11.5px] text-[#e5f2fc]`} aria-hidden="true">
          <span className="text-[#5bb8f5]">$</span>
          <span className="truncate">docker pull {imageOf(a)}</span>
        </div>
      );
  }
}

const TAB_LABEL: Record<Platform, string> = {
  windows: "Start menu",
  macos: "Launchpad",
  linux: "App grid",
  vscode: "Extensions Marketplace",
  pip: "Package index",
  chrome: "Extensions page",
  docker: "Images",
};

function Frame({ tab, className = "", children }: { tab: Platform; className?: string; children: React.ReactNode }) {
  return (
    <section aria-label={`${TAB_LABEL[tab]} preview`} className={`store-card relative overflow-hidden rounded-[28px] border-[1.5px] border-ink ${className}`}>
      {children}
    </section>
  );
}

/** The banner at the top of a platform's tab: that platform's own launcher or store, filled with my apps. */
export function TabBanner({ tab, apps, onOpen }: { tab: Platform; apps: StoreApp[]; onOpen: (slug: string) => void }) {
  switch (tab) {
    case "windows": {
      const recent = byRelease(apps).filter((a) => a.released).slice(0, 4);
      return (
        <Frame tab={tab}>
          <div className="absolute inset-0" style={{ background: "radial-gradient(120% 90% at 78% 115%, #0a4fd6 0%, #3f8cff 26%, #9cc3ff 50%, #e6efff 76%, #f6f9ff 100%)" }} />
          <div className="relative flex justify-center px-4 pb-20 pt-6 md:pt-8">
            {/* Start menu */}
            <div className="w-full max-w-[620px] rounded-[10px] border border-black/10 bg-[#f3f3f3]/90 text-[#1b1b1b] shadow-[0_24px_60px_rgb(0_40_120/0.35)] backdrop-blur-xl" style={SEGOE}>
              <div className="px-5 pt-5 md:px-8 md:pt-7">
                <div className="flex h-9 items-center gap-3 rounded-full border border-black/10 border-b-[#0067c0] bg-white px-4 text-[13px] text-[#5d5d5d]">
                  <span aria-hidden="true">⌕</span>
                  Search for apps, settings and documents
                </div>
                <div className="mt-5 flex items-center justify-between">
                  <b className="text-[14px] font-semibold">Pinned</b>
                  <span className="rounded-[4px] border border-black/10 bg-white px-2 py-0.5 text-[12px]">All ›</span>
                </div>
                <ul className="mt-2 grid grid-cols-3 sm:grid-cols-6">
                  {apps.map((a) => (
                    <li key={a.slug}>
                      <Open a={a} onOpen={onOpen} className="grid w-full justify-items-center gap-1.5 rounded-[6px] px-1 py-3 transition-colors hover:bg-white/80">
                        <MiniIcon a={a} size={36} radius={8} />
                        <span className="w-full truncate text-center text-[12px]">{a.name}</span>
                      </Open>
                    </li>
                  ))}
                </ul>
                {recent.length > 0 && (
                  <>
                    <b className="mt-4 block text-[14px] font-semibold">Recommended</b>
                    <ul className="mt-2 grid gap-1 pb-2 sm:grid-cols-2">
                      {recent.map((a) => (
                        <li key={a.slug}>
                          <Open a={a} onOpen={onOpen} className="flex w-full items-center gap-3 rounded-[6px] p-2 text-left transition-colors hover:bg-white/80">
                            <MiniIcon a={a} size={30} radius={6} />
                            <span className="grid min-w-0">
                              <span className="truncate text-[13px]">{a.name}</span>
                              <span className="truncate text-[11.5px] text-[#5d5d5d]">Released {a.released}</span>
                            </span>
                          </Open>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
              <div className="mt-3 flex items-center justify-between rounded-b-[10px] border-t border-black/10 bg-black/[0.03] px-5 py-3 text-[13px] md:px-8">
                <span className="flex items-center gap-3">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-[#0067c0] text-[12px] font-semibold text-white">MR</span>
                  Mohammad Ramiz
                </span>
                <span aria-hidden="true" className="text-[16px] text-[#5d5d5d]">
                  ⏻
                </span>
              </div>
            </div>
          </div>
          {/* Taskbar */}
          <div className="absolute inset-x-0 bottom-0 flex h-12 items-center justify-center gap-2 border-t border-white/60 bg-white/70 backdrop-blur-md">
            <span aria-hidden="true" className="grid h-9 w-9 grid-cols-2 gap-[2px] rounded-[6px] bg-white/90 p-[9px]">
              <i className="rounded-[1px] bg-[#0067c0]" />
              <i className="rounded-[1px] bg-[#0067c0]" />
              <i className="rounded-[1px] bg-[#0067c0]" />
              <i className="rounded-[1px] bg-[#0067c0]" />
            </span>
            {apps.map((a, i) => (
              <Open key={a.slug} a={a} onOpen={onOpen} className="relative grid h-9 w-9 place-items-center rounded-[6px] hover:bg-white/80">
                <MiniIcon a={a} size={24} radius={5} />
                {i === 0 && <i className="absolute -bottom-0.5 h-[3px] w-3 rounded-full bg-[#0067c0]" />}
              </Open>
            ))}
          </div>
        </Frame>
      );
    }

    case "macos":
      return (
        <Frame tab={tab}>
          <div className="absolute inset-0" style={{ background: "linear-gradient(140deg, #3b2a8a 0%, #8a3fa4 38%, #e2678d 68%, #f7b26a 100%)" }} />
          <div className="absolute inset-0 bg-black/25 backdrop-blur-[2px]" />
          <div className="relative flex h-7 items-center gap-5 bg-white/20 px-4 text-[12.5px] text-white backdrop-blur-md" style={SF}>
            <b className="font-semibold">Shipyard</b>
            <span>File</span>
            <span>Edit</span>
            <span>View</span>
            <span className="hidden sm:inline">Window</span>
          </div>
          {/* Launchpad */}
          <div className="relative grid justify-items-center px-6 pb-28 pt-8" style={SF}>
            <div className="flex h-8 w-[220px] items-center justify-center gap-2 rounded-[8px] border border-white/30 bg-white/15 text-[13px] text-white/80">
              <span aria-hidden="true">⌕</span> Search
            </div>
            {apps.length ? (
              <ul className="mt-8 grid w-full max-w-[720px] grid-cols-3 gap-y-7 sm:grid-cols-5 md:grid-cols-6">
                {apps.map((a) => (
                  <li key={a.slug} className="grid justify-items-center">
                    <Open a={a} onOpen={onOpen} className="grid justify-items-center gap-2 transition-transform hover:scale-105">
                      <MiniIcon a={a} size={64} radius={15} />
                      <span className="max-w-[96px] truncate text-[12.5px] text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.5)]">{a.name}</span>
                    </Open>
                  </li>
                ))}
              </ul>
            ) : (
              <>
                <ul className="mt-8 flex gap-10">
                  {[0, 1, 2].map((i) => (
                    <li key={i} className="grid justify-items-center gap-2">
                      <span className="h-16 w-16 rounded-[15px] border-2 border-dashed border-white/70" />
                      <span className="h-2 w-12 rounded-full bg-white/40" />
                    </li>
                  ))}
                </ul>
                <p className="mt-6 text-center text-[14px] text-white">Native builds are being packed. Check back soon.</p>
              </>
            )}
            <span aria-hidden="true" className="mt-8 flex gap-2">
              <i className="h-1.5 w-1.5 rounded-full bg-white" />
              <i className="h-1.5 w-1.5 rounded-full bg-white/40" />
            </span>
          </div>
          {/* Dock */}
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-end gap-2 rounded-[18px] border border-white/40 bg-white/30 px-3 py-2 backdrop-blur-md">
            {apps.length
              ? apps.map((a) => (
                  <Open key={a.slug} a={a} onOpen={onOpen} className="transition-transform hover:-translate-y-1.5">
                    <MiniIcon a={a} size={40} radius={10} />
                  </Open>
                ))
              : [0, 1, 2].map((i) => <span key={i} className="h-10 w-10 rounded-[10px] border-2 border-dashed border-white/70" />)}
          </div>
        </Frame>
      );

    case "linux":
      return (
        <Frame tab={tab} className="bg-[#2c001e]">
          <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, #77216f 0%, #4a1a4a 45%, #2c001e 100%)" }} />
          <div className="relative flex h-7 items-center justify-between bg-black px-4 text-[12.5px] text-white" style={UBUNTU}>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5">Activities</span>
            <span className="font-medium">Show Apps</span>
            <span aria-hidden="true">⏻</span>
          </div>
          <div className="relative flex" style={UBUNTU}>
            {/* Dock */}
            <div className="flex w-14 shrink-0 flex-col items-center gap-2 bg-black/45 py-3">
              {apps.map((a, i) => (
                <Open key={a.slug} a={a} onOpen={onOpen} className="relative grid h-10 w-10 place-items-center rounded-[8px] hover:bg-white/15">
                  <MiniIcon a={a} size={30} radius={7} />
                  {i === 0 && <i className="absolute -left-1.5 h-1.5 w-1.5 rounded-full bg-[#e95420]" />}
                </Open>
              ))}
              <span aria-hidden="true" className="mt-auto grid h-10 w-10 grid-cols-3 place-items-center gap-0.5 rounded-[8px] bg-white/15 p-2.5">
                {Array.from({ length: 9 }, (_, i) => (
                  <i key={i} className="h-1 w-1 rounded-full bg-white" />
                ))}
              </span>
            </div>
            {/* App grid */}
            <div className="grid min-w-0 flex-1 justify-items-center px-6 pb-10 pt-6">
              <div className="flex h-9 w-full max-w-[320px] items-center gap-2 rounded-full bg-white/10 px-4 text-[13px] text-white/70">
                <span aria-hidden="true">⌕</span> Type to search
              </div>
              <ul className="mt-8 grid w-full max-w-[640px] grid-cols-3 gap-y-7 sm:grid-cols-4 md:grid-cols-6">
                {apps.map((a) => (
                  <li key={a.slug} className="grid justify-items-center">
                    <Open a={a} onOpen={onOpen} className="grid justify-items-center gap-2 rounded-[12px] px-3 py-2 transition-colors hover:bg-white/10">
                      <MiniIcon a={a} size={56} radius={12} />
                      <span className="max-w-[96px] truncate text-[12.5px] text-white">{a.name}</span>
                    </Open>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Frame>
      );

    case "vscode": {
      const first = apps[0];
      return (
        <Frame tab={tab} className="bg-[#1e1e1e] text-[#cccccc]">
          <div className="flex h-8 items-center justify-center bg-[#3c3c3c] text-[12px] text-[#cccccc]">Extensions — Shipyard</div>
          <div className="flex min-h-[320px]">
            {/* Activity bar, with Extensions selected */}
            <div className="hidden w-12 shrink-0 flex-col items-center gap-4 bg-[#333333] py-4 sm:flex" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className={`flex w-full justify-center ${i === 4 ? "border-l-2 border-white" : ""}`}>
                  <i className={`h-5 w-5 rounded-[4px] ${i === 4 ? "grid grid-cols-2 gap-[2px] p-0" : "border-2 border-[#858585]"}`}>
                    {i === 4 && [0, 1, 2, 3].map((j) => <b key={j} className={`rounded-[1px] ${j === 1 ? "translate-x-[2px] -translate-y-[2px] bg-white" : "bg-[#cccccc]"}`} />)}
                  </i>
                </span>
              ))}
            </div>
            {/* Marketplace list */}
            <div className="w-full shrink-0 border-r border-black/40 bg-[#252526] md:w-[300px]">
              <p className="px-4 py-2.5 text-[11px] font-semibold tracking-wide">EXTENSIONS: MARKETPLACE</p>
              <div className="mx-3 mb-2 border border-[#007fd4] bg-[#3c3c3c] px-2 py-1 text-[12.5px] text-[#cccccc]">@publisher:MohammadRamiz</div>
              <ul>
                {apps.map((a, i) => (
                  <li key={a.slug}>
                    <Open a={a} onOpen={onOpen} className={`flex w-full gap-3 px-3 py-2.5 text-left ${i === 0 ? "bg-[#04395e]" : "hover:bg-[#2a2d2e]"}`}>
                      <MiniIcon a={a} size={40} radius={4} />
                      <span className="grid min-w-0 flex-1 gap-0.5">
                        <span className="flex items-baseline gap-2">
                          <span className="truncate text-[13px] font-semibold text-white">{a.name}</span>
                          {a.version && <span className="text-[11.5px] text-[#8b8b8b]">{a.version}</span>}
                        </span>
                        <span className="truncate text-[12px]">{a.tagline}</span>
                        <span className="flex items-center justify-between gap-2 text-[11.5px] text-[#8b8b8b]">
                          Mohammad Ramiz
                          <span className="rounded-[2px] bg-[#0e639c] px-1.5 py-px text-[11px] text-white">Install</span>
                        </span>
                      </span>
                    </Open>
                  </li>
                ))}
              </ul>
            </div>
            {/* The first extension's page */}
            {first && (
              <div className="hidden min-w-0 flex-1 md:block">
                <div className="flex h-9 bg-[#252526]">
                  <span className="flex items-center gap-2 border-t-2 border-[#3794ff] bg-[#1e1e1e] px-4 text-[12px] text-white">
                    Extension: {first.name} <span className="text-[#8b8b8b]">×</span>
                  </span>
                </div>
                <div className="flex gap-5 p-6">
                  <MiniIcon a={first} size={96} radius={6} />
                  <div className="grid min-w-0 content-start gap-2">
                    <p className="text-[24px] font-semibold leading-tight text-white">{first.name}</p>
                    <p className="text-[13px]">
                      <span className="text-[#3794ff]">Mohammad Ramiz</span>
                      {first.version ? <span className="text-[#8b8b8b]"> | v{first.version}</span> : null}
                    </p>
                    <p className="text-[13.5px]">{first.tagline}</p>
                    <Open a={first} onOpen={onOpen} className="mt-1 w-fit rounded-[2px] bg-[#0e639c] px-3 py-1 text-[12.5px] text-white hover:bg-[#1177bb]">
                      Install
                    </Open>
                  </div>
                </div>
                <div className="mx-6 flex gap-6 border-b border-white/10 text-[11.5px]">
                  <span className="border-b border-[#3794ff] pb-2 text-white">DETAILS</span>
                  <span className="pb-2">FEATURES</span>
                  <span className="pb-2">CHANGELOG</span>
                </div>
                <ul className="grid gap-1.5 px-6 py-4 text-[12.5px]">
                  {(first.features ?? []).slice(0, 3).map((x) => (
                    <li key={x} className="truncate">
                      • {x}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div className="flex h-6 items-center gap-4 bg-[#007acc] px-3 font-mono text-[11.5px] text-white">
            <span>⎇ main</span>
            <span>✓ {apps.length} extensions</span>
            <span className="ml-auto hidden sm:inline">UTF-8 · Python</span>
          </div>
        </Frame>
      );
    }

    case "pip":
      return (
        <Frame tab={tab} className="bg-white text-[#1b1b1b]">
          <div className="flex items-center gap-4 bg-[#1b2733] px-5 py-4 text-white">
            <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-[8px] bg-[#ffd43b] font-mono text-[14px] font-bold text-[#1b2733]">
              py
            </span>
            <div className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-[4px] bg-white px-3 text-[13px] text-[#5d5d5d]">
              <span aria-hidden="true">⌕</span>
              <span className="truncate">Search projects</span>
            </div>
            <span className="hidden gap-4 text-[13px] sm:flex">
              <span>Help</span>
              <span>Docs</span>
            </span>
          </div>
          <div className="flex items-center justify-between border-b border-[#e1e4e8] px-5 py-3 text-[13px]">
            <span>
              <b>{apps.length}</b> projects by Mohammad Ramiz
            </span>
            <span className="text-[#5d5d5d]">Order by: Date last updated ▾</span>
          </div>
          <ul>
            {byRelease(apps).map((a) => (
              <li key={a.slug}>
                <Open a={a} onOpen={onOpen} className="grid w-full gap-1.5 border-b border-[#e1e4e8] px-5 py-4 text-left transition-colors hover:bg-[#f5f7fa]">
                  <span className="flex flex-wrap items-baseline gap-x-3">
                    <b className="text-[15px] text-[#0b4c8c]">
                      {a.slug} {a.version}
                    </b>
                    {a.released && <span className="ml-auto text-[12.5px] text-[#5d5d5d]">{a.released}</span>}
                  </span>
                  <span className="text-[13.5px] text-[#3d3d3d]">{a.tagline}</span>
                  <code className="w-fit rounded-[4px] bg-[#f1f3f5] px-2 py-0.5 font-mono text-[12px]">pip install {a.slug}</code>
                </Open>
              </li>
            ))}
          </ul>
        </Frame>
      );

    case "chrome":
      return (
        <Frame tab={tab} className="bg-[#f8f9fa] text-[#202124]">
          <div className="flex h-10 items-end gap-1 bg-[#dee1e6] px-3">
            <span className="flex h-8 items-center gap-2 rounded-t-[10px] bg-white px-4 text-[12.5px]">🧩 Extensions</span>
            <span className="mb-2 ml-1 text-[18px] text-[#5f6368]">+</span>
          </div>
          <div className="flex items-center gap-3 border-b border-[#dadce0] bg-white px-3 py-2">
            <span className="text-[#5f6368]">←</span>
            <span className="text-[#5f6368]">→</span>
            <span className="flex-1 rounded-full bg-[#f1f3f4] px-4 py-1.5 text-[13px]">chrome://extensions</span>
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-[#dadce0] bg-white px-5 py-3">
            <span className="text-[18px]">Extensions</span>
            <span className="hidden flex-1 justify-center sm:flex">
              <span className="w-full max-w-[360px] rounded-full bg-[#f1f3f4] px-4 py-1.5 text-[13px] text-[#5f6368]">⌕ Search extensions</span>
            </span>
            <span className="flex items-center gap-2 text-[12.5px] text-[#5f6368]">
              Developer mode
              <i className="relative h-[14px] w-[30px] rounded-full bg-[#8ab4f8]">
                <i className="absolute -top-[3px] right-0 h-5 w-5 rounded-full bg-[#1a73e8] shadow" />
              </i>
            </span>
          </div>
          <div className="flex flex-wrap gap-2 px-5 pt-4">
            {["Load unpacked", "Pack extension", "Update"].map((b, i) => (
              <span key={b} className={`rounded-[4px] border bg-white px-3 py-1 text-[12.5px] ${i === 0 ? "border-[#1a73e8] text-[#1a73e8]" : "border-[#dadce0] text-[#5f6368]"}`}>
                {b}
              </span>
            ))}
          </div>
          <ul className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {apps.map((a) => (
              <li key={a.slug}>
                <Open a={a} onOpen={onOpen} className="grid h-full w-full rounded-[8px] border border-[#dadce0] bg-white text-left shadow-[0_1px_2px_rgb(60_64_67/0.15)] transition-shadow hover:shadow-[0_2px_8px_rgb(60_64_67/0.25)]">
                  <span className="flex gap-3 p-4">
                    <MiniIcon a={a} size={36} radius={6} />
                    <span className="grid min-w-0 gap-1">
                      <span className="flex items-baseline gap-2">
                        <span className="truncate text-[14px] font-medium">{a.name}</span>
                        {a.version && <span className="text-[12px] text-[#5f6368]">{a.version}</span>}
                      </span>
                      <span className="line-clamp-2 text-[12.5px] text-[#5f6368]">{a.tagline}</span>
                    </span>
                  </span>
                  <span className="flex items-center justify-between border-t border-[#dadce0] px-4 py-2.5 text-[13px]">
                    <span className="flex gap-4 text-[#1a73e8]">
                      <span>Details</span>
                      <span>Remove</span>
                    </span>
                    <i className="relative h-[14px] w-[30px] rounded-full bg-[#8ab4f8]">
                      <i className="absolute -top-[3px] right-0 h-5 w-5 rounded-full bg-[#1a73e8] shadow" />
                    </i>
                  </span>
                </Open>
              </li>
            ))}
          </ul>
        </Frame>
      );

    case "docker":
      return (
        <Frame tab={tab} className="bg-[#0b2a45] text-[#e5f2fc]">
          <div className="flex h-11 items-center gap-4 bg-[#0f3557] px-4 text-[12.5px]">
            <span aria-hidden="true" className="grid grid-cols-3 gap-[2px]">
              {Array.from({ length: 6 }, (_, i) => (
                <i key={i} className={`h-[7px] w-[8px] rounded-[1px] ${i === 2 ? "bg-transparent" : "bg-[#5bb8f5]"}`} />
              ))}
            </span>
            <span className="flex h-7 max-w-[320px] flex-1 items-center gap-2 rounded-[6px] bg-white/10 px-3 text-[#9cc3e0]">⌕ Search images</span>
            <span className="ml-auto hidden text-[#9cc3e0] sm:inline">hub.docker.com</span>
          </div>
          <div className="flex">
            <ul className="hidden w-44 shrink-0 border-r border-white/10 py-3 text-[13px] sm:block">
              {["Containers", "Images", "Volumes", "Builds", "Docker Hub"].map((n) => (
                <li key={n} className={`border-l-2 px-4 py-2 ${n === "Images" ? "border-[#1d63ed] bg-white/10 font-semibold text-white" : "border-transparent text-[#9cc3e0]"}`}>
                  {n}
                </li>
              ))}
            </ul>
            <div className="min-w-0 flex-1 p-5">
              <p className="text-[18px] font-semibold text-white">Images</p>
              <p className="text-[12.5px] text-[#9cc3e0]">{apps.length} images, pulled from Docker Hub</p>
              <div className="mt-4 grid grid-cols-[1fr_64px_40px] gap-3 border-b border-white/10 pb-2 text-[11px] uppercase tracking-wide text-[#9cc3e0] sm:grid-cols-[1fr_80px_80px_40px]">
                <span>Name</span>
                <span>Tag</span>
                <span className="hidden sm:inline">Size</span>
                <span>Run</span>
              </div>
              <ul>
                {apps.map((a) => (
                  <li key={a.slug}>
                    <Open a={a} onOpen={onOpen} className="grid w-full grid-cols-[1fr_64px_40px] items-center gap-3 border-b border-white/10 py-3 text-left transition-colors hover:bg-white/5 sm:grid-cols-[1fr_80px_80px_40px]">
                      <span className="flex min-w-0 items-center gap-3">
                        <MiniIcon a={a} size={28} radius={6} />
                        <span className="grid min-w-0">
                          <span className="truncate font-mono text-[12.5px] text-white">{imageOf(a)}</span>
                          <span className="truncate text-[11.5px] text-[#9cc3e0]">{a.name}</span>
                        </span>
                      </span>
                      <span className="font-mono text-[12px]">{a.version ?? "latest"}</span>
                      <span className="hidden text-[12px] sm:inline">{a.size ?? "—"}</span>
                      <span aria-hidden="true" className="grid h-7 w-7 place-items-center rounded-full bg-[#1d63ed] text-[10px] text-white">
                        ▶
                      </span>
                    </Open>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Frame>
      );
  }
}
