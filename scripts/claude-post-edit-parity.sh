#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
INPUT_JSON="$(cat || true)"

FILE_PATH="$(printf '%s' "$INPUT_JSON" | node -e "
  let raw = '';
  process.stdin.on('data', d => raw += d);
  process.stdin.on('end', () => {
    try {
      const obj = JSON.parse(raw || '{}');
      const ti = obj.tool_input || {};
      process.stdout.write(String(ti.file_path || ti.path || ''));
    } catch {
      process.stdout.write('');
    }
  });
")"

case "$FILE_PATH" in
  *"/domain/"*|*"\\domain\\"*)
    if ! bash "$ROOT_DIR/scripts/check-domain-parity.sh" 1>&2; then
      echo "PostToolUse hook failed: domain parity drift detected after editing $FILE_PATH" >&2
      exit 2
    fi
    ;;
esac

exit 0
