# HAKI Agent Handoff Document

> **Ground Truth Policy:** Every commit hash, file path, line number, and check result below was directly observed in this repository. Items not tested on an Android device/emulator are explicitly marked **UNVERIFIED**.

---

## 1. Project Snapshot & Commands

- **Repo:** `mxohakiv2` | **Active branch:** `chore/agent-setup` (branched from `main` @ `63e8723`)
- **Single target (`mobile/`):** Expo SDK `~58.1.2`, React Native `0.88.2` (New Arch / Fabric + Hermes), React `19.3.0`, TypeScript `~6.0.3` (`strict: true`), Zustand `^5.1.0`, `expo-sqlite` `~58.0.18` (WAL v6), Reanimated `4.7.1`, Gesture Handler `~3.3.0`, Skia `2.14.0`.
- **Canonical domain:** `mobile/src/domain/` (legacy web `src/`, `public/`, `android/`, and `android-apk.yml` removed).
- **Shell note (Windows):** PowerShell ExecutionPolicy blocks `npm.ps1`/`npx.ps1`; use `npm.cmd`, `npx.cmd`, and Git Bash (`C:\Program Files\Git\usr\bin\bash.exe`) for `.sh` scripts.

### Key Commands
```bash
# From repo root
bash scripts/check-domain-parity.sh
bash scripts/sync-domain.sh 
npm run hooks:install              # Sets git core.hooksPath = .githooks

# From mobile/
npm run typecheck                  # tsc --noEmit (0 errors)
npm run test:all                   # 14/14 Node/tsx suites
npm run lint:ratchet               # ESLint ratchet vs mobile/eslint-baseline.json
npm run lint                       # Full ESLint output
```

---

## 2. Done Log (Verified Commits & Checks)

| Commit | Summary | Observed Checks |
| :--- | :--- | :--- |
| `63e8723` *(on `main`)* | Leaf-isolated `useRestTimer()` (`RestVernierHairline`, `RestTimerPillLeaf`), removed `FOREGROUND_SERVICE*` from `mobile/app.json`, deleted `Phase3ShowcaseTabs.tsx`, added `creatine_logs` to `EMERGENCY_DUMP_TABLES`, installed `expo-notifications`, plain-English copy pass, `staticBackground` toggle | `tsc`: 0; `test:all`: 14/14; `npm ci`: 0 |
| `b2e3d42` | Rewrote `mobile/AGENTS.md`; added `mobile/CLAUDE.md` (`@AGENTS.md`) and root `CLAUDE.md` | Parity: 0; `tsc`: 0; `test:all`: 14/14 |
| `f44438f` | Added `scripts/check-domain-parity.sh`, `scripts/sync-domain.sh`, `mobile/eslint.config.js`, `.claude/settings.json`, `.mcp.json`, `README.md` emulator docs; removed unused `staticBackground` in `mobile/App.tsx:115` | Parity: 0; `tsc`: 0; `test:all`: 14/14 |
| `bc6d6d5` | Added 5 `.maestro/*.yaml` flows, `.maestro/README.md`, and 8 attribute-only `testID`s across 4 screens | Parity: 0; `tsc`: 0; `test:all`: 14/14 |
| `eb9d3e3` | Added 4 skills (`.claude/skills/`) & 2 read-only subagents (`.claude/agents/`) | Parity: 0; `tsc`: 0; `test:all`: 14/14 |
| `a5d6b13` | Added `EMERGENCY_DUMP_TABLES` ↔ `migrations.ts` parity test (#7 in `mobile/src/__tests__/creatineKinetics.test.ts`); mutation-tested (`creatine_logs` removal failed `test:creatine`, reverted cleanly) | `test:creatine`: 7/7; `tsc`: 0 |
| `e22e099` | Added Standing Rules & Lessons Learned to `mobile/AGENTS.md` | Parity: 0; `tsc`: 0; `test:all`: 14/14; `npm ci`: 0 |
| `a1cd175` | Fixed 4 `react/no-unescaped-entities` + 1 `react-hooks/globals`, downgraded `immutability`/`refs` to `warn` in 29 Reanimated files, added `scripts/check-eslint-ratchet.mjs` & `mobile/eslint-baseline.json` (293 → 36 errors) | `lint:ratchet`: PASS (`36` errors, `301` warnings); `tsc`: 0 |
| `d4a7e58` | Added `stop_hook_active` loop guard & change check to `scripts/claude-stop-typecheck.sh`, `.gitattributes` (`eol=lf` for `*.sh`), `cmd /c npx` in `.mcp.json`, tracked `.githooks/pre-commit` + `hooks:install` | Parity: 0; `tsc`: 0; `test:all`: 14/14 |
| `9e80f65` | Created `docs/AGENT_HANDOFF.md` and added handoff discipline to `mobile/AGENTS.md` | Parity: 0; `tsc`: 0; `test:all`: 14/14 |
| `48fdf39` | Adapted to Antigravity: root `AGENTS.md` (`@[Mobile Agents](mobile/AGENTS.md)`), `.agents/skills/` (4 mirrored skills + `/verify` + `/plan-split`), `.agents/mcp_config.json`, `.agents/hooks.json` + `scripts/agy-*.sh`, extended `check-domain-parity.sh` | `agy-*` scripts CLI-tested; Parity: 0; `tsc`: 0 |
| `fc26c62` | Added `.github/workflows/ci.yml` (`pull_request` + `push` with `branches-ignore: [main]`) | Parity: 0; `tsc`: 0 |
| `0deef3f` | Fixed `eslint.config.js` `__dirname` `no-undef`, added per-file+rule warning tracking to `check-eslint-ratchet.mjs`, mutation-tested error + warning regressions, updated `mobile/eslint-baseline.json` (36 → 35 errors) | `lint:ratchet`: PASS (`35` errors, `301` warnings); error & warning mutations exited `1` |
| `f14e966` | Added `expo-notifications` plugin to `mobile/app.json`, non-nagging contextual permission guard + `cancelIfExpired()` in `restTimerService.ts`, `App.tsx` foreground cancel, and pure Node tests in `phase2NativeCore.test.ts` | `test:phase2`: 9/9; `tsc`: 0; `lint:ratchet`: PASS |
| `eba7015` | Cleaned up `docs/AGENT_HANDOFF.md` & switched `Phase5OverlayHost.tsx:196` `phase5SheetOpenFlag` to `useLayoutEffect` | Parity: 0; `tsc`: 0; `lint:ratchet`: PASS; `test:all`: 14/14 |
| `7afe477` | Removed legacy web (`src/`, `public/`, Vite) & Capacitor (`android/`, `android-apk.yml`); promoted `mobile/src/domain/` to canonical | Parity: 0; `tsc`: 0; `lint:ratchet`: PASS; `test:all`: 14/14 |
| `1c775d3` | Added `docs/DESIGN.md`, `.agents/skills/haki-design-system/SKILL.md` (mirrored to `.claude/skills/`), extended `check-domain-parity.sh`, and added design rule in `mobile/AGENTS.md` | Parity: 0; `tsc`: 0; `lint:ratchet`: PASS; `test:all`: 14/14 |
| `007cc53` | Aligned `mobile/app.json` light splash to `#EBE6DC` and synced stale comments in `tokens.ts`, `AppNavigator.tsx`, and `audioMap.ts` | Parity: 0; `tsc`: 0; `lint:ratchet`: PASS; `test:all`: 14/14 |
| `05765c4` | Added 5 repo-grounded craft/workflow skills (`haki-motion`, `haki-tactile-audio`, `haki-brand-icon`, `haki-ui-critique`, `polish-feature`), added WCAG 2.2 AA/SC 2.5.7 rules to `haki-design-system`, mirrored to `.claude/skills/`, extended `check-domain-parity.sh` (10 skills), and ignored `.tmp/` | Parity: 0; `tsc`: 0 |
| `fc6727a` | Added `docs/BACKLOG.md` (research audit, third-party shortlist, prioritized backlog) and updated `docs/AGENT_HANDOFF.md` | Parity: 0; `tsc`: 0; `lint:ratchet`: PASS; `test:all`: 14/14 |
| `d6460c1` | Hardened `inspectBackupHeader()` against array/wrong-version `.haki` files, removed `signed`/`SHA-256` user-facing jargon, and added corrupt/wrong-version/failed-rollback tests | `tsc`: 0; `test:phase2`: 9/9; `lint:ratchet`: PASS |
| `685b1a4` | Re-armed or cleared `restTimerService` notifications on mid-workout `hydrate()` restart with pure Node test | `tsc`: 0; `test:phase2`: 10/10; `lint:ratchet`: PASS |
| `b292cfe` | Replaced genuine UI hex drift (`SlideToLogBar.tsx`, `MuscleBreakdownScreen.tsx`, `ActiveWorkoutScreen.tsx:249`), synced `TrainScreen.tsx:5` doc (`16`), and imported `SoundLevel` from `preferencesStore` | `tsc`: 0; `lint:ratchet`: PASS |
| `d310922` | Synced `DESIGN.md`, `BACKLOG.md`, and `AGENT_HANDOFF.md` | Parity: 0; `tsc`: 0; `lint:ratchet`: PASS; `test:all`: 14/14 |
| `976afc9` | Added `maxFontSizeMultiplier={1.25}` on `RestTimerPillLeaf` & plain-English `"reps left"` RIR accessibility labels | `tsc`: 0 |
| `61c87e4` | Migrated `phase2NativeCore.test.ts` onto `tactile.ts` (`10/10`) and removed legacy `haptics.ts`, `audio.ts`, and `audioMap.ts` | `tsc`: 0; `test:phase2`: 10/10; `lint:ratchet`: PASS |
| `081e7ac` | Recorded a11y polish & legacy audio/haptics removal in docs | Parity: 0; `tsc`: 0; `lint:ratchet`: PASS; `test:all`: 14/14 |
| `019f7bc` | Enabled `selectTextOnFocus` across all 7 remaining numeric `<TextInput>` fields (`WorkoutDetailScreen`, `SmartTextImportScreen`, `ProgramSheets`, `CreatineCalendarSheet`) | Parity: 0; `tsc`: 0 |
| `5a4a75c` | Removed deprecated `interruptionModeAndroid` from `tactile.ts` / `phase7Round1Engineering.test.ts` / `DESIGN.md` | Parity: 0; `tsc`: 0; `lint:ratchet`: PASS; `test:all`: 14/14 |
| `a598c56` | Synced `AGENT_HANDOFF.md` & `haki-tactile-audio` skill | Parity: 0; `tsc`: 0; `lint:ratchet`: PASS; `test:all`: 14/14 |
| `c45ab70` | Fixed `SettingsVaultScreen.tsx` `refs` (2) & `preserve-manual-memoization` (1); lowered ESLint baseline `35` → `32` | `tsc`: 0; `lint:ratchet`: PASS (`32`/`301`) |
| `ebd8a6a` | Added offline 50-entry `ErrorUtils` crash ring buffer (`crashLog.ts`, `App.tsx`, `phase2NativeCore.test.ts`) | `tsc`: 0; `test:phase2`: 11/11; `lint:ratchet`: PASS |
| *Metro + Docs* | Added `mobile/metro.config.js` (`inlineRequires: true`) & synced docs | Parity: 0; `tsc`: 0; `lint:ratchet`: PASS; `test:all`: 14/14 |
| `0d457cc` | Scoped EAS `preview` APK to `arm64-v8a,armeabi-v7a` with `--max-workers=2` and removed deprecated `edgeToEdgeEnabled`; EAS build `6e2e3d9d` `FINISHED` in `15m 33s` | Parity: 0; `tsc`: 0; `lint:ratchet`: PASS; `test:all`: 14/14 |
| `0461d40` | Migrated `MediaLibrary.Asset.create`, fixed `ActiveWorkoutScreen` dock/`Undo` clipping, Anodized Copper rig pin, `PreWorkoutPreviewSheet` wrapping, and `180°` Front ↔ Back anatomy flip | Parity: 0; `tsc`: 0; `lint:ratchet`: PASS; `test:all`: 14/14 |
| `bf03d91` | Dropped unused `air_glide.wav` preload (`4` players) and enforced explicit `reduceMotion: ReduceMotion.System` on all `withTiming` calls | Parity: 0; `tsc`: 0; `lint:ratchet`: PASS (`32`/`299`); `test:all`: 14/14 |
| `e49c62e` | Resolved all `32` React 19 ESLint hook correctness errors (`purity`, `set-state-in-effect`, `preserve-manual-memoization`) and lowered baseline to `0` | Parity: 0; `tsc`: 0; `lint:ratchet`: PASS (`0`/`299`); `test:all`: 14/14 |

**Vite `GEMINI_API_KEY` audit (read-only):** `GEMINI_API_KEY` appears ONLY in `.env.example` — NOT referenced in `vite.config.ts` or `src/` — so it is **not** injected into the client bundle. No `.env` or secret files are tracked or staged.

---

## 3. Open Items & Known Debt

### 3.1 `expo-notifications` & Lock-Screen Rest Timer (`mobile/src/native/restTimerService.ts`, `mobile/app.json`)
- `expo-notifications` plugin (`["expo-notifications", { "color": "#5E9474" }]`) is configured in `mobile/app.json` (SDK 58 prebuild auto-adds `POST_NOTIFICATIONS` on Android 13+).
- `restTimerService.ts` creates channel `rest-timer`, prompts once contextually on first rest-timer `start()` without nagging if denied, cancels/replaces on `update()`/`stop()`/foreground expiration (`cancelIfExpired()`), and is covered by pure Node tests (`phase2NativeCore.test.ts` 9/9).
- **Requires a new Android dev build** (`npx expo run:android` or EAS dev build). **Expo Go is NOT valid** for testing notifications. **Runtime delivery is UNVERIFIED on device.**
- **Android Doze / Exact-Alarm Note (`docs.expo.dev`):** `DateTriggerInput` without `SCHEDULE_EXACT_ALARM` (denied by default on Android 14+ unless declared and granted) may be batched/delayed by Android Doze when the screen is off.

### 3.2 Antigravity Global MCP Setup (`.agents/mcp_config.json` Not Loaded)
- `.agents/mcp_config.json` is kept in the repo as reference, but this Antigravity version only loads **global** `~/.gemini/config/mcp_config.json` (per `agy-customizations/docs/mcp_servers.md`).
- Add these entries via **Manage MCP Servers → View raw config**:
  ```json
  {
    "mcpServers": {
      "context7": {
        "command": "cmd",
        "args": ["/c", "npx", "-y", "@upstash/context7-mcp@latest"]
      },
      "mobile-mcp": {
        "command": "cmd",
        "args": ["/c", "npx", "-y", "@mobilenext/mobile-mcp@latest"]
      }
    }
  }
  ```

### 3.3 Legacy Web & Capacitor Cleanup (Done)
- Removed `src/`, `public/`, `android/`, `capacitor.config.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `metadata.json`, `.env.example`, and `.github/workflows/android-apk.yml`.
- `mobile/src/domain/` is now the single canonical domain source; `check:parity` verifies `.agents/skills/` ↔ `.claude/skills/`.

### 3.4 Vault Backup Encryption & Auto-Backup Stubs (`mobile/src/native/vaultBackupService.ts`)
- `registeredCryptoPort` is never registered on mobile (`encryptNative()` returns `'unsupported'`).
- `isAutoBackupEnabled()` returns `false` and `runAutoBackupIfConfigured()` returns `'unsupported'`.
- Mobile `.haki` exports are currently SHA-256 signed plaintext JSON, not encrypted archives. `SettingsVaultScreen.tsx` copy was audited and confirmed honest & plain-English (no misleading encryption or auto-backup claims).

### 3.5 Oversized Files Requiring Future Phased Splits
- `mobile/src/screens/workout/ActiveWorkoutScreen.tsx` (~3,400 LOC)
- `mobile/src/state/activeSessionStore.ts` (2,828 LOC)
- `mobile/src/screens/import/SmartTextImportScreen.tsx` (~2,500 LOC)
- `mobile/src/instruments/KineticEquipmentRig.tsx` (2,238 LOC)
- `mobile/src/screens/history/PosterStudioScreen.tsx` (1,889 LOC)
- `mobile/src/screens/history/HistoryScreen.tsx` (~1,809 LOC)

### 3.7 Design System Inconsistencies (`docs/DESIGN.md` §9)
- **Tokens:** Genuine UI chrome hex drift (`SlideToLogBar.tsx`, `MuscleBreakdownScreen.tsx`, `ActiveWorkoutScreen.tsx:249`) and `TrainScreen.tsx:5` doc comment (`16`) resolved; intentional `PosterStudioScreen` presets and `#000000` OLED Pocket Guard remain.
- **Motion:** Some `withTiming` calls omit `reduceMotion` (defaults to `ReduceMotion.System` in Reanimated 4; `0` hits for `ReducedMotionConfig` or `ReduceMotion.Never`).
- **Haptics & Sound:** Legacy `haptics.ts`, `audio.ts`, and `audioMap.ts` are retired (`tactile.ts` is the sole facade); unused `air_glide.wav` preload was removed (`4` active players); `setLatch`/`restComplete` feel tuning awaits device verification.

### 3.8 Backlog, Third-Party Audit & Global Skills (`docs/BACKLOG.md`)
- Installed approved global skills (`react-native-best-practices` @ `59e9d174`, `expo-animation` @ `6ec5639d`) to `~/.gemini/antigravity/skills/` (skipped `expo-design-system`).
- Mirrored 10 project skills in `.agents/skills/` ↔ `.claude/skills/`. Slash-command skills `/verify` and `/plan-split` live in `.agents/skills/{verify,plan-split}/SKILL.md`.

### 3.6 ESLint Triage List (`0` Errors, `299` Warnings in `mobile/eslint-baseline.json`)
- All `32` React 19 hook correctness errors (`set-state-in-effect`, `purity`, `preserve-manual-memoization`) were resolved in `e49c62e` without `eslint-disable` suppressions (`0` errors, `299` warnings).

---

## 4. Unverified on Device (**UNVERIFIED**)
- Antigravity `.agents/hooks.json` live runtime firing in IDE loop (scripts tested via CLI only)
- All 5 Maestro E2E flows in `.maestro/` (`01-launch.yaml` .. `05-haki-backup-restore.yaml`)
- `ActiveWorkoutScreen` 30s rest timer render-count / React Profiler on real Android hardware
- `expo-notifications` lock-screen delivery, screen-off Doze timing, and `POST_NOTIFICATIONS` prompt/denial path on Android 13+
- `KineticEquipmentRig`, `SculptedAnatomyStage`, `VolumetricDepthCanvas` (`Static Background` toggle), `SlideToLogBar`, and `Phase5OverlayHost` sheet-open + immediate touch
- End-to-end `.haki` file export/restore picker & share sheet on Android

---

## 5. Decisions (Resolved & Open)
- **Resolved:** `expo-notifications` plugin + `POST_NOTIFICATIONS` approved (`f14e966`); `eslint.config.js` `__dirname` `no-undef` fixed (`0deef3f`).
- **Open:**
  1. Owner to add `context7` and `mobile-mcp` globally in `~/.gemini/config/mcp_config.json`.
  2. Merge `chore/agent-setup` into `main` ONLY after completing the on-device checklist below.

---

## 6. On-Device Checklist Before Merging
1. Install new dev build: `cd mobile && npx expo run:android`
2. Run Maestro flows: `maestro test .maestro/`
3. Profile `ActiveWorkoutScreen` for 30 s during a rest timer (confirm 0 screen re-renders per 250 ms tick).
4. Open a `Phase5OverlayHost` sheet and touch immediately (verify `useLayoutEffect` `phase5SheetOpenFlag` coordination).
5. Background app + turn screen off and verify rest-timer alert timing (check if Doze/inexact alarm delays delivery vs. on-time arrival).
6. Deny notification permission once and confirm in-app fallback without nagging.
7. Verify `.haki` export/restore round trip on Android.
