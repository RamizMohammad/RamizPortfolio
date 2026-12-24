import { profile } from "@/content/profile";
import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = `${profile.name}, Software Engineer`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({ kicker: "Software engineer at Moglix", title: profile.name, line: "AI agents, Python backends, and the apps on top.", tone: "lime" });
}
