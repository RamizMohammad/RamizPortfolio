import { appSeo } from "@/content/seo";
import { storeApps } from "@/content/store";
import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "A free tool by Mohammad Ramiz";
export const size = OG_SIZE;
export const contentType = "image/png";
export const generateStaticParams = () => storeApps.map((a) => ({ slug: a.slug }));

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = storeApps.find((x) => x.slug === slug);
  return ogCard({ kicker: "Free tool by Mohammad Ramiz", title: a?.name ?? "Shipyard", line: appSeo[slug]?.heading ?? a?.tagline ?? "", tone: a?.tone });
}
