#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

rm -rf mobile/src/domain
cp -R src/domain mobile/src/domain

bash "$ROOT_DIR/scripts/check-domain-parity.sh"
