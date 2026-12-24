import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Guides by Mohammad Ramiz";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({ kicker: "By Mohammad Ramiz", title: "Guides", line: "Python, FastAPI and Android, step by step.", tone: "violet" });
}
