import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Live infra: the servers Mohammad Ramiz runs";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({ kicker: "By Mohammad Ramiz", title: "Live infra", line: "The servers I run myself, in real time.", tone: "mint" });
}
