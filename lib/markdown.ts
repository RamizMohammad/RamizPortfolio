import Image from "next/image";
import Link from "next/link";
import { Fragment, isValidElement } from "react";
import ArchitectureDiagram from "@/components/ArchitectureDiagram";
import CopyCode from "@/components/CopyCode";
import Gallery from "@/components/docs/Gallery";
import LensPitch from "@/components/lens/LensPitch";
import { abs, JsonLd } from "@/lib/seo";

/*
 * Turns a page into Markdown for AI agents. It runs the page's own component and reads the elements it
 * returns, so the Markdown always says what the page says and there is no second copy to keep up to date.
 *
 * Server components are called to get at their text. Client components can't be, so the ones that carry
 * content (code blocks, diagrams, galleries, links, images) are read from their props, and the rest are
 * left out. Anything hidden from screen readers is left out too.
 */
type Props = Record<string, unknown> & { children?: React.ReactNode };
type El = { tag: string; props: Props; kids: Node[] };
type Node = string | El;

const el = (tag: string, props: Props = {}, ...kids: Node[]): El => ({ tag, props, kids });
const isClient = (t: unknown) => (t as { $$typeof?: symbol })?.$$typeof === Symbol.for("react.client.reference");

async function resolve(node: React.ReactNode): Promise<Node[]> {
  if (node == null || typeof node === "boolean") return [];
  if (typeof node === "string" || typeof node === "number") return [String(node)];
  if (Array.isArray(node)) return (await Promise.all(node.map(resolve))).flat();
  if (!isValidElement(node)) return [];
  const type = node.type as unknown;
  const props = node.props as Props;
  if (type === JsonLd || props["aria-hidden"] === true || props["aria-hidden"] === "true") return [];
  if (type === Fragment) return resolve(props.children);
  if (type === Link) return [el("a", props, ...(await resolve(props.children)))];
  if (type === Image) return [el("img", props)];
  if (type === CopyCode) return [el("pre", props)];
  // The pitch changes with the "hiring for" switch; the fallback is the one everybody sees first.
  if (type === LensPitch) return resolve(props.fallback as React.ReactNode);
  if (type === Gallery) {
    const shots = props.shots as { src: string; title: string; text: string }[];
    return [el("ul", {}, ...shots.map((s) => el("li", {}, el("a", { href: s.src }, s.title), `: ${s.text}`)))];
  }
  if (type === ArchitectureDiagram) {
    const { nodes, edges, caption } = props as unknown as React.ComponentProps<typeof ArchitectureDiagram>;
    const name = (id: string) => nodes.find((n) => n.id === id)?.label ?? id;
    return [
      el("p", {}, caption),
      el("ul", {}, ...nodes.map((n) => {
        const to = edges.filter((e) => e.from === n.id).map((e) => `${name(e.to)}${e.label ? ` (${e.label})` : ""}`);
        return el("li", {}, el("strong", {}, n.label), `: ${n.detail}${to.length ? ` → ${to.join(", ")}` : ""}`);
      })),
    ];
  }
  if (typeof type === "string") return [el(type, props, ...(await resolve(props.children)))];
  if (typeof type === "function" && !isClient(type)) return resolve(await (type as (p: Props) => React.ReactNode | Promise<React.ReactNode>)(props));
  return [];
}

const INLINE = new Set(["a", "span", "strong", "b", "em", "i", "code", "small", "time", "br", "img"]);
const SKIP = new Set(["nav", "script", "style", "button", "svg", "caption", "form", "input"]);
const isInline = (n: Node): boolean => typeof n === "string" || (INLINE.has(n.tag) && n.kids.every(isInline));
const squash = (s: string) => s.replace(/\s+/g, " ");
const text = (kids: Node[]): string => squash(kids.map((k) => (typeof k === "string" ? k : text(k.kids))).join(" ")).trim();

/** Children that are all separate elements (a label, a title, a line) read as parts, not as one run-on sentence. */
const inlineAll = (kids: Node[], sep = " · ") => {
  const shown = kids.filter((k) => typeof k === "string" || !SKIP.has(k.tag));
  const apart = shown.length > 1 && shown.every((k) => typeof k !== "string");
  return squash(shown.map(inline).filter((s) => !apart || s.trim()).join(apart ? sep : "")).trim();
};

function inline(n: Node): string {
  if (typeof n === "string") return n;
  if (SKIP.has(n.tag)) return "";
  const inner = () => inlineAll(n.kids);
  switch (n.tag) {
    case "a": {
      const label = inner().replace(/\s*[→↗]\s*$/, "").trim();
      const href = String(n.props.href ?? "");
      return label && !href.startsWith("mailto:") && !href.startsWith("#") ? `[${label}](${abs(href)})` : label;
    }
    case "strong":
    case "b":
      return inner() ? `**${inner()}**` : "";
    case "em":
    case "i":
      return inner() ? `*${inner()}*` : "";
    case "code":
      return `\`${text(n.kids)}\``;
    case "img":
      return n.props.alt ? `![${n.props.alt}](${abs(String(n.props.src))})` : "";
    case "br":
      return " ";
    default:
      return inner();
  }
}

/** A step number or index drawn as its own element; the list already numbers its items. */
const isIndex = (n: Node) => typeof n !== "string" && /^\d{1,2}$/.test(text(n.kids));

function item(n: El): string {
  const kids = isIndex(n.kids[0] ?? "") ? n.kids.slice(1) : n.kids;
  if (kids.every(isInline)) return inlineAll(kids);
  return blocks(kids).map((b) => b.replace(/^#+ (.*)$/, "**$1**")).join("\n").replace(/\n(?=.)/g, "\n   ");
}

function rows(n: El, tag: string): El[] {
  return n.kids.flatMap((k) => (typeof k === "string" ? [] : k.tag === tag ? [k] : rows(k, tag)));
}

function blocks(kids: Node[]): string[] {
  const out: string[] = [];
  let run: Node[] = [];
  const flush = () => {
    const s = inlineAll(run);
    if (s) out.push(s);
    run = [];
  };
  for (const k of kids) {
    if (isInline(k)) {
      run.push(k);
      continue;
    }
    flush();
    out.push(...block(k as El));
  }
  flush();
  return out;
}

function block(n: El): string[] {
  if (SKIP.has(n.tag)) return [];
  const one = (s: string) => (s ? [s] : []);
  switch (n.tag) {
    case "h1":
    case "h2":
    case "h3":
    case "h4":
      return one(inlineAll(n.kids, ": ")).map((s) => `${"#".repeat(Number(n.tag[1]))} ${s}`);
    case "p":
    case "figcaption":
      return n.kids.every(isInline) ? one(inlineAll(n.kids)) : blocks(n.kids);
    case "ul":
    case "ol": {
      const items = rows(n, "li").map(item).filter(Boolean);
      return one(items.map((s, i) => `${n.tag === "ol" ? `${i + 1}.` : "-"} ${s}`).join("\n"));
    }
    case "dl": {
      const pairs = n.kids.flatMap((k) => (typeof k === "string" ? [] : k.tag === "dt" || k.tag === "dd" ? [n] : [k])).filter((k, i, all) => all.indexOf(k) === i);
      return one(pairs.map((p) => `- **${rows(p, "dt").map((d) => inlineAll(d.kids, " ")).join(" ")}:** ${rows(p, "dd").map((d) => inlineAll(d.kids, ", ")).join(" ")}`).join("\n"));
    }
    case "table": {
      const [head, ...body] = rows(n, "tr").map((r) => r.kids.filter((c): c is El => typeof c !== "string").map((c) => inlineAll(c.kids).replace(/\|/g, "\\|")));
      return head ? [[head, head.map(() => "---"), ...body].map((r) => `| ${r.join(" | ")} |`).join("\n")] : [];
    }
    case "pre": {
      const { label, code } = n.props as { label?: string; code?: string };
      if (!code) return [];
      return [...one(label ? `${label}:` : ""), `\`\`\`\n${code}\n\`\`\``];
    }
    case "a": {
      // A card: link its heading, and let the rest follow as plain text.
      const heading = n.kids.find((k): k is El => typeof k !== "string" && /^h\d$/.test(k.tag));
      if (!heading) return one(inline({ ...n, kids: [text(n.kids)] }));
      const rest = text(n.kids.filter((k) => k !== heading)).replace(/\s*Read the guide\s*→$/, "");
      return one(`${inline({ ...n, kids: [text(heading.kids)] })}${rest ? `: ${rest}` : ""}`);
    }
    default:
      return blocks(n.kids);
  }
}

/** One page as Markdown: its text, then where it came from. */
export async function pageMarkdown(page: React.ReactNode, { path, description }: { path: string; description: string }) {
  const body = blocks(await resolve(page));
  const at = body.findIndex((b) => b.startsWith("# "));
  // Drop the breadcrumb above the heading, and put the summary and the source under it.
  const [title, ...rest] = body.slice(Math.max(at, 0));
  return [title, `> ${description}`, `Source: ${abs(path)}`, ...rest].join("\n\n") + "\n";
}
