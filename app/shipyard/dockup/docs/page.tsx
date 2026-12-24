import Image from "next/image";
import Link from "next/link";
import ArchitectureDiagram from "@/components/ArchitectureDiagram";
import Gallery from "@/components/docs/Gallery";
import { A, C, Code, H2, List, Note, P, Table } from "@/components/guides/parts";
import { ARCHITECTURE, BACKUP, CODE, ENV, FEATURES, FIGURES, HISTORY, LIMITS, MEMORY, MODIFIED, MOVE, PUBLISHED, RELEASE, SCALING, SECTIONS, SECURITY, SHOTS, STAGES, WHY } from "@/content/dockup-docs";
import { articleLd, breadcrumbLd, JsonLd, pageMeta } from "@/lib/seo";

const PATH = "/shipyard/dockup/docs";
const REPO = "https://github.com/RamizMohammad/Dockup";
const title = "Dockup documentation";
const description = "How to install and run Dockup, self-hosted push-to-deploy for Docker Compose: quick start, agents, configuration, security, load balancing, backup and limits.";

export const metadata = pageMeta({ title, description, path: PATH, type: "article", published: PUBLISHED, modified: MODIFIED });

const H3 = ({ children }: { children: React.ReactNode }) => <h3 className="t-h2 pt-2 !text-[22px]">{children}</h3>;
const Tag = ({ kind }: { kind: "new" | "preview" }) => <span className={`t-micro ml-2 inline-block font-sans rounded-full border-[1.5px] border-ink px-2 py-0.5 align-[2px] ${kind === "new" ? "bg-lime" : "bg-card"}`}>{kind}</span>;

/** A numbered step: a short line in bold, then what happens. */
const Steps = ({ items }: { items: React.ReactNode[] }) => (
  <ol className="grid gap-4">
    {items.map((t, i) => (
      <li key={i} className="flex gap-4 text-[17px] leading-[1.55]">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-[1.5px] border-ink bg-card font-display text-[14px]">{i + 1}</span>
        <span className="min-w-0">{t}</span>
      </li>
    ))}
  </ol>
);

/** Titled facts, two or three to a row, each under an ink rule. */
const Facts = ({ items, cols = "sm:grid-cols-2" }: { items: readonly (readonly [string, string])[]; cols?: string }) => (
  <dl className={`grid gap-x-8 gap-y-6 ${cols}`}>
    {items.map(([t, d]) => (
      <div key={t} className="grid content-start gap-1.5 border-t-[1.5px] border-ink pt-3">
        <dt className="text-[17px] font-semibold leading-snug">{t}</dt>
        <dd className="text-[15.5px] leading-[1.55]">{d}</dd>
      </div>
    ))}
  </dl>
);

const TOP = Math.max(...MEMORY.map((m) => m.mb));

export default function DockupDocs() {
  return (
    <main id="main" className="edge pb-24 pt-[var(--nav-h)]">
      <JsonLd
        data={[
          articleLd({ title, description, path: PATH, published: PUBLISHED, modified: MODIFIED, about: ["Dockup", "Docker Compose", "Continuous deployment", "Self-hosting"] }),
          breadcrumbLd(["Shipyard", "/shipyard"], ["Dockup", "/shipyard/dockup"], ["Documentation", PATH]),
        ]}
      />
      <article>
        <header className="grid gap-8 pb-14 pt-16">
          <Link href="/shipyard/dockup" className="t-label muted link-quiet w-fit">
            ~/shipyard/dockup
          </Link>
          <div className="grid gap-10 rounded-[32px] border-[1.5px] border-ink bg-mint p-6 md:p-10 lg:p-14">
            <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-center md:gap-10">
              <Image src="/images/dockup/dockhand.svg" alt="Dockhand, the Dockup mascot" width={176} height={176} priority unoptimized className="h-28 w-28 rounded-full border-[1.5px] border-[#121016] md:h-44 md:w-44" />
              <div className="grid gap-5">
                <h1 className="grid gap-4">
                  <span className="t-display !text-[clamp(48px,7.6vw,124px)]">Dockup docs</span>
                  <span className="voice max-w-[34ch]">Push-to-deploy for Docker Compose, on your own servers</span>
                </h1>
                <div className="flex flex-wrap gap-3">
                  <a href="#start" className="btn-pill">
                    Quick start
                  </a>
                  <a href={REPO} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                    GitHub ↗
                  </a>
                  <a href="https://hub.docker.com/r/ramizmohammad/dockup" target="_blank" rel="noopener noreferrer" className="btn-ghost">
                    Docker Hub ↗
                  </a>
                </div>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-6 lg:grid-cols-4">
              {FIGURES.map(([n, l]) => (
                <div key={l} className="flex flex-col-reverse justify-end gap-1 border-t-[1.5px] border-[#121016] pt-3">
                  <dt className="text-[15px] font-medium">{l}</dt>
                  <dd className="font-display text-[clamp(32px,3.6vw,52px)] leading-none">{n}</dd>
                </div>
              ))}
            </dl>
          </div>
        </header>

        <div className="grid gap-12 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
          <nav aria-label="On this page" className="lg:sticky lg:top-[calc(var(--nav-h)+24px)] lg:self-start">
            <p className="t-label muted pb-3">On this page</p>
            <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {SECTIONS.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="link-quiet text-[15px] leading-snug">
                    {s.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="grid min-w-0 gap-6 [&>p]:max-w-[72ch] [&>ul]:max-w-[76ch] [&>ol]:max-w-[76ch]">
            <P>
              Push to GitHub, and Dockup builds your stack, runs it with <C>docker compose</C>, checks that it is healthy and keeps every earlier version one click away. One small hub does the planning, and a tiny agent runs on each of your other servers. It is written in Go and MIT licensed.
            </P>
            <Image src="/images/dockup/proj-overview.webp" alt="A Dockup project page: the last successful build, stack health of 80 percent, average deploy time, and a stage view of the last five deploys" width={1600} height={1000} sizes="(min-width: 1024px) 70vw, 92vw" priority className="h-auto w-full rounded-[18px] border-[1.5px] border-ink" />

            <H2 id="why">Why I built it</H2>
            <P>
              My server has 4 GB of RAM and runs about 15 other services. Jenkins sat around 1 GB doing nothing, and the other tools I tried used 400 to 600 MB while idle. So I built my own.
            </P>
            <P>
              Dockup is for people without a DevOps team: open-source developers, freelancers and small teams who already describe their apps in a <C>docker-compose.yml</C> and want push-to-deploy, logs, rollback and alerts without running a platform to get them.
            </P>
            <Facts items={WHY} />

            <H2 id="how">How it works</H2>
            <P>The hub serves the web UI and API, queues builds and deploys to its own server. Every other server runs an agent, which opens one connection to the hub, receives jobs over it and streams logs back.</P>
            <ArchitectureDiagram name="Dockup" {...ARCHITECTURE} />
            <P>
              An agent reconnects by itself if the link drops, and has three minutes to come back before its builds count as lost. Agents only talk to their hub over HTTPS, localhost or a Tailscale address, unless you allow plain HTTP on a closed network.
            </P>

            <H2 id="deploy">What one deploy does</H2>
            <ol className="!max-w-none grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {STAGES.map(([name, text], i) => (
                <li key={name} className={`grid content-start gap-2 rounded-[18px] border-[1.5px] border-ink p-4 ${name === "Compose up" ? "bg-mint" : "bg-card"}`}>
                  <span className="t-micro">Stage {i + 1}</span>
                  <span className="t-h2 !text-[22px]">{name}</span>
                  <span className="text-[14.5px] leading-snug">{text}</span>
                </li>
              ))}
              <li className="grid content-start gap-2 rounded-[18px] border-[1.5px] border-ink bg-pink p-4">
                <span className="t-micro">If one fails</span>
                <span className="t-h2 !text-[22px]">Roll back to #N</span>
                <span className="text-[14.5px] leading-snug">One click redeploys the last commit that worked.</span>
              </li>
            </ol>
            <P>
              Each stage streams into the live console. A project runs one build at a time, and repeated webhook or schedule triggers fold into one waiting deploy.
            </P>

            <H2 id="start">Quick start</H2>
            <P>
              You need a Linux server (amd64 or arm64) with Docker Engine and the Compose plugin. Docker Desktop on macOS and Windows works too. You only need a public HTTPS address for the GitHub App, single sign-on and webhooks.
            </P>
            <Steps
              items={[
                <>
                  <strong>Start the hub.</strong> It listens on port 8100 and prints a one-time setup code.
                </>,
                <>
                  <strong>
                    Open <C>http://&lt;server&gt;:8100</C>.
                  </strong>{" "}
                  Enter the setup code, create the admin account and follow the guide.
                </>,
                <>
                  <strong>Add another server, if you have one.</strong> Servers, then Add server, gives you a token. Run the agent there and it shows online within seconds.
                </>,
                <>
                  <strong>Put TLS in front for real use.</strong> Caddy, nginx or Traefik, with <C>DOCKUP_URL</C> and <C>DOCKUP_TRUST_PROXY=1</C> set.
                </>,
              ]}
            />
            <Code label="Hub" code={CODE.hub} />
            <Code label="Agent, on another server" code={CODE.agent} />
            <Code label="docker-compose.yml (hub, trimmed)" code={CODE.compose} />
            <P>The data and stacks folders use the same path inside and outside the container, because Compose resolves relative paths on the host.</P>
            <H3>Updating</H3>
            <P>
              The latest release is <A href={RELEASE.notes}>{RELEASE.version}</A>, from {RELEASE.date}. Use the same version on the hub and its agents. Agents older than v5.3 need one manual update, and after that the hub can update them.
            </P>
            <Code label="Hub, then each agent" code={CODE.update} />

            <H2 id="screens">Screens</H2>
            <P>Taken from a local hub filled with sample projects.</P>
            <Gallery shots={SHOTS.map((s) => ({ src: `/images/dockup/${s.file}.webp`, title: s.title, text: s.text }))} width={1600} height={1000} />

            <H2 id="features">Features</H2>
            <P>
              Everything here is on the <C>main</C> branch. Items marked new arrived between 17 and 22 December 2026, so some of them come after {RELEASE.version}.
            </P>
            <div className="grid gap-5 xl:grid-cols-2">
              {FEATURES.map((g) => (
                <section key={g.group} className="overflow-hidden rounded-[24px] border-[1.5px] border-ink bg-card">
                  <h3 className={`t-h2 border-b-[1.5px] border-ink px-5 py-4 ${g.tone}`}>{g.group}</h3>
                  <dl className="grid px-5">
                    {g.items.map((f, i) => (
                      <div key={f.name} className={`grid gap-1 py-4 ${i ? "dash-t" : ""}`}>
                        <dt className="text-[16px] font-semibold leading-snug">
                          {f.href ? (
                            <a href={f.href} className="link">
                              {f.name}
                            </a>
                          ) : (
                            f.name
                          )}
                          {f.tag && <Tag kind={f.tag} />}
                        </dt>
                        <dd className="text-[15px] leading-[1.5]">{f.text}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </div>

            <H2 id="config">Configuration</H2>
            <P>
              Set these under <C>environment:</C> in the compose file, or in <C>/etc/dockup/dockup.env</C> with the .deb package. Older <C>DEPLOYHUB_*</C> names still work.
            </P>
            <Table caption="Environment variables" head={["Variable", "Default", "What it does"]} rows={ENV.map(([k, d, w]) => [<code key={k} className="font-mono text-[13px] [overflow-wrap:anywhere]">{k}</code>, d, w])} />

            <H2 id="security">Security</H2>
            <Note>
              <strong>Access to Dockup is root on your servers.</strong> It drives each machine&rsquo;s Docker, so treat an admin account like a root password: use HTTPS, and turn on passkeys or an authenticator app.
            </Note>
            <P>The defaults are built around that risk.</P>
            <Facts items={SECURITY} cols="sm:grid-cols-2 xl:grid-cols-3" />

            <H2 id="balancer">
              Load balancer and autoscale <Tag kind="preview" />
            </H2>
            <P>
              Turn it on for a project in its Load balancer tab, then name one Compose service, its container port and a host port. Dockup starts a small Caddy container on the stack&rsquo;s network, which spreads requests to the least busy copy and skips one that returns errors.
            </P>
            <Table caption="Scaling rules, checked every 15 seconds" head={["Rule", "When"]} rows={SCALING.map((r) => [...r])} />
            <P>
              Each deploy creates every copy with the same image and settings, then keeps one running. That makes scaling up quick, because a ready copy only has to start. Scaling pauses while any job of the project runs.
            </P>
            <Image src="/images/dockup/proj-balancer.webp" alt="The Load balancer tab with three copies of the api service serving, the settings form and the scaling rules" width={1600} height={1000} sizes="(min-width: 1024px) 70vw, 92vw" className="h-auto w-full rounded-[18px] border-[1.5px] border-ink" />
            <P>
              Dockup refuses a service that publishes a host port, sets <C>container_name</C> or uses host networking, because its copies would clash. Keep sessions and uploads in a database, Redis or a shared volume. It is off by default and hasn&rsquo;t been tried at scale.
            </P>

            <H2 id="move">Backup and move</H2>
            <P>
              A backup is one file, encrypted with AES-256-GCM using a key made from your passphrase. Restore it on a fresh hub, and it carries on with the same projects, servers, credentials, users, passkeys and settings.
            </P>
            <Table caption="What a backup holds" head={["Part", "In the backup"]} rows={BACKUP.map((r) => [...r])} />
            <P>
              Make one under System Settings, then Backup and move, or run <C>dockup backup</C> in the shell while the hub is running.
            </P>
            <H3>Moving a hub</H3>
            <Steps
              items={MOVE.map(([t, d]) => (
                <span key={t}>
                  <strong>{t}</strong> {d}
                </span>
              ))}
            />
            <P>
              Moving one agent works the same way from its server menu. Backup and move is on <C>main</C> and arrives in the next release. It hasn&rsquo;t been run end to end on real servers yet, so keep the old machine until you have checked the new one.
            </P>

            <H2 id="performance">Performance</H2>
            <P>
              The hub uses 10.7 MB of memory when idle and 16.2 MB after 3,000 UI and API requests. These figures were measured on v4.2, and they are Dockup&rsquo;s own process, not Docker or the apps it deploys. The image is 64.6 MB compressed, and 92% of that is the Docker CLI it is built on.
            </P>
            <figure className="grid gap-4">
              <ul className="grid gap-3" aria-label="Memory, Dockup against the stated minimum of similar tools">
                {MEMORY.map((m) => (
                  <li key={m.name} className="grid gap-1 sm:grid-cols-[190px_1fr] sm:items-center sm:gap-5">
                    <span className="text-[15px] font-semibold leading-tight">
                      {m.href ? (
                        <a href={m.href} target="_blank" rel="noopener noreferrer" className="link">
                          {m.name}
                        </a>
                      ) : (
                        m.name
                      )}{" "}
                      <span className="muted block text-[13px] font-normal">{m.note}</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <span aria-hidden="true" className={`h-7 min-w-[6px] rounded-[8px] border-[1.5px] border-ink ${m.mine ? "bg-pink" : "bg-card"}`} style={{ width: `calc((100% - 76px) * ${(m.mb / TOP).toFixed(4)})` }} />
                      <span className="whitespace-nowrap text-[15px] font-semibold">{m.mb >= 1024 ? `${m.mb / 1024} GB` : `${m.mb} MB`}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <figcaption className="muted max-w-[72ch] text-[14px] leading-snug">
                This isn&rsquo;t a like-for-like test. Dockup&rsquo;s figures are measured, while the others are the minimum each project asks for, which includes its own database, proxy and headroom.
              </figcaption>
            </figure>
            <H3>Where memory grows</H3>
            <P>
              Every build record lives in one <C>state.json</C> that the hub keeps in memory. At the default of 50 builds per project it stays small. Very long histories make it grow:
            </P>
            <Table caption="Memory by number of builds kept" head={["Builds kept", "state.json", "Memory after start", "Peak"]} rows={HISTORY.map((r) => [...r])} />

            <H2 id="limits">Limits</H2>
            <P>Where Dockup stops today, and what I plan to do about it.</P>
            <List
              items={LIMITS.map(([t, d]) => (
                <span key={t}>
                  <strong>{t}.</strong> {d}
                </span>
              ))}
            />
            <P>
              The architecture, authentication, GitHub App and API have their own pages in the <A href={`${REPO}/tree/main/docs`}>docs folder on GitHub</A>. Found a problem? <A href={`${REPO}/issues`}>Open an issue</A>.
            </P>

            <Link href="/shipyard/dockup" className="group mt-10 grid gap-3 rounded-[24px] border-[1.5px] border-ink bg-mint p-6 md:p-8">
              <span className="t-label">In the Shipyard</span>
              <span className="t-h1 !text-[clamp(36px,4vw,56px)]">Dockup</span>
              <span className="voice-sm">Free, open source and self-hosted.</span>
              <span className="t-label group-hover:underline">See the app page →</span>
            </Link>
          </div>
        </div>
      </article>
    </main>
  );
}
