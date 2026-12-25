import type { ArchEdge, ArchNode, ArchStep } from "./types";

/*
 * Dockup's documentation, shown at /shipyard/dockup/docs. The page lays it out; the words, numbers and
 * tables live here. Update RELEASE and MODIFIED when Dockup ships a new version.
 */
export const RELEASE = { version: "v5.3", date: "19 December 2026", notes: "https://github.com/RamizMohammad/Dockup/blob/main/docs/release-notes/v5.3.md" };
export const PUBLISHED = "2026-12-25";
export const MODIFIED = "2026-12-25";

export const SECTIONS = [
  { id: "why", label: "Why I built it" },
  { id: "how", label: "How it works" },
  { id: "deploy", label: "What one deploy does" },
  { id: "start", label: "Quick start" },
  { id: "screens", label: "Screens" },
  { id: "features", label: "Features" },
  { id: "config", label: "Configuration" },
  { id: "security", label: "Security" },
  { id: "balancer", label: "Load balancer" },
  { id: "move", label: "Backup and move" },
  { id: "performance", label: "Performance" },
  { id: "limits", label: "Limits" },
];

export const FIGURES = [
  ["10.7 MB", "hub memory, idle"],
  ["10.4 MB", "agent memory, idle"],
  ["9.7 MB", "single Go binary"],
  ["0", "open ports on agent servers"],
] as const;

export const WHY = [
  ["Your Compose file is the pipeline", "No Kubernetes and no new file format. Point Dockup at a repository or a folder and it runs what is already there."],
  ["One small binary, one image", "The same image runs as the hub or as an agent, on amd64 and arm64. There is no database server: state is a JSON file."],
  ["Agents dial out", "Other servers open one outbound HTTPS connection to the hub, so they need no open ports, VPN or SSH access."],
  ["Jenkins-style jobs without the weight", "Build history, parameters, triggers, credentials, roles and an audit log, in a clean web UI."],
] as const;

export const ARCHITECTURE: { nodes: ArchNode[]; edges: ArchEdge[]; steps: ArchStep[]; caption: string } = {
  caption: "Servers A and B open the connection to the hub themselves, so nothing has to reach in to them.",
  nodes: [
    { id: "git", label: "Git host", detail: "Sends a signed webhook", layer: "api", x: 0, y: 0 },
    { id: "you", label: "You", detail: "Web UI or API token", layer: "interface", x: 0, y: 1 },
    { id: "a", label: "Server A", detail: "Agent, dials out over HTTPS", layer: "infra", x: 0, y: 2 },
    { id: "b", label: "Server B", detail: "Agent, behind NAT is fine", layer: "infra", x: 0, y: 3 },
    { id: "hub", label: "Dockup hub", detail: "Queue, schedules, roles, logs", layer: "api", x: 1.25, y: 1.5 },
    { id: "run", label: "Runner", detail: "Deploys on the hub’s server", layer: "infra", x: 2.5, y: 0.5 },
    { id: "state", label: "State", detail: "JSON + encrypted secrets", layer: "data", x: 2.5, y: 1.5 },
    { id: "alerts", label: "Alerts", detail: "Slack, Telegram, email", layer: "interface", x: 2.5, y: 2.5 },
  ],
  edges: [
    { from: "git", to: "hub" },
    { from: "you", to: "hub" },
    { from: "a", to: "hub" },
    { from: "b", to: "hub" },
    { from: "hub", to: "run" },
    { from: "hub", to: "state" },
    { from: "hub", to: "alerts" },
  ],
  steps: [
    { from: "git", to: "hub", text: "You push to Git, and the Git host sends the hub a signed webhook." },
    { from: "hub", to: "state", text: "The hub queues the build and saves it. Secrets stay encrypted." },
    { from: "hub", to: "run", text: "If the project lives on the hub’s own server, the hub runs docker compose itself." },
    { from: "a", to: "hub", text: "If it lives on another server, that server’s agent takes the job over the connection it opened." },
    { from: "b", to: "hub", text: "The same goes for a server at home behind NAT. It needs no open ports." },
    { from: "you", to: "hub", text: "You watch the logs live, and can roll back if a deploy goes wrong." },
    { from: "hub", to: "alerts", text: "When it’s done, your team hears about it." },
  ],
};

export const STAGES = [
  ["Checkout", "Clone or fetch the branch, or use the folder on disk."],
  ["Prepare", "Write env files, copy required files and fill in parameters."],
  ["Pre-deploy", "Your optional shell commands."],
  ["Pull and build", "With or without cache."],
  ["Compose up", "docker compose up -d, with your profiles."],
  ["Health check", "Calls your URL until it answers below 400. Waits 60 seconds by default."],
  ["Post-deploy", "Your optional shell commands."],
] as const;

export const SHOTS = [
  { file: "dash-top", title: "Dashboard", text: "The get-started checklist, live numbers, drafts and every project at a glance." },
  { file: "projects-board", title: "Projects as a board", text: "Sections filled by last deploy. Drag cards between columns." },
  { file: "build-live-done", title: "Live console", text: "Pipeline stages on top, the full build log folded by stage below." },
  { file: "proj-stages", title: "Stage view", text: "Time per stage for the last deploys. The failed health check stands out." },
  { file: "dark-servers", title: "Servers, in dark mode", text: "Every agent with its OS, Docker and agent version, and the auto-update switch." },
  { file: "token-docker", title: "Add a server", text: "A token and a ready command for Docker, Compose, apt or a binary." },
  { file: "edit-alerts", title: "Retention and alerts", text: "Telegram, Discord, Slack, email or a JSON webhook, per project." },
  { file: "account-secure", title: "Account and security", text: "Password, authenticator app, passkeys and active sessions." },
  { file: "dark-project", title: "Project page, in dark mode", text: "Status cards and stage view for one stack." },
  { file: "signin-light", title: "Sign-in", text: "GitHub, Google, passkey or password." },
];

/** tag: "new" arrived between 17 and 22 December 2026; "preview" is still being tried out. */
export type Feature = { name: string; text: string; tag?: "new" | "preview"; href?: string };
export const FEATURES: { group: string; tone: string; items: Feature[] }[] = [
  {
    group: "Deploy",
    tone: "bg-lime",
    items: [
      { name: "Projects from Git or a folder", text: "A Compose stack on one server, from a repository, branch and compose file, or an absolute path on the server." },
      { name: "GitHub App in one click", text: "Dockup creates your own private GitHub App. Each build gets a one-hour, read-only token for just that repository, and agents never see the app key." },
      { name: "Triggers", text: "Manual, signed webhooks (GitHub, Gitea and GitLab), cron schedules, and Git polling that only deploys when the branch changed." },
      { name: "Build with or without cache", text: "A default per project, plus a one-off build without cache from the Deploy menu, on agents too.", tag: "new" },
      { name: "Checkout folders with no extra volumes", text: "A deploy runs in a short-lived helper container that mounts the project folder at the same path.", tag: "new" },
      { name: "Parameters, env and required files", text: "Parameters with defaults and choices, an encrypted env table, and server files such as keys and certificates copied into place before each deploy." },
      { name: "Rollback and cancel", text: "Redeploy any earlier successful commit. Cancel stops the whole process group, on the hub or on an agent." },
      { name: "Drafts for new projects", text: "A half-filled project is saved as a private draft, so leaving the page loses nothing.", tag: "new" },
    ],
  },
  {
    group: "Watch and operate",
    tone: "bg-sun",
    items: [
      { name: "Live console", text: "Streaming logs folded by stage, with timestamps, a filter, jump to error and download. Secrets are masked, including their URL-encoded and base64 forms." },
      { name: "Stage view and history", text: "Stage times for recent deploys, numbered builds, a pass-rate sparkline and retention per project (50 builds by default)." },
      { name: "Projects in sections", text: "Active, Every few months and Rarely updated to start, filled by last deploy. Rename, reorder and drag, as rows or as a board.", tag: "new" },
      { name: "Custom project logos", text: "Upload a PNG, JPEG, GIF, WebP or SVG up to 512 KB. It shows on cards, the project page, search and builds.", tag: "new" },
      { name: "Agents that update themselves", text: "With Auto-update on, the hub updates older agents while they are idle, never downgrades, and puts the old container back if the new one fails to start.", tag: "new" },
      { name: "Alerts", text: "Telegram, Discord, Slack, email and JSON webhooks. Keys are saved once and picked per project. Messages carry the commit, author, duration and the commits since the last deploy.", tag: "new" },
      { name: "Load balancer and autoscale", text: "Run one service as up to three copies behind Caddy, scaled on CPU.", tag: "preview", href: "#balancer" },
      { name: "Backup and move", text: "One encrypted file moves a hub or an agent to a new server.", tag: "new", href: "#move" },
    ],
  },
  {
    group: "Team and sign-in",
    tone: "bg-violet",
    items: [
      { name: "Accounts and SSO", text: "Local accounts, or sign in with GitHub, Google or any OIDC provider such as Keycloak, Authentik, Okta or Entra. Invite by email, or allow sign-up for listed domains." },
      { name: "Roles and audit", text: "Admin, operator and viewer. The audit log records who did what and when, with search and CSV export." },
      { name: "Passkeys and authenticator apps", text: "Sign in with a fingerprint, face or device PIN. Authenticator codes come with ten one-time recovery codes.", tag: "new" },
      { name: "Idle sign-out by role", text: "Admins after an hour, operators after 30 minutes and viewers after 15, with a warning two minutes before.", tag: "new" },
      { name: "API tokens", text: "Expiring bearer tokens for scripts and other CI systems." },
    ],
  },
  {
    group: "Easy to start",
    tone: "bg-pink",
    items: [
      { name: "Guided first run", text: "A one-time setup code protects the first admin. A four-step guide checks Docker, Compose and HTTPS, connects a server, creates a project and runs the first deploy live." },
      { name: "Add a server in one paste", text: "Servers, then Add server, gives you a token and ready commands, then waits for the agent to connect." },
      { name: "A quick interface", text: "Light and dark themes, a Ctrl-K command palette and layouts that work on a phone.", tag: "new" },
      { name: "Install your way", text: "Docker Compose for the hub and agents, .deb packages for Debian and Ubuntu, or go build from source." },
    ],
  },
];

export const ENV = [
  ["DOCKUP_ADDR", ":8100 (Docker), :8080 (.deb)", "The address it listens on."],
  ["DOCKUP_DATA", "/var/lib/dockup", "State, logs, checkouts and the encryption key."],
  ["DOCKUP_URL", "from the request", "The public URL. Needed for the GitHub App, SSO, passkeys and links in alerts."],
  ["DOCKUP_TRUST_PROXY", "off", "Set to 1 behind a TLS reverse proxy that sets X-Forwarded headers."],
  ["DOCKUP_SECRET_KEY", "generated", "Derive the encryption key from this value instead of the secret.key file."],
  ["DOCKUP_ALLOW_INSECURE", "off", "Allow http:// and git:// repositories and plain-HTTP agents. For closed networks only."],
  ["DOCKUP_HOST_ROOT", "/host", "Where the host’s files are mounted read-only, so env files anywhere can be read."],
  ["DOCKUP_ADMIN_USER / _PASSWORD", "none", "Create the first admin from config instead of the setup code."],
  ["DOCKUP_ADMIN_EMAIL / _PROVIDER", "none", "Invite an SSO admin, optionally limited to github, google or oidc."],
  ["DOCKUP_GITHUB_CLIENT_ID / _SECRET", "none", "Sign in with GitHub through a classic OAuth app. Not needed with the GitHub App."],
  ["DOCKUP_GOOGLE_CLIENT_ID / _SECRET", "none", "Sign in with Google."],
  ["DOCKUP_OIDC_ISSUER / _CLIENT_ID / _CLIENT_SECRET / _NAME", "none", "Any OIDC provider."],
  ["DOCKUP_IDLE_ADMIN / _OPERATOR / _VIEWER", "60 / 30 / 15", "Minutes without activity before sign-out, per role."],
  ["DOCKUP_RESET_2FA", "none", "A login or email whose authenticator and passkeys are removed at start. Take it out again after use."],
  ["DOCKUP_LB_IMAGE", "caddy:2-alpine", "The image used for the load balancer."],
  ["DOCKUP_HUB / DOCKUP_TOKEN", "none", "Agent mode: the hub’s address and the server’s token."],
] as const;

export const SECURITY = [
  ["Encrypted secrets", "Git tokens, SSH keys, env values, alert keys and the GitHub App key are sealed with AES-256-GCM and never sent back to the browser."],
  ["Strong sign-in", "PBKDF2-SHA256 passwords with 210,000 rounds, passkeys, authenticator codes, and rate limits per address and per account."],
  ["Safe sessions", "HttpOnly, SameSite cookies, a required header against cross-site requests, and idle sign-out by role."],
  ["Clean builds", "Builds never inherit Dockup’s own secrets, decrypted env files are deleted afterwards, and parameters that steer the shell, Git or Docker are refused."],
  ["Only known commits", "Rollbacks accept only commits the project already deployed successfully, so an operator can’t ship an arbitrary branch."],
  ["Encrypted transport", "Code is fetched only over HTTPS or SSH, unsigned GitHub deliveries are refused, and agents reach the hub only over HTTPS."],
  ["Least privilege", "Only admins edit projects or see hook commands, env paths and webhook secrets."],
  ["An audit trail", "Who did what and when, with the IP address, search and CSV export."],
  ["Your key, your job", "Back up secret.key, or DOCKUP_SECRET_KEY, with your data. A damaged key stops the hub instead of being silently replaced."],
] as const;

export const SCALING = [
  ["Add a copy", "CPU at or above 70% for 30 seconds"],
  ["Remove a copy", "CPU at or below 20% for 5 minutes"],
  ["Copies", "1 to 3, one step at a time"],
  ["Cooldown", "1 minute after any change"],
] as const;

export const BACKUP = [
  ["Settings, instance key, project icons, load balancer state", "Always"],
  ["The hub’s DOCKUP_* settings, returned as a ready dockup.env", "Always"],
  ["Build history and audit log", "On by default"],
  ["Env files, required files and Compose folders from every server", "On by default"],
  ["Build console logs", "Off by default"],
  ["Sessions, checkouts, your apps’ volumes and databases", "Never"],
] as const;

export const MOVE = [
  ["Press Move this hub on the old hub.", "Scheduled and webhook builds stop there, so two hubs never deploy at once."],
  ["Make a backup", "with server files turned on."],
  ["Restore from backup", "on the new hub’s first screen, with the setup code, the file and your passphrase."],
  ["Point agents to the new hub.", "The old hub checks that the new one is the restored copy, then every agent saves the new address and reconnects."],
  ["Finish the move", "on the new hub. It shows which agents are back and which files are missing, redeploys, and turns builds back on."],
] as const;

/** Megabytes. Dockup's are measured; the rest are each project's stated minimum, from its install docs. */
export const MEMORY = [
  { name: "Dockup hub", note: "measured", mb: 10.7, mine: true },
  { name: "Dockup agent", note: "measured", mb: 10.4, mine: true },
  { name: "Woodpecker CI", note: "server, stated", mb: 200, href: "https://woodpecker-ci.org/docs/administration/deployment/overview" },
  { name: "Jenkins", note: "stated minimum", mb: 256, href: "https://www.jenkins.io/doc/book/installing/linux/" },
  { name: "CapRover", note: "stated minimum", mb: 1024, href: "https://caprover.com/docs/get-started.html" },
  { name: "Dokku", note: "stated minimum", mb: 1024, href: "https://dokku.com/docs" },
  { name: "Coolify", note: "stated minimum", mb: 2048, href: "https://coolify.io/docs/get-started/installation" },
  { name: "Dokploy", note: "stated minimum", mb: 2048, href: "https://docs.dokploy.com/docs/core/installation" },
];

export const HISTORY = [
  ["1,000", "1.2 MB", "19.1 MB", "22.8 MB"],
  ["20,000", "23.2 MB", "157 to 193 MB", "224 to 250 MB"],
  ["50,000", "58.0 MB", "474 MB", "583 MB"],
] as const;

export const LIMITS = [
  ["Build history lives in one file", "Next: move finished builds and the audit log into files per project, so memory stays near the idle figure at any history size."],
  ["One server per project", "A stack deploys to one server, and the load balancer runs its copies on that server only."],
  ["The newest features need real-world use", "The load balancer has not been tried at scale, and backup and move has not yet been run end to end on real servers."],
  ["JSON state, not SQL", "Good for tens of servers and thousands of builds. A SQL backend is the step after that."],
] as const;

export const CODE = {
  hub: `git clone https://github.com/RamizMohammad/dockup.git && cd dockup
docker compose up -d        # http://localhost:8100
docker logs dockup          # prints the one-time setup code`,
  agent: `DOCKUP_HUB=https://deploy.example.com \\
DOCKUP_TOKEN=dks_xxx \\
docker compose -f docker-compose.agent.yml up -d`,
  compose: `services:
  dockup:
    image: ramizmohammad/dockup:latest
    container_name: dockup
    restart: unless-stopped
    ports: ["8100:8100"]
    environment:
      DOCKUP_DATA: /var/lib/dockup
      # DOCKUP_URL: https://deploy.example.com
      # DOCKUP_TRUST_PROXY: "1"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
      - /var/lib/dockup:/var/lib/dockup   # same path inside and out
      - /opt/stacks:/opt/stacks           # your compose projects
      - /:/host:ro                        # read env files anywhere`,
  update: `docker compose pull && docker compose up -d
docker compose -f docker-compose.agent.yml pull && docker compose -f docker-compose.agent.yml up -d`,
};
