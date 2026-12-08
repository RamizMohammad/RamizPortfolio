"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { hostStatus, LED, SERVER_TONES, uptime, useInfraFeed } from "@/components/infra/feed";

/** A slim percentage bar for the cards. */
function Bar({ label, value }: { label: string; value: number | null }) {
  const v = value ?? 0;
  const tone = v >= 90 ? "bg-[#ff5f57]" : v >= 70 ? "bg-card" : "bg-[#121016]";
  return (
    <div className="grid grid-cols-[52px_1fr_38px] items-center gap-2">
      <span className="t-micro opacity-70">{label}</span>
      <span className="h-2 overflow-hidden rounded-full border border-[#121016]/40">
        <span className={`block h-full rounded-full transition-[width] duration-700 ${tone}`} style={{ width: `${Math.min(100, v)}%` }} />
      </span>
      <span className="text-right font-mono text-[12px]">{value == null ? "—" : `${Math.round(v)}%`}</span>
    </div>
  );
}

const ROW = "server-row flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(280px,1fr))] lg:overflow-visible";
const CARD = "server-card group grid w-[min(300px,82vw)] shrink-0 lg:w-auto snap-start content-start gap-5 rounded-[24px] border-[1.5px] border-ink p-5 text-[#121016] transition-transform duration-300 hover:-translate-y-1";

/**
 * One card per server from the live feed, each opening its part of /infra. It only starts polling once
 * the row is near the screen, so the home page doesn't call the server for visitors who never get here.
 */
export default function ServerCards({ url }: { url?: string }) {
  const row = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = row.current;
    if (!el || !url) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setNear(true), io.disconnect()), { rootMargin: "400px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [url]);
  const { data, error } = useInfraFeed(url, { every: 30000, enabled: near });

  if (!url || (error && !data)) {
    return (
      <div ref={row} className={ROW}>
        <Link href="/infra" className={`${CARD} border-dashed bg-card`}>
          <span className="t-micro muted">Live infra</span>
          <span className="t-h2 !text-[28px]">My servers, live</span>
          <span className="text-[14.5px] leading-snug">{url ? "Can’t reach them right now. Open the page to keep trying." : "Coming online soon: every machine I run and the services on it, in real time."}</span>
          <span className="t-label">Open live infra →</span>
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div ref={row} className={ROW} aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`${CARD} min-h-[236px] animate-pulse opacity-60 ${SERVER_TONES[i]}`} aria-hidden="true" />
        ))}
        <span className="sr-only">Connecting to the servers…</span>
      </div>
    );
  }

  return (
    <div ref={row} className={ROW}>
      {data.servers.map((s, i) => {
        const st = hostStatus(s.host.status);
        const up = s.services.filter((x) => x.status === "up").length;
        return (
          <Link key={s.id} href={`/infra#server-${s.id}`} className={`${CARD} ${SERVER_TONES[i % SERVER_TONES.length]}`} aria-label={`${s.name}: ${st === "up" ? "online" : st === "down" ? "offline" : "no data"}. Open live infra.`}>
            <span className="flex items-start justify-between gap-3">
              <span className="grid gap-1">
                <span className="t-micro opacity-70">Server</span>
                <span className="t-h2 !text-[28px] !leading-none">{s.name}</span>
              </span>
              <span className="t-micro flex shrink-0 items-center gap-1.5 rounded-full border-[1.5px] border-[#121016] bg-card px-2.5 py-1">
                <span className={`h-2 w-2 rounded-full ${LED[st]} ${st === "up" ? "infra-led" : ""}`} aria-hidden="true" />
                {st === "up" ? "Online" : st === "down" ? "Offline" : "No data"}
              </span>
            </span>
            <span className="grid grid-cols-2 gap-3">
              <span className="grid gap-0.5">
                <span className="t-micro opacity-70">Uptime</span>
                <span className="font-display text-[26px] leading-none">{uptime(s.host.uptimeSeconds)}</span>
              </span>
              <span className="grid gap-0.5">
                <span className="t-micro opacity-70">Services up</span>
                <span className="font-display text-[26px] leading-none">
                  {s.services.length ? `${up}/${s.services.length}` : "—"}
                </span>
              </span>
            </span>
            <span className="grid gap-2">
              <Bar label="CPU" value={s.host.cpu} />
              <Bar label="Memory" value={s.host.memory} />
              <Bar label="Disk" value={s.host.disk} />
            </span>
            <span className="t-label flex items-center justify-between">
              Open live infra
              <span className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true">
                →
              </span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
