import type { Metadata } from "next";
import { profile } from "@/content/profile";
import { OS_LABEL, platformsOf, type StoreApp } from "@/content/store";

const SITE = profile.siteUrl;
const PERSON = `${SITE}/#person`;
const WEBSITE = `${SITE}/#website`;

/** Absolute URL of a path on this site. Full addresses (https:, vscode:, mailto:) are left alone. */
export const abs = (path: string) => (/^[a-z][a-z\d+.-]*:/i.test(path) ? path : `${SITE}${path === "/" ? "" : path}`);

/**
 * Title, description, canonical and share tags for one page. A page that sets only `title` inherits the
 * home page's share tags, so every link pasted into LinkedIn or WhatsApp would read as the home page.
 */
export function pageMeta({ title, description, path, type = "website", published, modified }: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  published?: string;
  modified?: string;
}): Metadata {
  const share = { siteName: profile.name, title, description, url: path, locale: "en_IN" };
  return {
    title,
    description,
    alternates: { canonical: path, types: { "text/markdown": path === "/" ? "/index.md" : `${path}.md` } },
    openGraph: type === "article" ? { ...share, type, publishedTime: published, modifiedTime: modified, authors: [SITE] } : { ...share, type },
    twitter: { card: "summary_large_image", creator: "@Mohammad__Ramiz", title, description },
  };
}

/** Structured data for search engines. `<` is escaped so text can never close the script tag. */
export function JsonLd({ data }: { data: object | object[] }) {
  const graph = { "@context": "https://schema.org", "@graph": Array.isArray(data) ? data : [data] };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />;
}

/** Me. The name is a common one, so this ties the site to the profiles that are really mine. */
export const personLd = {
  "@type": "Person",
  "@id": PERSON,
  name: profile.name,
  alternateName: ["Ramiz", "RamizMohammad"],
  url: SITE,
  image: abs("/images/ramiz-avatar.webp"),
  jobTitle: profile.role,
  description: profile.summary,
  worksFor: { "@type": "Organization", name: profile.company },
  alumniOf: { "@type": "CollegeOrUniversity", name: "Sharda University" },
  address: { "@type": "PostalAddress", addressLocality: "Greater Noida", addressRegion: "Uttar Pradesh", addressCountry: "IN" },
  knowsAbout: ["Python", "FastAPI", "LLM agents", "Retrieval-augmented generation", "Data pipelines", "Docker", "Self-hosting", "Android development", "VS Code extensions"],
  sameAs: [
    ...profile.links.map((l) => l.href),
    "https://marketplace.visualstudio.com/publishers/MohammadRamiz",
    "https://hub.docker.com/u/ramizmohammad",
  ],
};

export const websiteLd = { "@type": "WebSite", "@id": WEBSITE, url: SITE, name: profile.name, alternateName: "mohammadramiz.in", inLanguage: "en", publisher: { "@id": PERSON } };

/** The trail to a page, home first. The last entry is the page itself. */
export const breadcrumbLd = (...trail: [name: string, path: string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: [["Home", "/"] as [string, string], ...trail].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: abs(path) })),
});

const CATEGORY: Record<StoreApp["kind"], string> = {
  app: "UtilitiesApplication",
  vscode: "DeveloperApplication",
  pip: "DeveloperApplication",
  chrome: "BrowserApplication",
  docker: "DeveloperApplication",
};
const runsOn = (a: StoreApp) =>
  a.kind === "app" ? platformsOf(a).map((p) => OS_LABEL[p]).join(", ") : a.kind === "docker" ? "Linux" : a.kind === "chrome" ? "Chrome, Edge, Brave" : "Windows, macOS, Linux";

/** One Shipyard listing. No rating: there are no reviews to quote, and made-up ones break Google's rules. */
export const appLd = (a: StoreApp, description: string, features: string[]) => ({
  "@type": "SoftwareApplication",
  "@id": `${abs(`/shipyard/${a.slug}`)}#app`,
  name: a.name,
  description,
  url: abs(`/shipyard/${a.slug}`),
  applicationCategory: CATEGORY[a.kind],
  operatingSystem: runsOn(a),
  softwareRequirements: a.requires,
  ...(a.version && { softwareVersion: a.version }),
  ...(features.length > 0 && { featureList: features }),
  ...(a.logo && { image: abs(a.logo.src) }),
  downloadUrl: a.download.href,
  offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
  author: { "@id": PERSON },
  ...(a.publisher && { publisher: { "@type": "Organization", name: a.publisher } }),
});

export const articleLd = (g: { title: string; description: string; path: string; published: string; modified: string; about: string[] }) => ({
  "@type": "TechArticle",
  "@id": `${abs(g.path)}#article`,
  headline: g.title,
  description: g.description,
  url: abs(g.path),
  mainEntityOfPage: abs(g.path),
  image: abs(`${g.path}/opengraph-image`),
  datePublished: g.published,
  dateModified: g.modified,
  inLanguage: "en",
  about: g.about,
  author: { "@id": PERSON, "@type": "Person", name: profile.name, url: SITE },
  publisher: { "@id": PERSON },
});

/** "21 Sep 2026" → a Date, for the sitemap. Undefined when a listing has no release date. */
export const releaseDate = (label?: string) => {
  const t = label ? Date.parse(`${label} UTC`) : NaN;
  return Number.isNaN(t) ? undefined : new Date(t);
};
