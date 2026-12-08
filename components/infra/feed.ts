"use client";

import { useEffect, useState } from "react";

/** The status feed from infra/status-api, shared by /infra and the server cards on the home page. */
export type Status = "up" | "down" | "unknown";
export type Service = { id: string; label: string; description: string; kind: string; domain: string | null; status: Status; cpu: number | null; memoryMb: number | null };
export type Host = { name: string; status: string; uptimeSeconds: number | null; cpu: number | null; memory: number | null; disk: number | null; cores: number | null; load: number[] | null };
export type Proxy = { label: string; description: string };
export type Server = { id: string; name: string; description: string; status: string; sampledAt: string | null; host: Host; proxy: Proxy | null; services: Service[] };
export type Snapshot = { generatedAt: string; proxy: Proxy; servers: Server[] };

type Raw = Partial<Snapshot> & { sampledAt?: string | null; host?: Host; services?: Service[] };

/** Accepts both the multi-server feed and the older single-server one. */
function normalise(raw: Raw): Snapshot {
  const proxy = raw.proxy ?? { label: "nginx", description: "Reverse proxy and TLS" };
  const servers =
    raw.servers && raw.servers.length
      ? raw.servers
      : raw.host
        ? [{ id: "server", name: raw.host.name, description: "", status: raw.host.status, sampledAt: raw.sampledAt ?? null, host: raw.host, proxy, services: raw.services ?? [] }]
        : [];
  return { generatedAt: raw.generatedAt ?? new Date().toISOString(), proxy, servers };
}

export const LED: Record<Status, string> = { up: "bg-[#28c840] shadow-[0_0_10px_#28c840]", down: "bg-[#ff5f57] shadow-[0_0_10px_#ff5f57]", unknown: "bg-[#8a8799]" };

/** Host cards cycle through these, so the servers are easy to tell apart. */
export const SERVER_TONES = ["bg-sun", "bg-mint", "bg-pink", "bg-violet", "bg-lime"];

/** A host's status as an LED colour. */
export const hostStatus = (s: string): Status => (s === "up" ? "up" : s === "down" ? "down" : "unknown");

export function uptime(s: number | null) {
  if (s == null) return "—";
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  return d ? `${d}d ${h}h` : `${h}h ${Math.floor((s % 3600) / 60)}m`;
}

export function ago(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  return s < 60 ? `${s}s ago` : `${Math.round(s / 60)}m ago`;
}

/**
 * Polls the feed every `every` ms while the tab is visible and `enabled` is true. `error` stays true
 * while the last poll failed; `data` keeps the last good reading.
 */
export function useInfraFeed(url: string | undefined, { every = 15000, enabled = true } = {}) {
  const [data, setData] = useState<Snapshot | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!url || !enabled) return;
    let alive = true;
    const load = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const next = normalise((await res.json()) as Raw);
        if (alive) {
          setData(next);
          setError(false);
        }
      } catch {
        if (alive) setError(true);
      }
    };
    load();
    const poll = window.setInterval(load, every);
    document.addEventListener("visibilitychange", load);
    return () => {
      alive = false;
      window.clearInterval(poll);
      document.removeEventListener("visibilitychange", load);
    };
  }, [url, every, enabled]);

  return { data, error };
}

/** A clock that ticks once a second, for "updated 12s ago". */
export function useNow(enabled = true) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return;
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(tick);
  }, [enabled]);
  return now;
}
