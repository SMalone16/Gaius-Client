#!/usr/bin/env bash
# Teacher-only relay. Never forward or expose port 8781 to a public network.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
if ! command -v node >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)'; then
  echo "Node.js 22+ is required." >&2; exit 1
fi
for tool in npm sha256sum; do command -v "$tool" >/dev/null || { echo "Missing $tool" >&2; exit 1; }; done
: "${GAIUS_LOCAL_METADATA_DIR:?Set this to your locally generated metadata directory outside the repository}"
TABLE="$GAIUS_LOCAL_METADATA_DIR/apps/bridge/protocols/774.json"
PIN=24f6df7dd310248760c7717371c649814498b8ea3d8afda2ce1770654b8f50da
if [ ! -f "$TABLE" ] || ! printf '%s  %s\n' "$PIN" "$TABLE" | sha256sum --check --status; then
  echo "Missing or nonmatching protocol 774 table. Follow docs/tigercraft.md; do not change the upstream pin." >&2
  exit 1
fi
# Stage just the verified table in a temporary directory, never in Git.
PROTOCOL_DIR="$(mktemp -d)"
trap 'rm -rf "$PROTOCOL_DIR"' EXIT
cp "$TABLE" "$PROTOCOL_DIR/774.json"
cd apps/bridge
npm ci --ignore-scripts --no-audit --no-fund
# Use an explicit clean environment for relay configuration; no public registration.
env -i PATH="$PATH" HOME="$HOME" \
  GAIUS_TIGERCRAFT_LOCAL_ONLY=1 \
  GAIUS_BRIDGE_PROTOCOL_DIRECTORY="$PROTOCOL_DIR" \
  GAIUS_BRIDGE_HOST=127.0.0.1 GAIUS_BRIDGE_PORT=8781 \
  GAIUS_ALLOWED_HOSTS=127.0.0.1 GAIUS_ALLOW_PRIVATE_TARGETS=1 \
  GAIUS_ALLOWED_ORIGINS=http://127.0.0.1:8780 \
  GAIUS_ALLOWED_RESOURCE_PACK_HOSTS=disabled.invalid \
  GAIUS_ALLOW_LEGACY_QUERY_TOKEN=0 GAIUS_PROXY_KEEPALIVES=0 \
  GAIUS_MAXIMUM_CONNECTIONS=8 GAIUS_MAXIMUM_BANDWIDTH_PER_CONNECTION=4194304 \
  GAIUS_MAXIMUM_BANDWIDTH_TOTAL=16777216 GAIUS_MAXIMUM_TRANSFER_PER_CONNECTION=1073741824 \
  GAIUS_RELAY_NODE_NAME=TigerCraft-local node dist/main.js
