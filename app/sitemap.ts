import type { MetadataRoute } from "next";
import { MODIFIED } from "@/content/dockup-docs";
import { guides } from "@/content/guides";
import { profile } from "@/content/profile";
import { storeApps } from "@/content/store";
import { publicSystems } from "@/content/systems";
import { releaseDate } from "@/lib/seo";

/** lastModified is given only where there is a real date: Google ignores it on sites that stamp every page with the build time. */
export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => `${profile.siteUrl}${path}`;
  return [
    { url: profile.siteUrl },
    { url: url("/shipyard") },
    ...storeApps.map((a) => ({ url: url(`/shipyard/${a.slug}`), lastModified: releaseDate(a.released) })),
    { url: url("/shipyard/dockup/docs"), lastModified: new Date(MODIFIED) },
    { url: url("/guides") },
    ...guides.map((g) => ({ url: url(`/guides/${g.slug}`), lastModified: new Date(g.modified) })),
    ...publicSystems.map((s) => ({ url: url(`/work/${s.slug}`) })),
    { url: url("/resume") },
    { url: url("/achievements") },
    { url: url("/infra") },
  ];
}
