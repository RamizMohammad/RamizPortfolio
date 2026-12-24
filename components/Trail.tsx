import Link from "next/link";

/**
 * Where you are, written as a path: ~ / shipyard / bakup. Every step but the last is a link, and ~ is home.
 * It sits above the big heading in z-order: Anton's tall line box would otherwise cover it and take its clicks.
 */
export default function Trail({ steps }: { steps: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="no-print relative z-[1] w-fit">
      <ol className="t-label muted -ml-2 flex flex-wrap items-center">
        {[{ label: "~", href: "/" }, ...steps].map((s, i) => (
          <li key={s.label} className="flex items-center">
            {i > 0 && <span aria-hidden="true">/</span>}
            {s.href ? (
              <Link href={s.href} aria-label={i === 0 ? "Home" : undefined} className="rounded-full px-2 py-2 transition-colors hover:bg-ink hover:text-card">
                {s.label}
              </Link>
            ) : (
              <span aria-current="page" className="px-2 py-2 text-ink">{s.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
