import { getGuide, guides } from "@/content/guides";
import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "A guide by Mohammad Ramiz";
export const size = OG_SIZE;
export const contentType = "image/png";
export const generateStaticParams = () => guides.map((g) => ({ slug: g.slug }));

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const g = getGuide((await params).slug);
  return ogCard({ kicker: "Guide by Mohammad Ramiz", title: g?.short ?? "Guides", line: "Step by step, with code you can copy.", tone: g?.tone });
}
