import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Achievements of Mohammad Ramiz";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({ kicker: "Mohammad Ramiz", title: "Achievements", line: "Awards, patents, hackathons and certificates.", tone: "sun" });
}
