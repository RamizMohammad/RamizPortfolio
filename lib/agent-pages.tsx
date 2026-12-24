import AchievementsPage, { metadata as achievementsMeta } from "@/app/achievements/page";
import GuidePage, { generateMetadata as guideMeta } from "@/app/guides/[slug]/page";
import GuidesPage, { metadata as guidesMeta } from "@/app/guides/page";
import InfraPage, { metadata as infraMeta } from "@/app/infra/page";
import ResumePage, { metadata as resumeMeta } from "@/app/resume/page";
import AppPage, { generateMetadata as appMeta } from "@/app/shipyard/[slug]/page";
import DockupDocs, { metadata as dockupMeta } from "@/app/shipyard/dockup/docs/page";
import WorkPage, { generateMetadata as workMeta } from "@/app/work/[slug]/page";
import { companies } from "@/content/companies";
import { guides } from "@/content/guides";
import { profile } from "@/content/profile";
import { publications } from "@/content/publications";
import { appSeo, workSeo } from "@/content/seo";
import { stack } from "@/content/stack";
import { storeApps } from "@/content/store";
import { publicSystems, systems } from "@/content/systems";
import { timeline } from "@/content/timeline";
import { achievements } from "@/content/achievements";
import { LAYERS } from "@/content/types";
import { pageMarkdown } from "@/lib/markdown";
import { abs, personLd } from "@/lib/seo";
import type { Metadata } from "next";

/** Where a page's Markdown lives: /guides → /guides.md, and the home page → /index.md. */
export const mdPath = (path: string) => (path === "/" ? "/index.md" : `${path}.md`);
const md = (path: string) => abs(mdPath(path));

const about = (m: Metadata) => String(m.description ?? "");
const at = (slug: string) => ({ params: Promise.resolve({ slug }) });

/** Every page with a Markdown version, and how to write it. */
const PAGES: Record<string, () => Promise<string>> = {
  "/": async () => home(),
  "/shipyard": async () => shipyard(),
  "/shipyard/dockup/docs": () => pageMarkdown(<DockupDocs />, { path: "/shipyard/dockup/docs", description: about(dockupMeta) }),
  "/guides": () => pageMarkdown(<GuidesPage />, { path: "/guides", description: about(guidesMeta) }),
  "/resume": () => pageMarkdown(<ResumePage />, { path: "/resume", description: about(resumeMeta) }),
  "/achievements": () => pageMarkdown(<AchievementsPage />, { path: "/achievements", description: about(achievementsMeta) }),
  "/infra": async () => {
    const live = process.env.NEXT_PUBLIC_INFRA_URL;
    return (await pageMarkdown(<InfraPage />, { path: "/infra", description: about(infraMeta) })) + (live ? `\nThe same status as JSON, updated live: ${live}\n` : "");
  },
  ...Object.fromEntries(storeApps.map(({ slug }) => [`/shipyard/${slug}`, async () => pageMarkdown(<AppPage {...at(slug)} />, { path: `/shipyard/${slug}`, description: about(await appMeta(at(slug))) })])),
  ...Object.fromEntries(guides.map(({ slug }) => [`/guides/${slug}`, async () => pageMarkdown(<GuidePage {...at(slug)} />, { path: `/guides/${slug}`, description: about(await guideMeta(at(slug))) })])),
  ...Object.fromEntries(publicSystems.map(({ slug }) => [`/work/${slug}`, async () => pageMarkdown(<WorkPage {...at(slug)} />, { path: `/work/${slug}`, description: about(await workMeta(at(slug))) })])),
};

export const agentPaths = Object.keys(PAGES);
export const agentPage = (path: string) => PAGES[path]?.();

const list = (items: string[]) => items.map((s) => `- ${s}`).join("\n");
const appLine = (a: (typeof storeApps)[number]) => `[${a.name}](${md(`/shipyard/${a.slug}`)}): ${appSeo[a.slug]?.heading ?? a.tagline}.${a.install ? ` Install: \`${a.install}\`` : ""}`;

/** The home page is mostly interactive, so its Markdown is written from the same content the sections use. */
function home() {
  const roles = timeline.filter((t) => t.kind !== "Education");
  return `# ${profile.name}

> ${profile.role} at ${profile.company}, based in ${profile.location}. ${profile.summary}

Source: ${abs("/")}

## At a glance

${list([
  `**Role:** ${profile.role} at ${profile.company}`,
  `**Location:** ${profile.location}`,
  `**Works on:** ${profile.interests.join("; ")}`,
  `**Education:** ${profile.education}`,
  `**Résumé:** [web](${md("/resume")}) or [PDF](${abs(profile.resume)})`,
  `**Contact:** the email button at the foot of ${abs("/")}, or [LinkedIn](${profile.links.find((l) => l.label === "LinkedIn")?.href})`,
])}

## Experience

${roles.map((t) => `### ${t.title}, ${t.org} (${t.period})\n\n${list(t.points)}`).join("\n\n")}

## Projects

${list(systems.map((s) => `${s.internal ? `**${s.name}**${s.org ? ` (internal work at ${s.org})` : ""}` : `[${s.name}](${md(`/work/${s.slug}`)})`}: ${s.summary}`))}

## Free tools to install

${list(storeApps.map(appLine))}

## Guides

${list(guides.map((g) => `[${g.title}](${md(`/guides/${g.slug}`)}): ${g.description}`))}

## Papers and patents

${list(publications.map((p) => `${p.href ? `[${p.title}](${p.href})` : `**${p.title}**`} (${[p.kind, p.date].filter(Boolean).join(", ")})`))}

## Awards and hackathons

${list(achievements.filter((a) => ["Award", "Hackathon", "Competition"].includes(a.kind)).map((a) => `**${a.title}**, ${a.org}, ${a.year}: ${a.status}`))}

## Companies

${list(companies.map((c) => `[${c.name}](${c.url}): ${c.about} Role: ${c.role}.`))}

## Skills

${list(LAYERS.map((l) => `**${l.label}:** ${stack[l.id].join(", ")}`))}

## Official profiles

${list(personLd.sameAs)}
`;
}

/** The Shipyard is one interactive page, so this lists what it holds. */
function shipyard() {
  const kinds: [string, (typeof storeApps)[number]["kind"]][] = [["Desktop apps", "app"], ["VS Code extensions", "vscode"], ["Python libraries", "pip"], ["Chrome extensions", "chrome"], ["Docker images", "docker"]];
  return `# Shipyard: free developer tools by ${profile.name}

> Every tool here is free and needs no account.

Source: ${abs("/shipyard")}

${kinds.map(([title, kind]) => `## ${title}\n\n${list(storeApps.filter((a) => a.kind === kind).map(appLine))}`).join("\n\n")}
`;
}

/** /llms.txt: the index of all of the above (llmstxt.org). */
export function llmsTxt() {
  return `# ${profile.name}

> ${profile.role} at ${profile.company}, based in ${profile.location}. ${profile.summary}

Every page on this site has a Markdown version: add \`.md\` to its address (the home page is ${md("/")}), or request the page with \`Accept: text/markdown\`.

## About

${list([`[${profile.name}](${md("/")}): role, experience, projects, papers and contact`, `[Résumé](${md("/resume")}): experience, projects, skills and education`, `[Achievements](${md("/achievements")}): awards, patents, hackathons and certificates`])}

## Guides

${list(guides.map((g) => `[${g.title}](${md(`/guides/${g.slug}`)}): ${g.description}`))}

## Documentation

- [Dockup documentation](${md("/shipyard/dockup/docs")}): ${about(dockupMeta)}

## Free tools

${list(storeApps.map((a) => `[${a.name}](${md(`/shipyard/${a.slug}`)}): ${appSeo[a.slug]?.heading ?? a.tagline}`))}

## Case studies

${list(publicSystems.map((s) => `[${s.name}](${md(`/work/${s.slug}`)}): ${workSeo[s.slug]?.description ?? s.summary}`))}

## Optional

- [Live server status](${md("/infra")}): ${about(infraMeta)}
`;
}
