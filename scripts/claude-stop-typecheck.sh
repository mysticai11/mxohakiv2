#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
INPUT_JSON="$(cat || true)"

STOP_ACTIVE="$(printf '%s' "$INPUT_JSON" | node -e "
  let raw = '';
  process.stdin.on('data', d => raw += d);
  process.stdin.on('end', () => {
    try {
      const obj = JSON.parse(raw || '{}');
      process.stdout.write(obj.stop_hook_active === true ? 'true' : 'false');
    } catch {
      process.stdout.write('false');
    }
  });
")"

# Loop guard: never block consecutively when Claude Code already continued from a Stop hook
if [ "$STOP_ACTIVE" = "true" ]; then
  exit 0
fi

# Skip heavy checks when no tracked/untracked files changed
if [ -z "$(git -C "$ROOT_DIR" status --porcelain)" ]; then
  exit 0
fi

cd "$ROOT_DIR/mobile"

FAIL_REASON=""
if ! TS_OUT="$(npm run typecheck 2>&1)"; then
  FAIL_REASON="mobile typecheck failed: $(printf '%s' "$TS_OUT" | tail -n 12)"
elif ! LINT_OUT="$(npm run lint:ratchet 2>&1)"; then
  FAIL_REASON="mobile ESLint ratchet failed: $(printf '%s' "$LINT_OUT" | tail -n 12)"
fi

if [ -n "$FAIL_REASON" ]; then
  node -e "
    console.log(JSON.stringify({ decision: 'block', reason: process.argv[1] }));
  " "$FAIL_REASON"
  exit 0
fi

exit 0
