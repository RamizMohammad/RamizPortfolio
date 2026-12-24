import { workSeo } from "@/content/seo";
import { getSystem, publicSystems } from "@/content/systems";
import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "A project by Mohammad Ramiz";
export const size = OG_SIZE;
export const contentType = "image/png";
export const generateStaticParams = () => publicSystems.map((s) => ({ slug: s.slug }));

const TONES = ["blue", "pink", "lime", "sun", "violet", "mint"] as const;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = getSystem(slug);
  const i = publicSystems.findIndex((x) => x.slug === slug);
  return ogCard({ kicker: "Built by Mohammad Ramiz", title: s?.name ?? "Work", line: workSeo[slug]?.title.replace(`${s?.name}: `, "") ?? s?.shipsAs ?? "", tone: TONES[Math.max(i, 0) % 6] });
}
