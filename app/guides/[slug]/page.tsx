import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AndroidBackupNoRoot, { sections as android } from "@/components/guides/AndroidBackupNoRoot";
import FastapiMemoryLeak, { sections as leak } from "@/components/guides/FastapiMemoryLeak";
import ServeReactFromFastapi, { sections as react } from "@/components/guides/ServeReactFromFastapi";
import type { Section } from "@/components/guides/parts";
import { getGuide, guides, type Guide } from "@/content/guides";
import { profile } from "@/content/profile";
import { appSeo } from "@/content/seo";
import { storeApps } from "@/content/store";
import { articleLd, breadcrumbLd, JsonLd, pageMeta } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

const BODY: Record<string, { Text: React.ComponentType; sections: Section[] }> = {
  "fastapi-memory-leak": { Text: FastapiMemoryLeak, sections: leak },
  "serve-react-from-fastapi": { Text: ServeReactFromFastapi, sections: react },
  "back-up-android-phone-to-pc-without-root": { Text: AndroidBackupNoRoot, sections: android },
};
const TONE: Record<Guide["tone"], string> = { pink: "bg-pink", lime: "bg-lime", blue: "bg-blue text-card", sun: "bg-sun", violet: "bg-violet", mint: "bg-mint" };
const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export const dynamicParams = false;
export const generateStaticParams = () => guides.map((g) => ({ slug: g.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = getGuide((await params).slug);
  if (!g) return {};
  return pageMeta({ title: g.seoTitle, description: g.description, path: `/guides/${g.slug}`, type: "article", published: g.published, modified: g.modified });
}

export default async function GuidePage({ params }: Props) {
  const g = getGuide((await params).slug);
  const body = g && BODY[g.slug];
  if (!g || !body) notFound();
  const path = `/guides/${g.slug}`;
  const app = storeApps.find((a) => a.slug === g.app);
  const others = guides.filter((x) => x.slug !== g.slug);

  return (
    <main id="main" className="edge pb-24 pt-[var(--nav-h)]">
      <JsonLd data={[articleLd({ ...g, path }), breadcrumbLd(["Guides", "/guides"], [g.title, path])]} />
      <article>
        <header className="grid gap-6 pb-12 pt-16">
          <Link href="/guides" className="t-label muted link-quiet w-fit">
            ~/guides
          </Link>
          <h1 className="t-h1 max-w-[20ch]">{g.title}</h1>
          <p className="t-label">
            By{" "}
            <Link href="/" className="link">
              {profile.name}
            </Link>{" "}
            · {day(g.modified)}
          </p>
        </header>

        <div className="dash-t grid gap-12 pt-12 lg:grid-cols-[260px_minmax(0,720px)] lg:gap-16">
          <nav aria-label="On this page" className="lg:sticky lg:top-[calc(var(--nav-h)+24px)] lg:self-start">
            <p className="t-label muted pb-3">On this page</p>
            <ol className="grid gap-2">
              {body.sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="link-quiet text-[15px] leading-snug">
                    {s.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="grid min-w-0 gap-6">
            <body.Text />

            {app && (
              <Link href={`/shipyard/${app.slug}`} className={`group mt-10 grid gap-3 rounded-[24px] border-[1.5px] border-ink p-6 md:p-8 ${TONE[g.tone]}`}>
                <span className="t-label">Free tool that goes with this guide</span>
                <span className="t-h1 !text-[clamp(36px,4vw,56px)]">{app.name}</span>
                <span className="voice-sm">{appSeo[app.slug]?.heading ?? app.tagline}</span>
                <span className="t-label group-hover:underline">Get {app.name} →</span>
              </Link>
            )}
          </div>
        </div>
      </article>

      <nav aria-label="More guides" className="dash-t mt-20 grid gap-8 pt-12 md:grid-cols-2">
        {others.map((o) => (
          <Link key={o.slug} href={`/guides/${o.slug}`} className="group grid content-start gap-3">
            <span className="t-label muted">Also in guides</span>
            <span className="t-h2 group-hover:underline group-hover:decoration-dashed group-hover:decoration-1 group-hover:underline-offset-8">{o.title}</span>
          </Link>
        ))}
      </nav>
    </main>
  );
}
