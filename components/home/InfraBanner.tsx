"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { hostStatus, LED, uptime, useInfraFeed } from "@/components/infra/feed";

/** Tiny inline meter for a server row. */
function Mini({ label, value }: { label: string; value: number | null }) {
  const v = Math.min(100, value ?? 0);
  return (
    <span className="hidden items-center gap-1.5 sm:flex" title={`${label} ${value == null ? "—" : `${Math.round(v)}%`}`}>
      <span className="t-micro opacity-50">{label}</span>
      <span className="h-1.5 w-12 overflow-hidden rounded-full bg-white/10">
        <span className={`block h-full rounded-full transition-[width] duration-700 ${v >= 85 ? "bg-[#ff5f57]" : "bg-lime"}`} style={{ width: `${v}%` }} />
      </span>
    </span>
  );
}

/**
 * The home page's live infra banner. Every server in the status feed gets a row, so a machine added to
 * services.json shows up here (and on /infra) without touching the site. The whole banner opens /infra.
 * It only polls once it's near the screen.
 */
export default function InfraBanner({ url }: { url?: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !url) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setNear(true), io.disconnect()), { rootMargin: "400px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [url]);
  const { data, error } = useInfraFeed(url, { every: 30000, enabled: near });

  const servers = data?.servers ?? [];
  const services = servers.flatMap((s) => s.services);
  const up = services.filter((s) => s.status === "up").length;
  const online = servers.filter((s) => s.host.status === "up").length;

  return (
    <Link
      ref={ref}
      href="/infra"
      className="banner group relative grid min-h-[360px] content-between gap-6 overflow-hidden rounded-[28px] border-[1.5px] border-ink bg-[#121016] p-6 text-[#f2eefb] md:p-7"
    >
      <span className="infra-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <span className="relative flex items-start justify-between gap-4">
        <span className="grid gap-1">
          <span className="t-micro opacity-60">~/infra · live from Beszel</span>
          <span className="t-h2 !text-[40px] !leading-none">Live infra</span>
        </span>
        <span className="t-micro flex shrink-0 items-center gap-2 rounded-full border border-white/20 px-3 py-1.5">
          <span className={`h-2 w-2 rounded-full ${!url || (error && !data) ? LED.unknown : data ? `${LED.up} infra-led` : LED.unknown}`} aria-hidden="true" />
          {!url ? "Coming online" : data ? `${online}/${servers.length} online` : error ? "Reconnecting" : "Connecting"}
        </span>
      </span>

      <span className="relative grid gap-2" aria-live="polite">
        {data
          ? servers.map((s) => {
              const st = hostStatus(s.host.status);
              const sUp = s.services.filter((x) => x.status === "up").length;
              return (
                <span key={s.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-[14px] border border-white/10 bg-white/[0.04] px-4 py-3 transition-colors duration-300 group-hover:border-white/20">
                  <span className={`h-2.5 w-2.5 rounded-full ${LED[st]} ${st === "up" ? "infra-led" : ""}`} aria-hidden="true" />
                  <span className="grid min-w-0">
                    <span className="truncate text-[16px] font-semibold">{s.name}</span>
                    <span className="t-micro opacity-60">
                      {st === "up" ? `up ${uptime(s.host.uptimeSeconds)}` : st === "down" ? "offline" : "no data"}
                      {s.services.length ? ` · ${sUp}/${s.services.length} services` : ""}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <Mini label="CPU" value={s.host.cpu} />
                    <Mini label="MEM" value={s.host.memory} />
                  </span>
                </span>
              );
            })
          : [0, 1, 2].map((i) => <span key={i} className="h-[62px] animate-pulse rounded-[14px] border border-white/10 bg-white/[0.04]" aria-hidden="true" />)}
        {!url && <span className="t-micro opacity-60">Every machine I run and the services on it, in real time.</span>}
      </span>

      <span className="relative flex items-center justify-between gap-3">
        <span className="t-micro opacity-60">{data ? `${up} of ${services.length} services up` : "Docker · nginx · Beszel"}</span>
        <span className="t-label flex items-center gap-2 rounded-full bg-lime px-4 py-2 text-[#121016]">
          Open live infra
          <span className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true">→</span>
        </span>
      </span>
    </Link>
  );
}
