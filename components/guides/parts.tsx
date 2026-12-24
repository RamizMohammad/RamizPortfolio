import CopyCode from "@/components/CopyCode";

/** Building blocks for guide text, so every guide reads the same. */
export const H2 = ({ id, children }: { id: string; children: React.ReactNode }) => (
  <h2 id={id} className="t-h2 scroll-mt-[calc(var(--nav-h)+24px)] pt-8 !text-[clamp(28px,3vw,40px)]">
    {children}
  </h2>
);
export const P = ({ children }: { children: React.ReactNode }) => <p className="text-[17px] leading-[1.65]">{children}</p>;
export const C = ({ children }: { children: React.ReactNode }) => <code className="rounded-[6px] bg-line/60 px-1.5 py-0.5 font-mono text-[0.86em] [overflow-wrap:anywhere]">{children}</code>;
export const A = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="link">
    {children}
  </a>
);
export const List = ({ items }: { items: React.ReactNode[] }) => (
  <ul className="grid gap-3">
    {items.map((t, i) => (
      <li key={i} className="flex gap-3 text-[17px] leading-[1.6]">
        <span aria-hidden="true" className="mt-[10px] h-2 w-2 shrink-0 rounded-full bg-pink-deep" />
        <span className="min-w-0">{t}</span>
      </li>
    ))}
  </ul>
);
export const Code = CopyCode;
/** Program output: no copy button. */
export const Output = ({ code, label = "Output" }: { code: string; label?: string }) => <CopyCode code={code} label={label} copy={false} />;
export const Note = ({ children }: { children: React.ReactNode }) => <div className="rounded-[18px] border-[1.5px] border-ink bg-sun p-5 text-[16px] leading-[1.55]">{children}</div>;

export const Table = ({ caption, head, rows }: { caption: string; head: string[]; rows: React.ReactNode[][] }) => (
  <div className="overflow-x-auto rounded-[18px] border-[1.5px] border-ink bg-card" tabIndex={0} role="region" aria-label={caption}>
    <table className="w-full min-w-[480px] border-collapse text-left text-[15px]">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h} scope="col" className="t-label border-b-[1.5px] border-ink px-4 py-3">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className={i ? "border-t-[1.5px] border-line" : ""}>
            {r.map((c, j) => (
              <td key={j} className={`px-4 py-3 align-top ${j ? "" : "font-semibold"}`}>
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export type Section = { id: string; label: string };
