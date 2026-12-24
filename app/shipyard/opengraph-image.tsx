import { storeApps } from "@/content/store";
import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Shipyard: free tools by Mohammad Ramiz";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({ kicker: "Free tools by Mohammad Ramiz", title: "Shipyard", line: `${storeApps.length} apps, extensions and libraries to install.`, tone: "pink" });
}
