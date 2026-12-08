# infra

Services that run on the VPS, one folder each (each with its own `docker-compose.yml`). Today that is
[`status-api`](status-api/README.md), the live feed behind `/infra`.

## How deploys work

The **Deploy infra** workflow (`.github/workflows/infra-deploy.yml`) runs on every push to
`Production_v2` that touches `infra/`. Pushes that only change the website never start it.

1. **Sync.** It copies `infra/` onto the `infra-deploy` branch, with this folder's contents at the
   root of that branch. Don't commit to `infra-deploy` by hand: each run overwrites it.
2. **Build.** It connects to the VPS over SSH, checks out that exact commit in the deploy folder
   (`/opt/portfolio-infra` by default) and runs [`deploy.sh`](deploy.sh), which rebuilds only the
   service folders that changed. A change to a file directly in `infra/`, like this README, rebuilds
   all of them.

`deploy.sh` waits for each container's health check to pass. If a service doesn't come up, the
run fails and prints its last 40 log lines.

You can also start a deploy from **Actions → Deploy infra → Run workflow**, optionally naming the
folders to rebuild. On the server, `./deploy.sh` or `./deploy.sh status-api` does the same by hand.

Server-only settings (`.env`, `services.json`) are never in git. They sit next to the checkout and
deploys leave them alone. Before building, `deploy.sh` checks that every `*.example*` file has its
real counterpart and stops with a clear message if one is missing.

## One-time setup

### On the VPS

1. **A deploy user that can run Docker.** Your existing user works if it is in the `docker` group.
   A separate one is tidier:

   ```bash
   sudo adduser --disabled-password --gecos "" deploy
   sudo usermod -aG docker deploy
   sudo install -d -o deploy -g deploy /opt/portfolio-infra
   ```

2. **An SSH key just for GitHub Actions.** Generate it on your own machine, not on the server:

   ```bash
   ssh-keygen -t ed25519 -N "" -C "github-actions infra deploy" -f infra_deploy_key
   ```

   Then append `infra_deploy_key.pub` to `~deploy/.ssh/authorized_keys` on the server.

3. **First checkout and settings.** The workflow clones the branch on its first run. To get ahead of
   it, run `git clone -b infra-deploy https://github.com/RamizMohammad/RamizPortfolio.git /opt/portfolio-infra`
   as the deploy user, after the workflow has created the branch. Then put the server-only files in
   place:

   ```bash
   cd /opt/portfolio-infra/status-api
   cp .env.example .env                       # fill in the Beszel login
   cp services.example.json services.json     # list the services to show
   ```

   **Already running status-api from `/opt/infra-status`?** Copy its `.env` and `services.json`
   into `/opt/portfolio-infra/status-api/`. The compose project is pinned to the name
   `infra-status`, so the first deploy replaces the old container instead of clashing with it. After
   that, the old folder can go.

### In GitHub

Go to **Settings → Secrets and variables → Actions** and add these repository secrets:

| Secret | Value |
| --- | --- |
| `VPS_HOST` | The server's hostname or IP |
| `VPS_USER` | `deploy`, or whichever user you set up |
| `VPS_SSH_KEY` | The whole private key file `infra_deploy_key` |
| `VPS_KNOWN_HOSTS` | Output of `ssh-keyscan -p <port> <host>`. Check it matches `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` on the server |
| `VPS_PORT` | Optional, if SSH isn't on 22 |

To deploy somewhere other than `/opt/portfolio-infra`, add a repository **variable** named
`VPS_INFRA_DIR`.

If a secret is missing, the run fails at the first step and names it.

## Adding a service

Make a new folder here with a `docker-compose.yml`, and add a `name:` line at the top so the project
name doesn't depend on the folder. Put the server-only settings in `.example` files and add the
real names to `infra/.gitignore`. Merge it to `Production_v2` and it deploys. Before that first
deploy, create its real settings files on the server.
