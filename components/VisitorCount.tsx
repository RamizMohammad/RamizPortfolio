"use client";

import { useEffect, useState } from "react";

const INFRA_URL = process.env.NEXT_PUBLIC_INFRA_URL;
/** The counter lives next to the status feed: .../status -> .../visit. */
const VISIT_URL = INFRA_URL ? new URL("visit", INFRA_URL).toString() : "";
/** This browser's visitor number, once it has one. */
const MINE = "ramiz-visitor";
/** This tab's last answer, so moving between pages doesn't ask again. */
const SESSION = "ramiz-visits";

type Visits = { visitors: number; you: number | null };

function read(storage: () => Storage, key: string) {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}
function write(storage: () => Storage, key: string, value: string) {
  try {
    storage().setItem(key, value);
  } catch {}
}

/** A number on rolling odometer wheels. */
function Odometer({ value }: { value: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const t = window.setTimeout(() => setShown(value), 60);
    return () => window.clearTimeout(t);
  }, [value]);
  const digits = String(value).split("");
  const now = String(shown).padStart(digits.length, "0").slice(-digits.length);
  return (
    <span className="visits-odo" aria-hidden="true">
      {digits.map((_, i) => (
        <span key={i} className="visits-wheel">
          <span className="visits-strip" style={{ transform: `translateY(-${Number(now[i]) * 10}%)`, transitionDelay: `${(digits.length - i) * 90}ms` }}>
            {"0123456789".split("").map((d) => (
              <span key={d}>{d}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

/**
 * "You're visitor #1,284". Counts this browser once (on the VPS, next to the status feed), remembers
 * its number, and shows the total on odometer wheels. Shows nothing until the counter answers.
 */
export default function VisitorCount() {
  const [state, setState] = useState<{ visits: Visits; mine: number | null } | null>(null);

  useEffect(() => {
    if (!VISIT_URL) return;
    let alive = true;
    const known = Number(read(() => localStorage, MINE)) || null;
    const show = (v: Visits) => alive && setState({ visits: v, mine: v.you ?? known });
    const cached = read(() => sessionStorage, SESSION);
    if (cached) {
      try {
        const v = JSON.parse(cached) as Visits;
        queueMicrotask(() => show(v));
        return () => {
          alive = false;
        };
      } catch {}
    }
    const go = () =>
      fetch(VISIT_URL, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ new: !known }), keepalive: true })
        .then((r) => (r.ok ? (r.json() as Promise<Visits>) : null))
        .then((v) => {
          if (!v) return;
          if (v.you) write(() => localStorage, MINE, String(v.you));
          write(() => sessionStorage, SESSION, JSON.stringify(v));
          show(v);
        })
        .catch(() => {});
    // After the page has settled, so it never competes with what the visitor came for.
    const ric = typeof window.requestIdleCallback === "function";
    const idle = ric ? window.requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 2000);
    return () => {
      alive = false;
      if (ric) window.cancelIdleCallback(idle as number);
      else clearTimeout(idle);
    };
  }, []);

  if (!state) return null;
  const { visits, mine } = state;
  const total = visits.visitors.toLocaleString("en-IN");
  return (
    <p className="t-label flex flex-wrap items-center gap-x-2 gap-y-1">
      {mine ? (
        <>
          <span>You&rsquo;re visitor</span>
          <span className="visits-chip">
            #<Odometer value={mine} />
          </span>
          {mine !== visits.visitors && <span className="muted">of {total} so far</span>}
        </>
      ) : (
        <>
          <span className="visits-chip">
            <Odometer value={visits.visitors} />
          </span>
          <span className="muted">visitors so far</span>
        </>
      )}
      <span className="sr-only">{mine ? `You're visitor number ${mine.toLocaleString("en-IN")} of ${total}.` : `${total} visitors so far.`}</span>
    </p>
  );
}
