/*
 * The words search engines and shared links show for each page.
 *
 * This lives in code, not in the database, because data.json is rewritten on every build. An app
 * without an entry still gets a page: it falls back to its tagline and about text.
 *
 * Titles get " — Mohammad Ramiz" added, so keep them near 43 characters. Say what the tool does in
 * the words someone would search for, and only what it really does.
 */

export type AppSeo = {
  title: string;
  description: string;
  /** The line under the name: the job it does, in plain words. */
  heading: string;
  /** Replaces the listing's "about" on the app's own page. */
  about: string[];
  /** Replaces the listing's feature list on that page. */
  features?: string[];
  /** What it can't do, or when something else is the better pick. */
  limits: string[];
  /** Path of its documentation on this site. */
  docs?: string;
  /** Slug of a guide that goes with it. */
  guide?: string;
  related?: string[];
};

export const appSeo: Record<string, AppSeo> = {
  snapy: {
    title: "Snapy: Android backup to PC without root",
    description: "Back up apps, app permissions, settings, SMS and files from a stock Android phone to a Windows PC over USB, then restore them after a reset. Free, no root.",
    heading: "Back up an Android phone to your PC, without root",
    about: [
      "Snapy copies what Android lets a computer read over ADB: your installed apps with their exact versions, every permission you granted, system settings, default apps, battery exemptions, and all the files on internal storage. SMS, call log and calendar usually come across too. After a reset it puts those back.",
      "It also looks at the apps you actually have and writes a checklist of the ones you must export by hand before you wipe the phone: authenticators first, then Signal and WhatsApp, then banking and UPI apps.",
    ],
    features: ["Apps, permissions, settings, SMS and files, saved and restored over ADB", "Works on stock, unrooted phones", "A Windows app and a scriptable command line"],
    limits: [
      "It can't copy private app data such as logins and chat databases. Nothing can over ADB on a modern phone without root. Snapy can ask Google's own cloud backup to run instead.",
      "It saves Wi-Fi network names, not the passwords. Those need root.",
      "Some phone makers block parts of ADB. Run the doctor command first to see what yours allows.",
    ],
    guide: "back-up-android-phone-to-pc-without-root",
    related: ["bakup", "backup-engine"],
  },
  bakup: {
    title: "bakup: self-hosted, Git-like backup tool",
    description: "Commit snapshots of any folder offline and push them to your own server when you're online. Deduplicated, free, for Windows and Linux.",
    heading: "Self-hosted backup that works like Git",
    about: [
      "Turn any folder into a repository, commit snapshots while you're offline, and push them to your own server when you're back online. You can restore any earlier version on any machine.",
      "Files are stored by their SHA-256 hash, so the same file is kept once even when it appears in several repositories. The daily commands are the ones you already know: init, commit, push, log, clone and restore.",
    ],
    limits: [
      "A commit records metadata only. The file contents are uploaded when you push, so push regularly.",
      "The server speaks plain HTTP. Keep it on your home network or behind a VPN such as Tailscale or WireGuard.",
      "You need a machine with Docker to run the server.",
    ],
    related: ["bakup-server", "backup-engine", "snapy"],
  },
  "bakup-server": {
    title: "bakup server: self-hosted backup in Docker",
    description: "The Docker image your bakup clients push to: content-addressed storage that keeps every file once, token sign-in and a web dashboard. Free to self-host.",
    heading: "A deduplicating backup server you run in Docker",
    about: [
      "This is the server half of bakup. Clients commit snapshots offline and push them here when they're online. The server keeps each file once, by its SHA-256 hash, across every repository and every client, and shows them in a web dashboard.",
      "On first run it prints an access token in its logs. Save it: every client needs it to connect.",
    ],
    limits: [
      "It speaks plain HTTP, so don't expose it to the open internet. Keep it on your network or behind a VPN.",
      "It holds one copy of your data. Back up the server's volume somewhere else as well.",
    ],
    related: ["bakup", "dockup"],
  },
  linkium: {
    title: "Linkium: LAN file transfer for Windows",
    description: "Pair two devices on the same network and send files and messages between them, with no cable and no cloud drive. Free for Windows 10 and 11.",
    heading: "Send files between two devices on your network",
    about: [
      "Linkium pairs two devices and keeps a live WebSocket connection open between them, so you can move files and send messages without a cable or a cloud drive in the middle.",
    ],
    limits: ["Both devices must be on the same network.", "The desktop app is for Windows 10 and 11."],
    related: ["bakup", "backup-engine"],
  },
  "backup-engine": {
    title: "Backup Engine: folder backup for Windows",
    description: "Take compressed snapshots of the folders you pick. Every file is hashed, so each run only collects what changed. Free for Windows 10 and 11.",
    heading: "Compressed folder backups for Windows",
    about: [
      "Pick the folders that matter and Backup Engine writes compressed snapshots of them. It hashes every file, so each run only picks up what changed since the last one. The work happens on background threads and the window stays responsive.",
    ],
    limits: ["It runs on Windows 10 and 11.", "If you want to push backups to a server you own, or work from the command line, use bakup instead."],
    related: ["bakup", "snapy"],
  },
  secretshield: {
    title: "SecretShield: VS Code secret scanner",
    description: "Find API keys, tokens and unprotected .env files in your VS Code workspace, and block a push that carries them. Runs fully offline. Free.",
    heading: "Find leaked API keys in VS Code before you push",
    about: [
      "SecretShield scans your workspace for secrets on your own machine. Nothing is uploaded, no LLM is called, there is no telemetry, and every secret is masked in its output.",
      "It asks Git whether each file is tracked, ignored or already in history, because a key in an ignored file and a key in last month's commit are different problems. A pre-push hook checks outgoing commits and blocks the ones that carry restricted credentials.",
    ],
    limits: [
      "If a key was ever pushed, rotate it. Deleting it from the code doesn't take it out of Git history or out of anyone's clone.",
      "Any scanner that looks for patterns can miss an unusual secret. Treat a clean scan as a good sign, not as proof.",
    ],
    related: ["codeflow-mapper", "vscode-ray"],
  },
  "codeflow-mapper": {
    title: "CodeFlow Mapper: Python flowcharts in VS Code",
    description: "Turn a FastAPI, Flask, Django or Celery project into an interactive call graph inside VS Code, without running your code. Exports to Mermaid, SVG and PNG. Free.",
    heading: "See how a Python project runs, as a flowchart in VS Code",
    about: [
      "CodeFlow Mapper starts from your project's entry points (FastAPI routes, Flask blueprints, Django URLs, Celery tasks and plain scripts) and draws an interactive map of what calls what. It reads the code without importing or running it.",
      "It understands FastAPI best: routes, middleware and dependency injection are followed across files. Double-click a node to jump to its source, or export the map to PNG, SVG, Mermaid, JSON or Markdown.",
    ],
    limits: [
      "Reading code without running it can't settle every call, for example one picked at run time by name. Each edge is labelled with how sure the tool is.",
      "It maps Python projects only. The optional AI explanations are off by default.",
    ],
    related: ["leakyspanner", "secretshield", "fastreact"],
  },
  "vscode-ray": {
    title: "Ray Cluster: a Ray dashboard in VS Code",
    description: "Watch your Ray cluster's nodes, jobs, CPUs, GPUs and health from VS Code, read job logs and submit the open file as a job. Free extension.",
    heading: "Your Ray cluster's status, inside VS Code",
    about: [
      "Ray Cluster shows nodes, reserved CPUs and GPUs and running jobs in the status bar, and turns coloured when something needs attention. The sidebar lists every node and job, with logs and a stop button.",
      "Its health checks look for version mismatches, dead nodes, tasks that can't be scheduled, full CPUs and low memory. You can also submit the open Python file as a Ray job from the editor's run menu.",
    ],
    limits: ["VS Code must be able to reach the Ray dashboard's address.", "Submitting jobs and checking versions uses the Ray CLI, so that must be installed. The views don't need it."],
    related: ["codeflow-mapper", "secretshield"],
  },
  leakyspanner: {
    title: "LeakySpanner: find FastAPI memory leaks",
    description: "Add one line to a FastAPI app and see which endpoint keeps memory and which line allocated it. Free Python library, pip install leakyspanner.",
    heading: "Find a memory leak in a FastAPI app with one line",
    about: [
      "LeakySpanner watches a running FastAPI app. It samples the process's memory in the background, records how much each endpoint adds, and at the deeper levels uses tracemalloc to name the lines that allocated it. When you stop the app, it prints a summary.",
      "It has three levels. Basic tracks process memory and endpoints. Mid and deep also trace individual allocations.",
    ],
    features: ["One line to add: leakyspanner(app)", "Memory added per endpoint, and the lines that allocated it", "If LeakySpanner itself fails, your app keeps running"],
    limits: [
      "Tracing allocations is slow. In a test on an endpoint returning 500 items, basic added about 0.2 ms to a request, mid about 63 ms and deep about 84 ms. Use mid and deep on your machine or on staging, not in production.",
      "It shows memory that Python allocated. Memory held inside a C extension may not show up in the traces.",
    ],
    guide: "fastapi-memory-leak",
    related: ["fastreact", "codeflow-mapper"],
  },
  fastreact: {
    title: "FastReact: FastAPI and React, one command",
    description: "Scaffold a Vite React app inside a FastAPI or Flask project, run both dev servers with one command, and serve the build from Python. pip install fastreact.",
    heading: "Run FastAPI and React together with one command",
    about: [
      "fastreact create adds a Vite React app to your Python project with the proxy already set up. fastreact dev main:app --reload then starts the Python server and Vite together, so there is one terminal and no CORS setup.",
      "If you use the FastReact class as your app, a Python error opens in the browser as a readable traceback, and Python decides which pages the browser may load. Flask is supported with pip install fastreact[flask].",
    ],
    limits: [
      "FastAPI 0.138 and later can serve a built React app on its own with app.frontend(). If serving the build is all you need, use that.",
      "It doesn't render React on the server. If you need that, use a framework built for it, such as Next.js.",
    ],
    guide: "serve-react-from-fastapi",
    related: ["leakyspanner", "codeflow-mapper"],
  },
  chatdump: {
    title: "ChatDump: AI chat side panel for Chrome",
    description: "A side panel for Claude, ChatGPT and Gemini that shows the chat as clean Markdown to copy, summarises it and maps how it flowed. Free, for Chrome and Edge.",
    heading: "Copy any AI chat as clean Markdown",
    about: [
      "ChatDump opens a side panel beside Claude, ChatGPT or Gemini and shows the conversation as Markdown you can copy. It can also summarise the chat, map how it flowed and keep a history of your sessions.",
    ],
    limits: [
      "It isn't on the Chrome Web Store yet. You load it as an unpacked extension, with the steps on this page.",
      "Summaries use your own Gemini API key and send the conversation to Google. The Markdown view doesn't need a key.",
    ],
    related: ["secretshield", "codeflow-mapper"],
  },
  dockup: {
    title: "Dockup: self-hosted Docker Compose deploys",
    description: "Push to Git and Dockup builds and deploys your Docker Compose stack on your own servers, with live logs and rollback. No open ports on remote servers. Free.",
    heading: "Push-to-deploy for Docker Compose, on your own servers",
    about: [
      "Point Dockup at a Git repository or a folder on a server. Each push builds and deploys your stack, with live logs, one-click rollback, webhooks and schedules. Your existing docker-compose.yml is the pipeline: there is no new file format and no Kubernetes.",
      "The same image runs as the hub or as an agent. Agents connect out to the hub, so your other servers need no open inbound ports, which helps when a machine sits behind NAT or at home.",
    ],
    limits: [
      "If you want one-click databases and an app catalogue, Coolify and Dokploy cover more ground. Dockup only deploys Compose stacks.",
      "A project deploys to one server. The load balancer is a preview, and runs its copies on that server only.",
      "An admin account controls Docker on every connected server, so put HTTPS in front of the hub and back up its data folder.",
    ],
    docs: "/shipyard/dockup/docs",
    related: ["bakup-server"],
  },
};

/** Titles and descriptions for the case studies at /work/<slug>. The app pages own the "download" searches; these are about how each one was built. */
export const workSeo: Record<string, { title: string; description: string }> = {
  ramanujan: { title: "Ramanujan: a text-to-SQL agent in Teams", description: "Case study: an LLM agent that answers business questions in Microsoft Teams by writing governed BigQuery SQL, with a RAG glossary and row-level access." },
  bakup: { title: "How I built bakup, a Git-like backup", description: "Case study: an offline-first backup system with content-addressed storage, a command-line client for Windows and Linux, and a FastAPI server in Docker." },
  snapy: { title: "How I built Snapy, an ADB phone backup", description: "Case study: a snapshot and restore engine for stock Android phones that runs over ADB, with a Python CLI and a PySide6 desktop app." },
  buddycode: { title: "BuddyCode: a real-time collaborative editor", description: "Case study: several people edit the same file at once and see each other's cursors, over WebSocket with a Flask server and CodeMirror." },
  linkium: { title: "How I built Linkium, a LAN file transfer app", description: "Case study: a desktop app that pairs two devices and moves files and messages over a live WebSocket link." },
  "backup-engine": { title: "How I built Backup Engine for Windows", description: "Case study: a PyQt backup tool that hashes files to find what changed and writes compressed snapshots on background threads." },
  confess: { title: "Confess: an anonymous confessions app", description: "Confess is an Android app for sharing confessions, thoughts and experiences anonymously, with a live feed and reactions. How it's built, and where to get it." },
  "confess-web": { title: "Confess Web: the site for the Android app", description: "The website for Confess, the anonymous confessions app for Android: what it does and where to download it." },
  timefold: { title: "Time Fold: what happened on this day", description: "A web timeline of historical events that happened on today's date, year by year, built by Mohammad Ramiz." },
};
