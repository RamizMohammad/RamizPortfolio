import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Résumé of Mohammad Ramiz, Software Engineer";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({ kicker: "Résumé", title: "Mohammad Ramiz", line: "Software engineer: Python, AI, backend and Android.", tone: "blue" });
}
