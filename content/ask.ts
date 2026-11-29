/**
 * "Ask" for the ⌘K palette: plain-language questions about me, answered from the site's own content.
 * No language model and no server: a small BM25 search over every project, role, tool, app, award,
 * paper and company, plus a few rules for the questions people always ask (who, where, current
 * job, education, contact, résumé). Answers only ever repeat what the site already says.
 */
import { achievements } from "./achievements";
import { companies } from "./companies";
import { LENSES, type Lens } from "./lens";
import { profile } from "./profile";
import { publications } from "./publications";
import { stack } from "./stack";
import { storeApps } from "./store";
import { systems } from "./systems";
import { timeline } from "./timeline";
import { LAYERS } from "./types";

export type HitKind = "Project" | "Experience" | "Education" | "Tools" | "App" | "Award" | "Patent" | "Paper" | "Company";
export type Hit = { kind: HitKind; title: string; snippet: string; href: string; external?: boolean };
export type AskAction =
  | { type: "go"; label: string; href: string }
  | { type: "open"; label: string; href: string }
  | { type: "lens"; label: string; lens: Lens }
  | { type: "copy"; label: string; text: string };
/** How the assistant reacts, beyond words: the floating chat animates each one. */
export type Mood = "wave" | "heart" | "party" | "wink" | "bye" | "shake";
/** Site easter eggs a message can unlock (see components/EasterEggs.tsx). */
export type AskEgg = "wave" | "hire" | "sudo";
export type Answer = { text: string; hits: Hit[]; actions: AskAction[]; mood?: Mood; egg?: AskEgg };

// ---------------------------------------------------------------- words

const STOP = new Set(
  (
    "a an and any are as at be been but by can could do does did done for from get got had has have he her him his how i if in into is it its " +
    "just know knows like me mohammad my of on or our ramiz really show some tell than that the their them then there these they this those " +
    "to tried try us use used uses using very was we were what when where which who whom why will with work worked working would you your " +
    "about anything ever experience experienced good built build builds made make project projects skill skills"
  ).split(" "),
);

/** Light stemming, so "agents", "pipelines" and "forecasting" meet "agent", "pipeline" and "forecast". */
const stem = (w: string) => (w.length > 5 && w.endsWith("ing") ? w.slice(0, -3) : w.length > 4 && w.endsWith("ed") ? w.slice(0, -2) : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);

const words = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9+#]+/g, " ")
    .split(" ")
    .filter((w) => w && !STOP.has(w))
    .map(stem);

/** What a recruiter types, mapped to the words the site actually uses. */
const SYNONYMS: Record<string, string[]> = {
  llm: ["llm", "gemini", "rag", "agent", "agentic", "genai", "vertex", "prompt"],
  genai: ["llm", "gemini", "rag", "agent", "agentic", "genai", "vertex"],
  gpt: ["llm", "gemini", "agent", "rag"],
  chatbot: ["agent", "conversational", "llm", "chat"],
  ai: ["ai", "ml", "llm", "agent", "rag", "model"],
  ml: ["ml", "machine", "model", "forecast", "prophet", "lightgbm", "scikit", "prediction"],
  data: ["data", "pipeline", "bigquery", "panda", "analytic"],
  android: ["android", "kotlin", "jetpack", "java", "play"],
  mobile: ["android", "mobile", "kotlin", "app"],
  ios: ["ios", "iphone", "android", "mobile"],
  backend: ["backend", "api", "fastapi", "flask", "django", "server", "rest", "microservice"],
  api: ["api", "rest", "fastapi", "endpoint"],
  database: ["postgresql", "mysql", "mongodb", "sqlite", "bigquery", "database", "sql", "qdrant"],
  db: ["postgresql", "mysql", "mongodb", "sqlite", "bigquery", "database", "sql"],
  sql: ["sql", "postgresql", "mysql", "bigquery"],
  devop: ["docker", "nginx", "ci", "cd", "linux", "self", "hosting", "deploy", "vps"],
  docker: ["docker", "compose", "container", "image"],
  container: ["docker", "compose", "container"],
  cloud: ["aws", "vertex", "bigquery", "cloud", "gcp"],
  gcp: ["vertex", "bigquery", "gcp", "google"],
  frontend: ["react", "typescript", "next", "html", "css", "frontend", "web"],
  ui: ["react", "ui", "interface", "frontend", "jetpack", "pyside6", "pyqt"],
  web: ["web", "react", "website", "browser"],
  ocr: ["ocr", "textract", "invoice", "extraction"],
  vision: ["vision", "ocr", "image"],
  forecast: ["forecast", "prophet", "time", "demand", "safety", "stock"],
  security: ["security", "secret", "authorization", "auth", "token", "safety"],
  vector: ["qdrant", "embedding", "vector", "rag", "sentence"],
  research: ["paper", "preprint", "patent", "publication", "research"],
  patent: ["patent"],
  hackathon: ["hackathon", "competition", "award"],
  award: ["award", "hackathon", "competition", "medal", "winner"],
  extension: ["extension", "vscode", "chrome"],
  library: ["library", "pypi", "pip", "package"],
  automation: ["automation", "pipeline", "agent", "script", "scheduler"],
};

// ---------------------------------------------------------------- the index

type Doc = Hit & { body: string; terms: Map<string, number>; len: number; matchList?: string[] };

function doc(kind: HitKind, title: string, body: string, href: string, external = false, matchList?: string[]): Doc {
  const terms = new Map<string, number>();
  // The title counts three times: a project called "Snapy" is about Snapy.
  const all = [...words(title), ...words(title), ...words(title), ...words(body)];
  for (const t of all) terms.set(t, (terms.get(t) ?? 0) + 1);
  return { kind, title, snippet: "", href, external, body, terms, len: all.length, matchList };
}

const join = (...parts: (string | string[] | undefined | null | false)[]) => parts.flat().filter(Boolean).join(". ");

let built: { docs: Doc[]; df: Map<string, number>; avg: number } | null = null;

function index() {
  if (built) return built;
  const docs: Doc[] = [
    ...systems.map((s) =>
      doc(
        "Project",
        s.internal && s.org ? `${s.name} (at ${s.org})` : s.name,
        join(s.summary, s.points, s.stack.join(", "), s.domains.join(" "), s.shipsAs, s.org),
        s.internal ? "/#work" : `/work/${s.slug}`,
      ),
    ),
    ...timeline.map((t) =>
      doc(t.kind === "Education" ? "Education" : "Experience", `${t.title}, ${t.org}`, join(t.period, t.kind, t.points, t.tags?.join(", ")), "/#experience"),
    ),
    ...LAYERS.map((l) => doc("Tools", `${l.label} tools`, stack[l.id].join(", "), "/#stack", false, stack[l.id])),
    ...storeApps.map((a) => doc("App", a.name, join(a.tagline, a.about, a.category, a.features), `/shipyard?app=${a.slug}`)),
    ...achievements.map((a) => doc(a.kind === "Patent" ? "Patent" : "Award", a.title, join(a.kind, a.org, a.year, a.status, a.detail), "/achievements")),
    ...publications.map((p) => doc(p.kind === "Patent" ? "Patent" : "Paper", p.title, join(p.kind, p.venue, p.date, p.abstract, p.tags?.join(", ")), p.href ?? "/#papers", !!p.href)),
    ...companies.map((c) => doc("Company", c.name, join(c.tagline, c.about, c.role, c.since && `Since ${c.since}`), c.url, true)),
  ];
  const df = new Map<string, number>();
  for (const d of docs) for (const t of d.terms.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  built = { docs, df, avg: docs.reduce((n, d) => n + d.len, 0) / docs.length };
  return built;
}

/** The sentence of a document that mentions the most query words, trimmed to a line or two. */
function bestSentence(d: Doc, q: Set<string>): string {
  if (d.matchList) {
    const hit = d.matchList.filter((item) => words(item).some((w) => q.has(w)));
    return (hit.length ? hit : d.matchList.slice(0, 6)).join(", ");
  }
  const sentences = d.body.split(/(?<=[.!?])\s+|\.\s|\n/).map((s) => s.trim()).filter((s) => s.length > 12);
  let best = sentences[0] ?? d.body;
  let score = -1;
  for (const s of sentences) {
    const n = words(s).filter((w) => q.has(w)).length;
    if (n > score) [best, score] = [s, n];
  }
  return best.length > 170 ? `${best.slice(0, 167).trimEnd()}…` : best;
}

function search(question: string, limit = 6): Hit[] {
  const { docs, df, avg } = index();
  const base = words(question);
  if (!base.length) return [];
  // Each word the visitor typed, plus what it usually means; a synonym counts for a little less.
  const weights = new Map<string, number>();
  for (const w of base) {
    weights.set(w, Math.max(weights.get(w) ?? 0, 1));
    for (const s of SYNONYMS[w] ?? []) for (const t of words(s)) weights.set(t, Math.max(weights.get(t) ?? 0, 0.6));
  }
  const N = docs.length;
  const scored = docs
    .map((d) => {
      let score = 0;
      for (const [t, w] of weights) {
        const tf = d.terms.get(t);
        if (!tf) continue;
        const n = df.get(t) ?? 0;
        const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
        score += w * idf * ((tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * (d.len / avg))));
      }
      return { d, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  const top = scored[0]?.score ?? 0;
  const q = new Set(weights.keys());
  return scored
    .filter((x) => x.score >= top * 0.3)
    .slice(0, limit)
    .map(({ d }) => ({ kind: d.kind, title: d.title, href: d.href, external: d.external, snippet: bestSentence(d, q) }));
}

// ---------------------------------------------------------------- answers

const LENS_RULES: [RegExp, Lens][] = [
  [/\b(gen ?ai|llms?|rag|agents?|agentic|prompts?|chat ?bots?|gpt|gemini|langchain|vector)\b/, "genai"],
  [/\b(android|kotlin|jetpack|mobile|play store)\b/, "android"],
  [/\b(ml|machine learning|data scien\w*|forecast\w*|ocr|computer vision|time[- ]series|predict\w*)\b/, "ml"],
  [/\b(backend|back[- ]end|apis?|fastapi|django|flask|servers?|devops|docker|infra\w*|databases?|sql|python)\b/, "backend"],
];

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const NOUN: Record<HitKind, [string, string]> = {
  Project: ["project", "projects"],
  Experience: ["role", "roles"],
  Education: ["course", "courses"],
  Tools: ["tool group", "tool groups"],
  App: ["app", "apps"],
  Award: ["award", "awards"],
  Patent: ["patent", "patents"],
  Paper: ["paper", "papers"],
  Company: ["company", "companies"],
};

function list(parts: string[]) {
  return parts.length < 2 ? (parts[0] ?? "") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

/** Whether a query reads as a question rather than a jump ("snapy" jumps; "has he used kafka" asks). */
export function isQuestion(q: string) {
  const t = q.trim().toLowerCase();
  return /\?$/.test(t) || /^(who|what|whats|what's|where|when|why|how|does|do|did|is|are|has|have|can|could|show|tell|any|which|list|find)\b/.test(t) || t.split(/\s+/).length >= 3;
}

// ---------------------------------------------------------------- small talk

const GREETING = /^(hi+|hii+|hey+|hello+|helo|hola|yo+|sup|wassup|what'?s up|howdy|hiya|greetings|good (morning|afternoon|evening|day)|g'?day|namaste|namaskar|salaam|salam|assalam[ou]? ?[ao]?laikum|as-?salamu? ?alaikum|aoa|ahoy|bonjour|ciao)\b[\s,!.:;-]*/;

const JOKES = [
  "Why did the backend engineer break up with the frontend? Too many unresolved promises.",
  "I'd tell you a UDP joke, but you might not get it.",
  "A SQL query walks into a bar, walks up to two tables and asks: “Mind if I join you?”",
  "My Docker containers and I have one thing in common: we restart unless stopped.",
  "There are only two hard things in computer science: cache invalidation, naming things and off-by-one errors.",
  "Ramiz's code has no bugs. It has undocumented features, and they're all on the roadmap.",
];
let jokeAt = 0;

function timeOfDay() {
  const h = new Date().getHours();
  return h < 5 ? "Hey, night owl" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function hello(word: string) {
  const w = word.toLowerCase();
  if (/sal(aa)?m|alaikum|aoa/.test(w)) return "Wa alaikum assalam! 👋";
  if (/namaste|namaskar/.test(w)) return "Namaste! 🙏";
  if (/bonjour/.test(w)) return "Bonjour! 👋";
  if (/hola/.test(w)) return "¡Hola! 👋";
  if (/ahoy/.test(w)) return "Ahoy! ⚓";
  if (/good (morning|afternoon|evening|day)/.test(w)) return `${w.replace(/^./, (c) => c.toUpperCase()).replace(/[\s,!.:;-]+$/, "")} to you too! 👋`;
  return `${timeOfDay()}! 👋`;
}

/** Greetings, thanks, jokes and the rest: everything that isn't a question about my work. */
function smallTalk(q: string): Answer | null {
  const WHO = profile.lastName || profile.firstName;
  const none = { hits: [] as Hit[] };
  const email: AskAction = { type: "copy", label: "Copy email", text: profile.email };
  if (/^(sudo|su|rm -rf|sudo rm -rf \/?)\b/.test(q)) {
    return { ...none, text: `Nice try. 😏 You're not in the sudoers file. This incident will be reported to ${WHO}.`, actions: [], mood: "shake", egg: "sudo" };
  }
  if (/^(how are (you|u)|how'?s it going|how are things|how do you do|what'?s good|wyd|how r u)\b/.test(q)) {
    return { ...none, text: "Doing great, thanks for asking! No model to warm up, so I answer in about a millisecond. What would you like to know?", actions: [], mood: "wave" };
  }
  if (/^(who|what) are (you|u)\b|\bare (you|u) (a |an )?(bot|ai|human|real|robot|chat ?gpt|gpt|llm|person)\b|^(bot|ai)\?*$/.test(q)) {
    return {
      ...none,
      text: `I'm a tiny assistant built into ${WHO}'s site. There's no AI model behind me and nothing you type leaves your browser: I search his projects, roles, tools and apps and answer from them. The real ${WHO} is one email away.`,
      actions: [email],
      mood: "wink",
    };
  }
  if (/^(help|what can (you|u|i) (do|ask)|commands|options|menu)\b/.test(q)) {
    return {
      ...none,
      text: `Ask me about ${WHO}'s skills ("has he used Kafka?"), projects ("what is Snapy?"), experience, education, things you can install, or how to reach him. I can also switch the whole site to highlight the work for a role you're hiring for.`,
      actions: [
        { type: "lens", label: "Highlight GenAI / LLM work", lens: "genai" },
        { type: "go", label: "Browse the Shipyard", href: "/shipyard" },
      ],
      mood: "wave",
    };
  }
  if (/\b(thank(s| you| u)?|thx|ty|tysm|cheers|appreciate(d| it)?|shukriya|dhanyavaad|dhanyavad|jazakallah)\b/.test(q) && q.split(/\s+/).length <= 6) {
    return { ...none, text: `Anytime! 💖 If you'd like to talk to ${WHO} himself, his email is ${profile.email}.`, actions: [email], mood: "heart" };
  }
  if (/^(bye+|goodbye|good bye|see (you|ya)|cya|ttyl|later|take care|good night|gn|alvida|khuda hafiz|allah hafiz)\b/.test(q)) {
    return { ...none, text: `Bye! 👋 Thanks for stopping by. ${WHO}'s inbox stays open: ${profile.email}.`, actions: [], mood: "bye" };
  }
  if (/\b(joke|jokes|make me laugh|something funny|pun)\b/.test(q)) {
    const joke = JOKES[jokeAt++ % JOKES.length];
    return { ...none, text: `${joke} 😄`, actions: [], mood: "wink" };
  }
  if (/^(wow|nice|cool|awesome|amazing|great|sick|dope|neat|love it|beautiful|impressive|lit|fire|🔥|👏|😍)[!. ]*$|\b(nice|cool|awesome|amazing|great|love|beautiful|impressive|sick|dope|slick|clean) (site|website|portfolio|design|work|page|ui)\b|\b(love|like) (the|this|your) (site|website|portfolio|design|ui)\b/.test(q)) {
    return {
      ...none,
      text: `Thank you! 🎉 ${WHO} built this site himself: Next.js, a Postgres-backed content pipeline and a lot of hand-written CSS. There's more where that came from.`,
      actions: [
        { type: "go", label: "See his projects", href: "/#work" },
        { type: "go", label: "Browse the Shipyard", href: "/shipyard" },
      ],
      mood: "party",
    };
  }
  if (/^(ok(ay)?|k|hmm+|cool cool|alright|got it|nice one|lol|haha+|lmao)[!. ]*$/.test(q)) {
    return { ...none, text: "😄 Anything else you'd like to know? Try asking about a tool, a project or a role.", actions: [], mood: "wink" };
  }
  return null;
}

/** Answers a question from the site's own content, or returns null when there is nothing to say. */
export function ask(question: string): Answer | null {
  const raw = question.trim();
  // "Hi! Has he used Kafka?" gets a hello and the answer; a plain "hi" gets a proper welcome.
  const greet = raw.toLowerCase().match(GREETING);
  if (greet) {
    const rest = raw.slice(greet[0].length).trim();
    const hi = hello(greet[1] ?? greet[0]);
    const WHO = profile.lastName || profile.firstName;
    if (!rest || /^(there|all|everyone|ramiz|bot|buddy|friend|mate|bro|team)[!.?]*$/i.test(rest)) {
      return {
        text: `${hi} I'm ${WHO}'s little site assistant. Ask me about his projects, the tools he uses, his experience, or how to reach him.`,
        hits: [],
        actions: [
          { type: "go", label: "Show me his best work", href: "/#work" },
          { type: "go", label: "Open the résumé", href: "/resume" },
        ],
        mood: "wave",
        egg: "wave",
      };
    }
    const answer = ask(rest);
    if (answer) return { ...answer, text: `${hi} ${answer.text}`, mood: answer.mood ?? "wave", egg: answer.egg ?? "wave" };
  }

  const q = raw.toLowerCase();
  if (q.length < 2) return null;
  const chat = smallTalk(q);
  if (chat) return chat;

  const actions: AskAction[] = [];
  const lines: string[] = [];
  let hired = false;
  const add = (a: AskAction) => !actions.some((x) => x.label === a.label) && actions.push(a);
  const current = timeline.find((t) => t.kind === "Work" && /present/i.test(t.period)) ?? timeline.find((t) => t.kind === "Work");
  const linkedin = profile.links.find((l) => /linkedin/i.test(l.label + l.href));
  const github = profile.links.find((l) => /github/i.test(l.label + l.href));

  // Who
  if (/^(who\b|tell me about|introduce|about (him|you|yourself|ramiz))|\b(summary|yourself|overview)\b/.test(q)) {
    lines.push(`${profile.name} is a ${profile.role} at ${profile.company}, based in ${profile.location}. In his words: “${profile.summary}”`);
    add({ type: "go", label: "Read the About section", href: "/#about" });
  }
  // Where
  if (/\b(where (is|does) (he|ramiz) (live|stay|based)|location|based in|based|lives?|city|relocat\w*|remote)\b/.test(q) && !/\bwork(s|ed)? (at|for)\b/.test(q)) {
    lines.push(`Based in ${profile.location}.`);
  }
  // Current job
  if (current && /\b(current(ly)?|right now|present|now)\b.*\b(job|role|position|company|work\w*|doing)\b|\bwhere does (he|ramiz) work\b|\bwhat does (he|ramiz) do\b|\bjob\b|\bemploy\w*\b/.test(q)) {
    lines.push(`Currently ${current.title} at ${current.org} (${current.period}).`);
    add({ type: "go", label: "See all experience", href: "/#experience" });
  }
  // How long
  if (/\b(how many years|years of experience|how long|since when)\b/.test(q)) {
    const starts = timeline.filter((t) => t.kind !== "Education" && t.span).map((t) => t.span![0]);
    const first = starts.length ? Math.floor(Math.min(...starts)) : null;
    const pro = timeline.filter((t) => t.kind === "Work" || t.kind === "Internship").at(-1);
    lines.push([first && `Building and shipping projects since ${first}.`, pro && `First professional role: ${pro.title} at ${pro.org} (${pro.period}).`, current && `Now ${current.title} at ${current.org}.`].filter(Boolean).join(" "));
  }
  // Education
  if (/\b(educat\w*|degree|college|universit\w*|cgpa|gpa|stud(y|ied|ying)|graduat\w*|b\.?tech|qualification)\b/.test(q)) {
    const s = profile.schooling[0];
    if (s) lines.push(`${s.degree} at ${s.school}, ${s.period} (${s.score}).`);
  }
  // Contact
  if (/\b(contact|e-?mail|mail|reach|hire|hiring|available|availability|phone|call|connect|message|dm)\b/.test(q)) {
    lines.push(`The quickest way to reach him is email: ${profile.email}.`);
    add({ type: "copy", label: "Copy email", text: profile.email });
    add({ type: "go", label: "Go to Contact", href: "/#contact" });
    if (/\bhir(e|ing)\b/.test(q)) {
      hired = true;
      lines.push("Hiring? Email is the fastest way to start that conversation. 🚀");
    }
    if (linkedin) add({ type: "open", label: "Open LinkedIn", href: linkedin.href });
  }
  // Résumé
  if (/\b(resume|résumé|cv|bio ?data)\b/.test(q)) {
    lines.push("The résumé is on the site, and as a PDF.");
    add({ type: "go", label: "Open the résumé", href: "/resume" });
    add({ type: "open", label: "Download résumé PDF", href: profile.resume });
  }
  if (/\bgithub\b/.test(q) && github) add({ type: "open", label: "Open GitHub", href: github.href });
  if (/\blinkedin\b/.test(q) && linkedin) add({ type: "open", label: "Open LinkedIn", href: linkedin.href });
  // Things to install
  let installing = false;
  if (/\b(install|download|apps?|extensions?|librar(y|ies)|packages?|docker images?|pip|pypi|vs ?code|chrome)\b/.test(q)) {
    add({ type: "go", label: "Browse the Shipyard", href: "/shipyard" });
    if (/\b(what|which|anything|list|show)\b.*\b(install|download|use|try)\b|^(apps?|install|downloads?)\??$/.test(q)) {
      installing = true;
      const KIND: Record<string, [string, string]> = { app: ["desktop app", "desktop apps"], vscode: ["VS Code extension", "VS Code extensions"], pip: ["Python library", "Python libraries"], chrome: ["Chrome extension", "Chrome extensions"], docker: ["Docker image", "Docker images"] };
      const counts = new Map<string, number>();
      for (const a of storeApps) counts.set(a.kind, (counts.get(a.kind) ?? 0) + 1);
      lines.push(`The Shipyard has ${plural(storeApps.length, "free thing")} to install: ${list([...counts].map(([k, n]) => plural(n, KIND[k][0], KIND[k][1])))}.`);
    }
  }

  // The lens: a question about a kind of role offers to lean the whole site towards it.
  const lens = LENS_RULES.find(([re]) => re.test(q))?.[1];
  if (lens) {
    const l = LENSES.find((x) => x.id === lens)!;
    add({ type: "lens", label: `Highlight ${l.label} work across the site`, lens });
  }

  // A direct answer stands on its own; search results under it would only be noise.
  const hits = installing
    ? storeApps.slice(0, 8).map((a) => ({ kind: "App" as const, title: a.name, snippet: a.tagline, href: `/shipyard?app=${a.slug}` }))
    : lines.length
      ? []
      : search(question);
  if (!lines.length) {
    if (hits.length) {
      const counts = new Map<HitKind, number>();
      for (const h of hits) counts.set(h.kind, (counts.get(h.kind) ?? 0) + 1);
      const parts = [...counts].map(([k, n]) => plural(n, NOUN[k][0], NOUN[k][1]));
      const yesNo = /^(does|do|did|has|have|is|are|can|could)\b/.test(q);
      // Lead with real work (a project or role) over a list of tools when there is one.
      const lead = hits.find((h) => h.kind !== "Tools") ?? hits[0];
      const tools = hits.find((h) => h.kind === "Tools");
      lines.push(
        `${yesNo ? "Yes: it" : "It"} shows up in ${list(parts)}. The closest match is ${lead.title}: ${lead.snippet}${tools && tools !== lead ? ` In the stack: ${tools.snippet}.` : ""}`,
      );
    } else if (!actions.length) {
      lines.push("Nothing on the site mentions that yet. Try a tool, a kind of role or a project name, or ask Ramiz directly.");
      add({ type: "copy", label: "Copy email", text: profile.email });
    }
  }
  if (!lines.length && !hits.length && !actions.length) return null;
  return { text: lines.join(" "), hits, actions, ...(hired ? { mood: "party" as const, egg: "hire" as const } : {}) };
}

/** A few questions to try, shown when the palette opens. */
export const EXAMPLES = ["Has he built LLM agents?", "Android experience?", "Which databases has he used?", "What can I install?", "How do I contact him?", "Tell me a joke"];
