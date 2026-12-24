import Link from "next/link";

export type Stop = { href: string; title: string; hint: string; label?: string; back?: boolean };

const TONE = { pink: "bg-pink", lime: "bg-lime", sun: "bg-sun", violet: "bg-violet", mint: "bg-mint" };

/** Every trail ends here. */
export const TALK: Stop = { href: "/#contact", title: "Talk to me", hint: "Roles, freelance work or a question." };

/**
 * The end of every inner page: one obvious place to go next and two others, so no page is a dead end.
 * Drawn like the exit signs on the home page's road trip.
 */
export default function NextStop({ stops, tone = "sun" }: { stops: [Stop, Stop, Stop]; tone?: keyof typeof TONE }) {
  const [first, ...rest] = stops;
  return (
    <nav aria-label="Next stop" className="no-print grid gap-4 py-20 lg:grid-cols-[7fr_5fr]">
      <Link href={first.href} data-cursor="next stop" className={`next-stop group grid content-between gap-10 rounded-[28px] border-[1.5px] border-ink p-6 md:p-9 lg:row-span-2 ${TONE[tone]}`} data-reveal>
        <span className="t-label flex items-center gap-3">
          <span className="rounded-full border-[1.5px] border-[#121016] px-3 py-1.5">{first.label ?? "Next stop"}</span>
        </span>
        <span className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
          <span className="grid gap-5">
            <span className="t-h1">{first.title}</span>
            <span className="voice-sm max-w-[44ch]">{first.hint}</span>
          </span>
          <Arrow big />
        </span>
      </Link>
      {rest.map((s, i) => (
        <Link key={s.href} href={s.href} className="next-stop group grid grid-cols-[1fr_auto] items-center gap-5 rounded-[28px] border-[1.5px] border-ink bg-card p-6" style={{ ["--rd" as string]: `${(i + 1) * 80}ms` }} data-reveal>
          <span className="grid gap-2">
            {s.label && <span className="t-label muted">{s.label}</span>}
            <span className="t-h2">{s.title}</span>
            <span className="muted text-[15px] leading-snug">{s.hint}</span>
          </span>
          <Arrow back={s.back} />
        </Link>
      ))}
    </nav>
  );
}

function Arrow({ big, back }: { big?: boolean; back?: boolean }) {
  return (
    <span aria-hidden="true" className={`next-arrow grid shrink-0 place-items-center overflow-hidden rounded-full border-[1.5px] ${big ? "h-16 w-16 border-[#121016] text-[26px] md:h-24 md:w-24 md:text-[38px]" : "h-12 w-12 border-ink text-[20px]"}`}>
      <span style={back ? { rotate: "180deg" } : undefined}>→</span>
    </span>
  );
}
