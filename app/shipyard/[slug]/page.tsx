import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import NextStop, { TALK } from "@/components/NextStop";
import Trail from "@/components/Trail";
import CopyCode from "@/components/CopyCode";
import { getGuide } from "@/content/guides";
import { appSeo } from "@/content/seo";
import { OS_LABEL, platformsOf, storeApps, type StoreApp } from "@/content/store";
import { getSystem } from "@/content/systems";
import { appLd, breadcrumbLd, JsonLd, pageMeta } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

const TONE: Record<StoreApp["tone"], string> = { pink: "bg-pink", lime: "bg-lime", blue: "bg-blue text-card", sun: "bg-sun", violet: "bg-violet", mint: "bg-mint" };
const GET: Record<StoreApp["kind"], string> = { app: "Download for Windows", vscode: "Install from the Marketplace", pip: "View on PyPI", chrome: "Download", docker: "View on Docker Hub" };
const getApp = (slug: string) => storeApps.find((a) => a.slug === slug);

export const dynamicParams = false;
export const generateStaticParams = () => storeApps.map((a) => ({ slug: a.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = getApp((await params).slug);
  if (!a) return {};
  const seo = appSeo[a.slug];
  return pageMeta({ title: seo?.title ?? a.name, description: seo?.description ?? a.tagline, path: `/shipyard/${a.slug}` });
}

/** An app's own page. The Shipyard's dialog shows the same listing; this one can be linked, shared and found by search. */
export default async function AppPage({ params }: Props) {
  const a = getApp((await params).slug);
  if (!a) notFound();
  const seo = appSeo[a.slug];
  const about = seo?.about ?? [a.about];
  const features = seo?.features ?? a.features ?? [];
  const guide = seo?.guide ? getGuide(seo.guide) : undefined;
  const related = (seo?.related ?? []).map(getApp).filter((x): x is StoreApp => !!x);
  const caseStudy = a.system ? getSystem(a.system) : undefined;
  const files = [a.download, ...Object.values(a.osDownloads ?? {}), ...(a.downloads ?? [])].filter((d, i, all) => all.findIndex((x) => x.href === d.href) === i);
  const info = [
    ["Version", a.version],
    ["Released", a.released],
    ["Download size", a.size],
    ["Runs on", a.kind === "app" ? platformsOf(a).map((p) => OS_LABEL[p]).join(", ") : undefined],
    ["Requires", a.requires],
    ["Publisher", a.publisher ?? "Mohammad Ramiz"],
    ["Price", "Free"],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <main id="main" className="edge pb-24 pt-[var(--nav-h)]">
      <JsonLd data={[appLd(a, seo?.description ?? a.tagline, features), breadcrumbLd(["Shipyard", "/shipyard"], [a.name, `/shipyard/${a.slug}`])]} />
      <article>
        <header className="grid gap-8 pb-14 pt-16">
          <Trail steps={[{ label: "shipyard", href: "/shipyard" }, { label: a.slug }]} />
          <div className={`grid gap-8 rounded-[32px] border-[1.5px] border-ink p-6 md:grid-cols-[auto_1fr] md:items-center md:p-10 lg:gap-12 lg:p-14 ${TONE[a.tone]}`}>
            {a.logo ? (
              <Image src={a.logo.src} alt={a.logo.alt} width={a.logo.width} height={a.logo.height} priority className="h-28 w-28 rounded-[28px] border-[1.5px] border-[#121016] bg-white object-cover md:h-44 md:w-44 md:rounded-[40px]" />
            ) : (
              <span aria-hidden="true" className="grid h-28 w-28 place-items-center rounded-[28px] border-[1.5px] border-[#121016] bg-white font-display text-[60px] text-[#121016] md:h-44 md:w-44 md:rounded-[40px] md:text-[96px]">
                {a.name[0].toUpperCase()}
              </span>
            )}
            <div className="grid gap-5">
              <h1 className="grid gap-4">
                <span className="t-display !text-[clamp(52px,8vw,132px)]">{a.name}</span>
                <span className="voice max-w-[30ch]">{seo?.heading ?? a.tagline}</span>
              </h1>
              <div className="flex flex-wrap gap-3">
                <a href={a.download.href} className="btn-pill" rel="noopener noreferrer">
                  {GET[a.kind]}
                  {a.kind === "app" && a.size ? ` · ${a.size}` : ""}
                </a>
                {seo?.docs && (
                  <Link href={seo.docs} className="btn-ghost">
                    Documentation
                  </Link>
                )}
                {caseStudy && (
                  <Link href={`/work/${caseStudy.slug}`} className="btn-ghost">
                    How I built it
                  </Link>
                )}
              </div>
            </div>
          </div>
        </header>

        <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-20">
          <div className="grid min-w-0 content-start gap-14">
            <section className="grid gap-5">
              <h2 className="t-h2 !text-[clamp(30px,3vw,42px)]">What it does</h2>
              {about.map((p) => (
                <p key={p} className="max-w-[68ch] text-[18px] leading-[1.6]">
                  {p}
                </p>
              ))}
              {features.length > 0 && (
                <ul className="dash-b mt-2">
                  {features.map((f) => (
                    <li key={f} className="dash-t py-4 text-[17px] font-medium leading-snug">
                      {f}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="grid gap-5">
              <h2 className="t-h2 !text-[clamp(30px,3vw,42px)]">Install {a.name}</h2>
              {a.install && <CopyCode code={a.install} />}
              {a.steps?.length ? (
                <ol className="grid gap-4">
                  {a.steps.map((s, i) => (
                    <li key={s} className="flex gap-4 text-[17px] leading-snug">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-[1.5px] border-ink font-display text-[14px]">{i + 1}</span>
                      <span className="min-w-0 pt-0.5">{s}</span>
                    </li>
                  ))}
                </ol>
              ) : null}
              {!a.install && !a.steps?.length && (
                <p className="max-w-[68ch] text-[17px] leading-[1.6]">
                  Download <span className="font-mono text-[14px]">{a.download.file}</span> and run it. If Windows SmartScreen warns about an unknown publisher, choose <strong>More info</strong>, then <strong>Run anyway</strong>.
                </p>
              )}
            </section>

            {seo?.limits.length ? (
              <section className="grid gap-5">
                <h2 className="t-h2 !text-[clamp(30px,3vw,42px)]">Good to know first</h2>
                <ul className="grid gap-4">
                  {seo.limits.map((l) => (
                    <li key={l} className="flex max-w-[68ch] gap-3 text-[17px] leading-[1.55]">
                      <span aria-hidden="true" className="mt-[9px] h-2 w-2 shrink-0 rounded-full bg-pink-deep" />
                      {l}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          <aside className="grid content-start gap-8">
            {guide && (
              <Link href={`/guides/${guide.slug}`} className="group grid gap-3 rounded-[20px] border-[1.5px] border-ink bg-lime p-5">
                <span className="t-label">Guide</span>
                <span className="t-h2">{guide.title}</span>
                <span className="t-label group-hover:underline">Read it →</span>
              </Link>
            )}
            <dl className="rounded-[20px] border-[1.5px] border-ink bg-card">
              {info.map(([k, v], i) => (
                <div key={k} className={`grid grid-cols-[110px_1fr] gap-3 px-4 py-3 ${i ? "border-t-[1.5px] border-line" : ""}`}>
                  <dt className="t-micro muted pt-0.5">{k}</dt>
                  <dd className="text-[14px] font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="grid gap-3">
              <h2 className="t-label muted">Downloads and links</h2>
              <ul className="grid gap-2">
                {files.map((d, i) => (
                  <li key={d.href}>
                    <a href={d.href} rel="noopener noreferrer" className="grid min-w-0 rounded-[14px] border-[1.5px] border-ink bg-card px-4 py-3 transition-colors hover:bg-ink hover:text-card">
                      <span className="text-[14px] font-semibold">{i === 0 ? a.download.label : d.label}</span>
                      <span className="truncate font-mono text-[11.5px] opacity-70">{d.file}</span>
                    </a>
                  </li>
                ))}
              </ul>
              {a.links?.length ? (
                <ul className="t-label flex flex-wrap gap-x-5 gap-y-2 pt-1">
                  {a.links.map((l) => (
                    <li key={l.href}>
                      <a href={l.href} target="_blank" rel="noopener noreferrer" className="link">
                        {l.label} ↗
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </aside>
        </div>
      </article>

      {related.length > 0 && (
        <nav aria-label="Related tools" className="dash-t mt-20 grid gap-8 pt-12 md:grid-cols-2 lg:grid-cols-3">
          {related.map((r) => (
            <Link key={r.slug} href={`/shipyard/${r.slug}`} className="group grid content-start gap-2">
              <span className="t-h2 group-hover:text-blue">{r.name}</span>
              <span className="text-[16px] leading-snug">{appSeo[r.slug]?.heading ?? r.tagline}</span>
            </Link>
          ))}
        </nav>
      )}

      <NextStop
        tone="sun"
        stops={[
          caseStudy
            ? { href: `/work/${caseStudy.slug}`, title: "How I built it", hint: caseStudy.summary }
            : guide
              ? { href: `/guides/${guide.slug}`, title: guide.title, hint: guide.description, label: "Read the guide" }
              : { href: "/#work", title: "See the bigger builds", hint: "Every project, opened in its editor." },
          { href: "/shipyard", title: "All tools", hint: "Back to the Shipyard." },
          TALK,
        ]}
      />
    </main>
  );
}
