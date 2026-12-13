#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR/mobile"

if ! npm run typecheck 1>&2; then
  echo "Stop hook failed: mobile typecheck reported errors." >&2
  exit 2
fi

exit 0
