import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

/*
 * The card shown when a page is shared: the site's lavender paper, an Anton headline, a bright label
 * and the mascot on the right. Every opengraph-image.tsx in the app draws one of these.
 */
export const OG_SIZE = { width: 1200, height: 630 };

const TONES = { pink: "#f47a9a", lime: "#d4f25b", blue: "#2f5bea", sun: "#ffcf3a", violet: "#b9a6f5", mint: "#5fd3a4" };
export type OgTone = keyof typeof TONES;

const asset = (name: string) => readFile(join(process.cwd(), "assets/og", name));

export async function ogCard({ kicker, title, line, tone = "lime" }: { kicker: string; title: string; line: string; tone?: OgTone }) {
  const [anton, inter, mascot] = await Promise.all([asset("anton.woff"), asset("inter-600.woff"), asset("mascot.png")]);
  // As big as the longest word allows (a wide word in Anton averages about 0.6em a letter), smaller for long titles.
  const longest = Math.max(...title.split(" ").map((w) => w.length));
  const size = Math.min(title.length <= 14 ? 160 : 108, Math.floor(740 / (longest * 0.61)));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#ebe8f6", color: "#121016", padding: 40, fontFamily: "Inter" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, paddingRight: 36 }}>
          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", fontSize: 24, padding: "10px 24px", borderRadius: 99, border: "3px solid #121016", background: TONES[tone], color: tone === "blue" ? "#ffffff" : "#121016" }}>{kicker}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontFamily: "Anton", fontSize: size, lineHeight: 1.04, textTransform: "uppercase" }}>{title}</div>
            <div style={{ display: "flex", fontSize: 30, lineHeight: 1.35, marginTop: 22, color: "#55516a" }}>{line.charAt(0).toUpperCase() + line.slice(1)}</div>
          </div>
          <div style={{ display: "flex", fontSize: 24 }}>mohammadramiz.in</div>
        </div>
        <div style={{ display: "flex", width: 326, height: 550, borderRadius: 36, border: "3px solid #121016", overflow: "hidden" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- next/og draws plain img tags only */}
          <img src={`data:image/png;base64,${mascot.toString("base64")}`} width={320} height={569} alt="" />
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: "Anton", data: anton, weight: 400, style: "normal" },
        { name: "Inter", data: inter, weight: 600, style: "normal" },
      ],
    },
  );
}
