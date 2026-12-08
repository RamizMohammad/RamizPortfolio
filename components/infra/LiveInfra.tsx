"use client";

import { useEffect, useRef } from "react";
import { ago, hostStatus, LED, SERVER_TONES, uptime, useInfraFeed, useNow, type Server, type Service, type Status } from "./feed";

const KIND_TONE: Record<string, string> = { web: "bg-pink", api: "bg-violet", db: "bg-sun", data: "bg-sun", monitoring: "bg-mint", bot: "bg-lime", worker: "bg-lime" };
const STATUS_TEXT: Record<Status, string> = { up: "running", down: "not running", unknown: "status unknown" };

/** A labelled bar for a percentage; amber past 70%, red past 90%. */
function Meter({ label, value }: { label: string; value: number | null }) {
  const v = value ?? 0;
  const tone = v >= 90 ? "bg-[#ff5f57]" : v >= 70 ? "bg-sun" : "bg-lime";
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between">
        <span className="t-micro opacity-70">{label}</span>
        <span className="font-display text-[28px] leading-none">{value == null ? "—" : `${Math.round(v)}%`}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full border-[1.5px] border-current/30">
        <div className={`h-full rounded-full transition-[width] duration-700 ${tone}`} style={{ width: `${Math.min(100, v)}%` }} />
      </div>
    </div>
  );
}

/** A service as one unit in the rack: LED, name, where it is served, and what it costs the server. */
function Blade({ s, maxMem }: { s: Service; maxMem: number }) {
  return (
    <li className="infra-blade grid grid-cols-[auto_1fr_auto] items-center gap-4 rounded-[14px] border border-white/10 bg-white/[0.04] px-4 py-3">
      <span className={`h-2.5 w-2.5 rounded-full ${LED[s.status]} ${s.status === "up" ? "infra-led" : ""}`} aria-hidden="true" />
      <span className="grid min-w-0 gap-0.5">
        <span className="flex flex-wrap items-center gap-2">
          <span className="truncate text-[15px] font-semibold">{s.label}</span>
          <span className={`t-micro rounded-full px-2 py-0.5 text-[#121016] ${KIND_TONE[s.kind] ?? "bg-card"}`}>{s.kind}</span>
          <span className="sr-only">{STATUS_TEXT[s.status]}</span>
        </span>
        <span className="truncate font-mono text-[11.5px] opacity-60">{s.domain ?? s.description}</span>
      </span>
      <span className="grid w-[120px] gap-1 text-right font-mono text-[11.5px]">
        <span>{s.cpu == null ? "—" : `${s.cpu.toFixed(1)}% cpu`}</span>
        <span className="flex items-center justify-end gap-2">
          <span className="h-1.5 w-12 overflow-hidden rounded-full bg-white/10">
            <span className="block h-full rounded-full bg-violet" style={{ width: `${s.memoryMb == null ? 0 : Math.max(4, (s.memoryMb / maxMem) * 100)}%` }} />
          </span>
          {s.memoryMb == null ? "—" : `${Math.round(s.memoryMb)} MB`}
        </span>
      </span>
    </li>
  );
}

/** One machine: its health on the left, nginx and the services it runs on the right. */
function ServerBlock({ server, tone }: { server: Server; tone: string }) {
  const { host, services, proxy } = server;
  const maxMem = Math.max(1, ...services.map((s) => s.memoryMb ?? 0));
  const hostUp = host.status === "up";
  return (
    <article id={`server-${server.id}`} aria-label={server.name} className="grid scroll-mt-[calc(var(--nav-h)+24px)] gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
      {/* The host */}
      <section aria-label="Host" className={`grid content-start gap-6 rounded-[28px] border-[1.5px] border-ink p-6 text-[#121016] ${tone}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="grid gap-1">
            <p className="t-micro opacity-70">Host</p>
            <h2 className="t-h2 !text-[34px]">{server.name}</h2>
            {server.description && <p className="text-[14px] leading-snug opacity-80">{server.description}</p>}
          </div>
          <span className={`t-micro shrink-0 rounded-full border-[1.5px] border-[#121016] px-2.5 py-1 ${hostUp ? "bg-lime" : host.status === "down" ? "bg-[#ff5f57]" : "bg-card"}`}>{hostUp ? "Online" : host.status === "down" ? "Offline" : "No data"}</span>
        </div>
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="t-micro opacity-70">Uptime</dt>
            <dd className="font-display text-[34px] leading-none">{uptime(host.uptimeSeconds)}</dd>
          </div>
          <div>
            <dt className="t-micro opacity-70">Load</dt>
            <dd className="font-display text-[34px] leading-none">{host.load?.[0]?.toFixed(2) ?? "—"}</dd>
          </div>
        </dl>
        <div className="grid gap-4">
          <Meter label={`CPU${host.cores ? ` · ${host.cores} cores` : ""}`} value={host.cpu} />
          <Meter label="Memory" value={host.memory} />
          <Meter label="Disk" value={host.disk} />
        </div>
      </section>

      {/* Internet → nginx → the rack */}
      <section aria-label={`Services on ${server.name}`} className="grid self-start content-start gap-4 rounded-[28px] border-[1.5px] border-ink bg-ink p-5 text-[#f2eefb] md:p-6">
        {proxy && (
          <div className="grid items-center gap-3 md:grid-cols-[auto_1fr_auto_1fr]">
            <span className="t-micro w-fit rounded-full border border-white/25 px-3 py-1.5">🌐 Internet · HTTPS</span>
            <span className="infra-wire hidden h-px md:block" aria-hidden="true" />
            <span className="grid w-fit gap-0.5 rounded-[14px] bg-lime px-4 py-2 text-[#121016]">
              <span className="text-[14px] font-semibold">{proxy.label}</span>
              <span className="t-micro opacity-70">{proxy.description}</span>
            </span>
            <span className="infra-wire hidden h-px md:block" aria-hidden="true" />
          </div>
        )}
        {services.length ? (
          <ul className="grid gap-2" aria-label={`${services.length} services`}>
            {services.map((s) => (
              <Blade key={s.id} s={s} maxMem={maxMem} />
            ))}
          </ul>
        ) : (
          <p className="t-label rounded-[14px] border border-dashed border-white/20 px-4 py-6 text-center opacity-60">Nothing public runs here</p>
        )}
        <p className="t-micro opacity-50">CPU and memory are each container&rsquo;s share of the host, from the last one-minute sample.</p>
      </section>
    </article>
  );
}

export default function LiveInfra({ url }: { url?: string }) {
  const { data, error } = useInfraFeed(url);
  const now = useNow(!!url);
  // A link like /infra#server-qa arrives before the servers have loaded; scroll once they're drawn.
  const jumped = useRef(false);
  useEffect(() => {
    if (!data || jumped.current) return;
    jumped.current = true;
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, [data]);

  if (!url) {
    return (
      <div className="grid gap-4 rounded-[28px] border-[1.5px] border-dashed border-ink p-8">
        <p className="t-h2">The live feed isn&rsquo;t connected yet</p>
        <p className="voice-sm muted max-w-[60ch]">Once the status endpoint is online, this page shows each of my servers, the services it runs, whether each one is up, and the CPU and memory it is using, refreshed every few seconds.</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="grid min-h-[320px] place-items-center rounded-[28px] border-[1.5px] border-ink bg-ink text-card">
        <p className="t-label">{error ? "Can’t reach the servers right now. Retrying…" : "Connecting to the servers…"}</p>
      </div>
    );
  }

  const all = data.servers.flatMap((s) => s.services);
  const up = all.filter((s) => s.status === "up").length;
  const online = data.servers.filter((s) => s.host.status === "up").length;
  const allUp = online === data.servers.length;

  return (
    <div className="grid gap-6">
      {/* Live strip, and a jump link per server */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="t-label flex items-center gap-2" aria-live="polite">
          <span className={`h-2.5 w-2.5 rounded-full ${error ? LED.unknown : allUp ? `${LED.up} infra-led` : LED.down}`} aria-hidden="true" />
          {error ? "Reconnecting · showing the last reading" : `Live · updated ${ago(data.generatedAt, now)}`}
        </p>
        <p className="t-label muted">
          {online} of {data.servers.length} {data.servers.length === 1 ? "server" : "servers"} online · {up} of {all.length} services up
        </p>
      </div>
      {data.servers.length > 1 && (
        <nav aria-label="Servers" className="flex flex-wrap gap-2">
          {data.servers.map((s, i) => (
            <a key={s.id} href={`#server-${s.id}`} className={`t-micro flex items-center gap-2 rounded-full border-[1.5px] border-ink px-3 py-1.5 text-[#121016] ${SERVER_TONES[i % SERVER_TONES.length]}`}>
              <span className={`h-2 w-2 rounded-full ${LED[hostStatus(s.host.status)]}`} aria-hidden="true" />
              {s.name}
            </a>
          ))}
        </nav>
      )}

      <div className="grid gap-10">
        {data.servers.map((s, i) => (
          <ServerBlock key={s.id} server={s} tone={SERVER_TONES[i % SERVER_TONES.length]} />
        ))}
      </div>
    </div>
  );
}
