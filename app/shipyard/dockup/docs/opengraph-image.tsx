import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Dockup documentation, by Mohammad Ramiz";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({ kicker: "Dockup by Mohammad Ramiz", title: "Dockup docs", line: "Push-to-deploy for Docker Compose, on your own servers.", tone: "mint" });
}
