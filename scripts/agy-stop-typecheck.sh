#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
INPUT_JSON="$(cat || true)"

CONT_ACTIVE="$(printf '%s' "$INPUT_JSON" | node -e "
  let raw = '';
  process.stdin.on('data', d => raw += d);
  process.stdin.on('end', () => {
    try {
      const obj = JSON.parse(raw || '{}');
      process.stdout.write(obj.continuationActive === true ? 'true' : 'false');
    } catch {
      process.stdout.write('false');
    }
  });
")"

if [ "$CONT_ACTIVE" = "true" ]; then
  echo '{}'
  exit 0
fi

if [ -z "$(git -C "$ROOT_DIR" status --porcelain)" ]; then
  echo '{}'
  exit 0
fi

cd "$ROOT_DIR/mobile"
if ! TS_OUT="$(npm run typecheck 2>&1)"; then
  REASON="mobile typecheck failed: $(printf '%s' "$TS_OUT" | tail -n 10)"
  node -e "console.log(JSON.stringify({ decision: 'continue', reason: process.argv[1] }));" "$REASON"
  exit 0
fi

echo '{}'
