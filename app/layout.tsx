import type { Metadata, Viewport } from "next";
import { Anton, Inter, JetBrains_Mono } from "next/font/google";
import LazyExtras from "@/components/LazyExtras";
import PageMotion from "@/components/PageMotion";
import RevealObserver from "@/components/RevealObserver";
import SectionSizes from "@/components/SectionSizes";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { asciiScript } from "@/components/ascii/events";
import Splash, { splashScript } from "@/components/Splash";
import { themeScript } from "@/components/ThemeToggle";
import { lensScript } from "@/content/lens";
import { profile } from "@/content/profile";
import { JsonLd, personLd, websiteLd } from "@/lib/seo";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const anton = Anton({ subsets: ["latin"], weight: "400", variable: "--font-anton", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jbm", display: "swap" });

const title = `${profile.name} — Python, AI and Android Engineer`;
const description =
  "Mohammad Ramiz is a software engineer at Moglix who builds LLM agents, FastAPI backends and Android apps, plus free developer tools you can install.";

export const metadata: Metadata = {
  metadataBase: new URL(profile.siteUrl),
  title: { default: title, template: `%s — ${profile.name}` },
  description,
  alternates: { canonical: "/", types: { "text/markdown": "/index.md" } },
  openGraph: { type: "profile", siteName: profile.name, title, description, url: "/", locale: "en_IN" },
  twitter: { card: "summary_large_image", creator: "@Mohammad__Ramiz" },
};

export const viewport: Viewport = { themeColor: "#d4f25b", colorScheme: "light", viewportFit: "cover" };

// Lets CSS hide content that reveals on scroll only when JavaScript will reveal it again.
const jsFlag = `document.documentElement.classList.add('js')`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${inter.variable} ${anton.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: jsFlag }} />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: lensScript }} />
        <script dangerouslySetInnerHTML={{ __html: splashScript }} />
        <script dangerouslySetInnerHTML={{ __html: asciiScript }} />
      </head>
      <body>
        <JsonLd data={[personLd, websiteLd]} />
        <a href="#main" className="btn-pill sr-only fixed left-4 top-4 z-[200] focus:not-sr-only">
          Skip to content
        </a>
        <Splash />
        <SiteHeader />
        {children}
        <SiteFooter />
        <PageMotion />
        <RevealObserver />
        <SectionSizes />
        {/* The command menu, assistant, cursor, text mode and easter eggs load once the page is idle. */}
        <LazyExtras />
      </body>
    </html>
  );
}
