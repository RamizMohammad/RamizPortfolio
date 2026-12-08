import Image from "next/image";
import Link from "next/link";
import { storeApps, type StoreApp } from "@/content/store";

const TONE: Record<StoreApp["tone"], string> = { pink: "bg-pink", lime: "bg-lime", blue: "bg-blue", sun: "bg-sun", violet: "bg-violet", mint: "bg-mint" };

/** Where each icon flies on the way past: spread around the title so they never cover it. */
const LANES: [number, number][] = [
  [-1, -0.55], [1, 0.6], [-0.35, 0.95], [0.4, -0.95], [1, -0.4], [-1, 0.45],
  [0.75, 0.95], [-0.8, -1], [-1, 0.05], [1, 0.1], [-0.6, 0.9], [0.65, -0.9],
];

/**
 * The home page's Shipyard banner: every app's icon flies out of the depth towards you, one after
 * another, around the title. The whole banner opens the Shipyard. With reduced motion the icons sit
 * still in a ring.
 */
export default function ShipyardBanner() {
  const n = storeApps.length;
  return (
    <Link
      href="/shipyard"
      className="banner group relative grid min-h-[360px] place-items-center overflow-hidden rounded-[28px] border-[1.5px] border-ink bg-[#151033] p-6 text-[#f2eefb]"
      style={{ ["--n" as string]: n }}
    >
      <span className="ship-glow pointer-events-none absolute inset-0" aria-hidden="true" />
      <span className="ship-space pointer-events-none absolute inset-0" aria-hidden="true">
        {storeApps.map((a, i) => {
          const [x, y] = LANES[i % LANES.length];
          return (
            <span
              key={a.slug}
              className={`ship-icon grid h-16 w-16 place-items-center rounded-[18px] border-[1.5px] border-[#121016] p-1.5 ${TONE[a.tone]}`}
              style={{ ["--x" as string]: x, ["--y" as string]: y, ["--i" as string]: i }}
            >
              {a.logo ? (
                <Image src={a.logo.src} alt="" width={a.logo.width} height={a.logo.height} className="h-full w-full rounded-[12px] border border-[#121016] bg-white object-cover" />
              ) : (
                <span className="grid h-full w-full place-items-center rounded-[12px] border border-[#121016] bg-white font-display text-[28px] text-[#121016]">{a.name[0].toUpperCase()}</span>
              )}
            </span>
          );
        })}
      </span>

      <span className="ship-title relative grid justify-items-center gap-3 text-center">
        <span className="t-micro rounded-full border border-white/20 bg-[#151033]/70 px-3 py-1.5 backdrop-blur-sm">{n} apps · extensions · libraries</span>
        <span className="font-display text-[clamp(56px,7vw,96px)] uppercase leading-[0.85] drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)]">Shipyard</span>
        <span className="max-w-[30ch] text-[15px] leading-snug opacity-80">Everything I&rsquo;ve built for other people to install. All free.</span>
        <span className="t-label mt-2 flex items-center gap-2 rounded-full bg-lime px-4 py-2 text-[#121016]">
          Open the Shipyard
          <span className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true">→</span>
        </span>
      </span>
    </Link>
  );
}
