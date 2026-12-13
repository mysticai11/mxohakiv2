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

for skill in skia-sksl-safety rngh-fabric-gestures add-expo-package android-release-checklist; do
  if [ -d ".agents/skills/$skill" ] && [ -d ".claude/skills/$skill" ]; then
    if ! SKILL_DIFF="$(diff -rq ".agents/skills/$skill" ".claude/skills/$skill")"; then
      echo "ERROR: Skill parity drift detected for $skill (.agents/skills is canonical):" >&2
      echo "$SKILL_DIFF" >&2
      exit 1
    fi
  fi
done

echo "OK: src/domain <-> mobile/src/domain and mirrored skills are byte-for-byte identical."
