# infra

The service that runs on the VPS: [`status-api`](status-api/README.md), the live feed behind `/infra`.

## How deploys work

The **Deploy infra to VPS** workflow (`.github/workflows/infra-deploy.yml`) runs on every push to
`Production_v2` that touches `infra/`. Pushes that only change the website never start it. You can
also start it from **Actions → Deploy infra to VPS → Run workflow**.

1. **Sync.** It copies `infra/` onto the `infra-deploy` branch, with this folder's contents at the
   root of that branch. Don't commit to `infra-deploy` by hand: each run overwrites it.
2. **Pull.** Over SSH, it moves the checkout in `/home/ramiz-qa/Projects/RamizPortfolio` to that
   exact commit, so the service ends up in `/home/ramiz-qa/Projects/RamizPortfolio/status-api`.
3. **Build.** It runs `docker compose build` and `up -d` there, then waits for the `infra-status`
   container's health check. If the build fails or the container isn't healthy, the run fails and
   prints the last 30 log lines.

Server-only settings (`status-api/.env` and `status-api/services.json`) are never in git, and pulls
leave them alone. If either is missing, the run stops before building and says which one.

## One-time setup

**In GitHub,** go to **Settings → Secrets and variables → Actions** and add the same three secrets
the Confess deploy uses:

| Secret | Value |
| --- | --- |
| `VPS` | Private SSH key that can log in as the user below |
| `VPS_IP` | The server's IP |
| `VPS_USER` | `ramiz-qa` |

**On the VPS,** as `ramiz-qa`, put the settings in place before the first deploy:

```bash
mkdir -p ~/Projects/RamizPortfolio/status-api
cd ~/Projects/RamizPortfolio/status-api
# fill in .env from .env.example, and services.json from services.example.json
```

The folder doesn't need to be a git checkout beforehand. The first run turns it into one and keeps
the files that are already there. `ramiz-qa` must be able to run `docker`.

**Already running `infra-status` from another folder?** The compose project is pinned to the name
`infra-status`, so the first deploy replaces that container instead of clashing with it.
