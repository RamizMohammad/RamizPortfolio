#!/usr/bin/env bash
# Rebuilds the infra services on the VPS.
#
# The "Deploy infra" GitHub workflow runs this after checking out the infra-deploy branch, passing
# the service folders that changed. You can also run it by hand on the server:
#
#   ./deploy.sh                # every folder here that has a docker-compose.yml
#   ./deploy.sh status-api     # just these
set -euo pipefail
cd "$(dirname "$0")"

if [ $# -eq 0 ]; then
  set --
  for f in */docker-compose.yml; do
    [ -e "$f" ] && set -- "$@" "$(dirname "$f")"
  done
fi

failed=()
for svc in "$@"; do
  if [ ! -f "$svc/docker-compose.yml" ]; then
    echo "· $svc: no docker-compose.yml here (removed?), skipping"
    continue
  fi

  # Server-only settings are never in git. Each "<name>.example" file needs its real
  # counterpart (.env.example -> .env, services.example.json -> services.json) before we start,
  # or Docker would mount an empty directory in its place.
  missing=()
  for example in "$svc"/.env.example "$svc"/*.example.*; do
    [ -e "$example" ] || continue
    real="${example/.example/}"
    [ -e "$real" ] || missing+=("$real")
  done
  if [ ${#missing[@]} -gt 0 ]; then
    echo "✗ $svc: create ${missing[*]} on the server first (copy the .example file and fill it in)"
    failed+=("$svc")
    continue
  fi

  echo "→ $svc: building and starting"
  if (cd "$svc" && docker compose up -d --build --remove-orphans --wait --wait-timeout 120); then
    echo "✓ $svc is up"
  else
    echo "✗ $svc failed to start; last logs:"
    (cd "$svc" && docker compose logs --tail 40) || true
    failed+=("$svc")
  fi
done

# Old image layers from previous builds.
docker image prune -f >/dev/null || true

if [ ${#failed[@]} -gt 0 ]; then
  echo "Failed: ${failed[*]}"
  exit 1
fi
echo "Done."
