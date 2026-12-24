import { agentPage, agentPaths } from "@/lib/agent-pages";
import { abs } from "@/lib/seo";

/* The Markdown version of each page. next.config.ts sends /<page>.md here, and any page requested with
   "Accept: text/markdown". All of it is written at build time. Vary keeps a cache from handing the
   Markdown to a browser that asked for the page. */
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => agentPaths.map((p) => ({ path: p === "/" ? ["home"] : p.slice(1).split("/") }));

export async function GET(_: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const parts = (await params).path ?? ["home"];
  const path = parts.length === 1 && parts[0] === "home" ? "/" : `/${parts.join("/")}`;
  const body = await agentPage(path);
  if (!body) return new Response("Not found\n", { status: 404 });
  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8", Vary: "Accept", Link: `<${abs(path) || "/"}>; rel="canonical"` },
  });
}
