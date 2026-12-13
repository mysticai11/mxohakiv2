# HAKI (`mxohakiv2`)

## Repository Layout
- `src/` — Web/PWA Vite + React preview AND the **canonical** zero-DOM domain engine (`src/domain/`).
- `mobile/` — **Primary target**: offline-first Expo SDK 58 / React Native 0.88 Android app. Shares `src/domain/` byte-for-byte in `mobile/src/domain/`.
- `android/` — **Legacy Capacitor Android wrapper** for the root web app. **Do NOT edit.**
- `scripts/` — Domain parity check/sync scripts and agent hooks.

## Instructions
For all mobile development rules, architecture, commands, and invariants, read `mobile/AGENTS.md`.
- Edit pure domain logic in `src/domain/`, then run `npm run sync:domain` and `npm run check:parity`.
- Do NOT trigger GitHub Actions APK builds on `main` without explicit user instruction.
