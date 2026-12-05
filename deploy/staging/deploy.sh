#!/usr/bin/env bash
# Runs ON the staging server, invoked over SSH by .github/workflows/staging.yml.
# Usage: deploy.sh <backend-image> <frontend-image>   (GHCR token on stdin)
set -euo pipefail

BACKEND_IMAGE="$1"
FRONTEND_IMAGE="$2"
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"

if [ ! -f .env ]; then
  echo "Missing $DIR/.env (created once during server setup)." >&2
  exit 1
fi
if ! grep -qE '^TUNNEL_TOKEN=.+' .env; then
  echo "Missing TUNNEL_TOKEN in $DIR/.env (Cloudflare Tunnel credential)." >&2
  exit 1
fi

# Short-lived login with the workflow's own GITHUB_TOKEN, read from stdin so it
# never appears in the process list or shell history. Logged out right after.
DOCKER_CONFIG="$(mktemp -d)"
export DOCKER_CONFIG
trap 'rm -rf "$DOCKER_CONFIG"' EXIT
docker login ghcr.io -u "${GHCR_USER:-github-actions}" --password-stdin >/dev/null

export BACKEND_IMAGE FRONTEND_IMAGE
docker compose --env-file .env pull --quiet
docker compose --env-file .env up -d --remove-orphans
docker logout ghcr.io >/dev/null 2>&1 || true

# Seed the default admin and medicine catalog (both seeds skip existing data).
for i in $(seq 1 30); do
  if docker compose --env-file .env exec -T backend wget -q --spider http://localhost:5000/health; then break; fi
  sleep 2
done
docker compose --env-file .env exec -T backend node dist/seed/index.js || echo "WARN: seed failed" >&2

# The seed creates admin@pharmalink.com with the password "admin123456", which is
# public in this repo. On a reachable server that is an open admin account, so
# replace it with the random ADMIN_PASSWORD from .env (sent over stdin). An
# admin who already changed their password is left alone.
ADMIN_PASSWORD="$(grep -E '^ADMIN_PASSWORD=' .env | cut -d= -f2-)"
if [ -z "$ADMIN_PASSWORD" ]; then
  echo "Missing ADMIN_PASSWORD in .env" >&2
  exit 1
fi
printf '%s' "$ADMIN_PASSWORD" | docker compose --env-file .env exec -T backend node -e '
  const bcrypt = require("bcryptjs");
  const mongoose = require("mongoose");
  let input = "";
  process.stdin.on("data", (d) => (input += d));
  process.stdin.on("end", async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    const users = mongoose.connection.db.collection("users");
    const admin = await users.findOne({ email: "admin@pharmalink.com" });
    if (admin && admin.password && (await bcrypt.compare("admin123456", admin.password))) {
      await users.updateOne({ _id: admin._id }, { $set: { password: await bcrypt.hash(input, 12) } });
      console.log("Replaced the default admin password");
    } else {
      console.log("Admin password already non-default");
    }
    await mongoose.disconnect();
  });
'

# Smoke test through nginx, exactly as a browser reaches it.
for i in $(seq 1 30); do
  if curl -fsS -o /dev/null http://localhost:8080/health && curl -fsS -o /dev/null http://localhost:8080/; then
    echo "Staging is up: backend and frontend respond through nginx"
    # Keep disk usage bounded on the small shared server.
    docker image prune -f --filter "until=72h" >/dev/null || true
    exit 0
  fi
  sleep 3
done

echo "Staging did not become healthy:" >&2
docker compose --env-file .env ps >&2
docker compose --env-file .env logs --tail=60 backend frontend nginx >&2
exit 1
