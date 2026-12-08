"use client";

import { useEffect, useState } from "react";
import { useInfraFeed, type Snapshot } from "./infra/feed";

/** How the mascot feels about the servers right now. */
export type ServerMood = "happy" | "hot" | "worried" | "sleepy";
export type MoodInfo = { mood: ServerMood; badge: string; line: string; label: string };

const HOT_CPU = 75;

/** Hour of the day in India, where the servers (and I) are. */
const istHour = () => Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));

export function moodFrom(data: Snapshot | null, hour: number): MoodInfo | null {
  const night = hour < 6;
  if (!data || !data.servers.length) {
    return night ? { mood: "sleepy", badge: "😴", label: "Sleepy", line: `It's ${hour || 12}am here. Everything's quiet… zzz` } : null;
  }
  const servers = data.servers;
  const services = servers.flatMap((s) => s.services.map((x) => ({ ...x, server: s.name })));
  const downHost = servers.find((s) => s.host.status === "down");
  const downSvc = services.find((s) => s.status === "down");
  if (downHost || downSvc) {
    const what = downHost ? `${downHost.name} is offline` : `${downSvc!.label} on ${downSvc!.server} is down`;
    return { mood: "worried", badge: "😰", label: "Worried", line: `Uh oh, ${what}. I'm on it!` };
  }
  const hot = servers.reduce((a, s) => ((s.host.cpu ?? 0) > (a?.host.cpu ?? 0) ? s : a), servers[0]);
  if ((hot.host.cpu ?? 0) >= HOT_CPU) {
    return { mood: "hot", badge: "🥵", label: "Sweating", line: `${hot.name} is working hard: ${Math.round(hot.host.cpu!)}% CPU 🔥` };
  }
  const up = services.filter((s) => s.status === "up").length;
  if (night) return { mood: "sleepy", badge: "😴", label: "Sleepy", line: `All ${up} services are up. It's ${hour || 12}am, so I'm off to bed… zzz` };
  return { mood: "happy", badge: "💚", label: "Happy", line: `All ${up} services up across ${servers.length} ${servers.length === 1 ? "server" : "servers"} 💚` };
}

/** Reads the status feed every minute and turns it into a mood for the mascot. */
export function useServerMood(): MoodInfo | null {
  const { data } = useInfraFeed(process.env.NEXT_PUBLIC_INFRA_URL, { every: 60000 });
  const [hour, setHour] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setHour(istHour());
    tick();
    const t = window.setInterval(tick, 5 * 60000);
    return () => window.clearInterval(t);
  }, []);
  return hour == null ? null : moodFrom(data, hour);
}
