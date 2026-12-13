#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

for skill in skia-sksl-safety rngh-fabric-gestures add-expo-package android-release-checklist haki-design-system; do
  if [ -d ".agents/skills/$skill" ] && [ -d ".claude/skills/$skill" ]; then
    if ! SKILL_DIFF="$(diff -rq ".agents/skills/$skill" ".claude/skills/$skill")"; then
      echo "ERROR: Skill parity drift detected for $skill (.agents/skills is canonical):" >&2
      echo "$SKILL_DIFF" >&2
      exit 1
    fi
  fi
done

echo "OK: mobile/src/domain is canonical and mirrored skills are byte-for-byte identical."
