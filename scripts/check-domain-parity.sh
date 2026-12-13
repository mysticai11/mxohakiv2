#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! DIFF_OUTPUT="$(diff -rq src/domain mobile/src/domain)"; then
  echo "ERROR: Domain parity drift detected between src/domain and mobile/src/domain:" >&2
  echo "$DIFF_OUTPUT" >&2
  echo "Run 'npm run sync:domain' (from root or mobile/) to mirror canonical src/domain -> mobile/src/domain." >&2
  exit 1
fi

echo "OK: src/domain and mobile/src/domain are byte-for-byte identical."
