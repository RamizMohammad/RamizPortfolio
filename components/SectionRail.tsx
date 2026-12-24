import { SECTIONS } from "./nav";

/** The home page's sections as a row of ticks down the right edge: where you are, and one click to anywhere else. */
export default function SectionRail({ active }: { active: string | null }) {
  return (
    <nav aria-label="Sections on this page" className="section-rail fixed right-0 top-1/2 z-40 hidden -translate-y-1/2 xl:block" data-show={active ? "" : undefined}>
      <ul className="grid">
        {SECTIONS.map((s, i) => (
          <li key={s.id}>
            <a href={`#${s.id}`} aria-current={active === s.id ? "true" : undefined} className="rail-link group relative flex h-6 w-8 items-center justify-end pr-2">
              <span className="rail-name t-micro pointer-events-none absolute right-9 whitespace-nowrap rounded-full border-[1.5px] border-ink bg-card px-2.5 py-1.5">
                {String(i + 1).padStart(2, "0")} {s.label}
              </span>
              <span aria-hidden="true" className="rail-tick" />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
