#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(git rev-parse --show-toplevel)"
cd "$ROOT_DIR"

bash "$ROOT_DIR/scripts/check-domain-parity.sh"
(cd "$ROOT_DIR/mobile" && npm run typecheck)
