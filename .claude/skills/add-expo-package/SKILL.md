---
name: add-expo-package
description: Workflow and guardrails for adding or updating Expo/RN packages in mobile/ without breaking SDK 58 or EAS builds.
---

# Adding an Expo / React Native Package (`mobile/`)

## Mandatory Steps
1. **Ask First:** Never add a new native dependency or Android permission without explicit user approval (EAS free build quota is limited, and native modules require a new dev build).
2. **Install via Expo CLI:**
   ```bash
   cd mobile
   npx expo install <package>
   ```
   Never use bare `npm install <expo-pkg>` for Expo SDK modules (`~58.0.x`), as it can pull incompatible native APIs.
3. **Configure `mobile/app.json`:**
   - Add any required config plugin to `expo.plugins` (keep `expo-media-library` strictly photo-only: `granularPermissions: ["photo"]`, `isAccessMediaLocationEnabled: false`).
   - Audit added Android permissions (never re-introduce unused `FOREGROUND_SERVICE*`).
   - Never edit root `android/` (legacy Capacitor only).
4. **Sync Lockfile & Verify:**
   - Commit both `mobile/package.json` and `mobile/package-lock.json`.
   - Run `cd mobile && npm ci --include=dev` (must exit `0`), `npm run typecheck`, `npm run test:all`, and `npm run check:parity`.
5. **Dev Build Note:** Any new native module (such as `expo-notifications`) requires rebuilding the Android dev client (`npx expo run:android` or user-approved EAS build) before testing on device/emulator. **Expo Go is NOT valid for testing native notification/SDK 58 modules.**
