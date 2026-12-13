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
      const args = (obj.toolCall && obj.toolCall.args) || {};
      process.stdout.write(String(args.Path || args.path || args.file_path || ''));
    } catch {
      process.stdout.write('');
    }
  });
")"

case "$FILE_PATH" in
  *"/domain/"*|*"\\domain\\"*)
    if ! ERR_MSG="$(bash "$ROOT_DIR/scripts/check-domain-parity.sh" 2>&1)"; then
      node -e "console.log(JSON.stringify({ overwriteResult: process.argv[1] }));" "$ERR_MSG"
      exit 0
    fi
    ;;
esac

echo '{}'
