---
name: verify
description: >-
  Slash-command workflow (/verify) that runs check:parity, typecheck, test:all,
  and lint:ratchet in read-only mode and reports exact pass/fail counts without
  editing any files.
---

# `/verify` — Read-Only Verification Gate

Run all four HAKI verification gates and report exact results. **Do NOT edit any files.**

## Steps
1. Domain & skills parity (from repo root):
   - Windows PowerShell: `& "C:\Program Files\Git\usr\bin\bash.exe" scripts/check-domain-parity.sh`
   - macOS/Linux: `bash scripts/check-domain-parity.sh`
2. Mobile checks (from `mobile/`):
   - `npm run typecheck` (Windows: `npm.cmd run typecheck`)
   - `npm run test:all` (Windows: `npm.cmd run test:all`)
   - `npm run lint:ratchet` (Windows: `npm.cmd run lint:ratchet`)
3. Report exact exit codes, suite counts, and lint error/warning counts.
