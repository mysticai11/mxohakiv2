# HAKI Agent Handoff Document

> **Ground Truth Policy:** Every commit hash, file path, line number, and check result below was directly observed in this repository. Items not tested on an Android device/emulator are explicitly marked **UNVERIFIED**.

---

## 1. Project Snapshot & Commands

- **Repo:** `mxohakiv2` | **Active branch:** `chore/agent-setup` (branched from `main` @ `63e8723`)
- **Primary target (`mobile/`):** Expo SDK `~58.1.2`, React Native `0.88.2` (New Arch / Fabric + Hermes), React `19.3.0`, TypeScript `~6.0.3` (`strict: true`), Zustand `^5.1.0`, `expo-sqlite` `~58.0.18` (WAL v6), Reanimated `4.7.1`, Gesture Handler `~3.3.0`, Skia `2.14.0`.
- **Canonical domain:** `src/domain/` ↔ mirrored byte-for-byte to `mobile/src/domain/`.
- **Legacy Android (`android/`):** Capacitor wrapper for root web app — **do not edit**.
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
| `f44438f` | Added `scripts/check-domain-parity.sh`, `scripts/sync-domain.sh`, `mobile/eslint.config.js`, `.claude/settings.json` (`PostToolUse` + `Stop`), `.mcp.json`, `README.md` emulator docs; removed unused `staticBackground` in `mobile/App.tsx:115` | `PostToolUse` exited `2` on drift, `0` clean; Parity: 0; `tsc`: 0; `test:all`: 14/14 |
| `bc6d6d5` | Added 5 `.maestro/*.yaml` flows, `.maestro/README.md`, and 8 attribute-only `testID`s across 4 screens | Parity: 0; `tsc`: 0; `test:all`: 14/14 |
| `eb9d3e3` | Added 4 skills (`.claude/skills/`) & 2 read-only subagents (`.claude/agents/`) | Parity: 0; `tsc`: 0; `test:all`: 14/14 |
| `a5d6b13` | Added `EMERGENCY_DUMP_TABLES` ↔ `migrations.ts` parity test (#7 in `mobile/src/__tests__/creatineKinetics.test.ts`); mutation-tested (failed on missing `creatine_logs`, reverted cleanly) | `test:creatine`: 7/7; `tsc`: 0 |
| `e22e099` | Added Standing Rules & Lessons Learned to `mobile/AGENTS.md` | Parity: 0; `tsc`: 0; `test:all`: 14/14; `npm ci`: 0 |
| `a1cd175` | Fixed 4 `react/no-unescaped-entities` + 1 `react-hooks/globals`, downgraded `immutability`/`refs` to `warn` in 29 Reanimated files, added `scripts/check-eslint-ratchet.mjs` & `mobile/eslint-baseline.json` (293 → 36 errors) | `lint:ratchet`: PASS (`36` errors, `301` warnings); `tsc`: 0 |
| `d4a7e58` | Added `stop_hook_active` loop guard & change-only check to `scripts/claude-stop-typecheck.sh`, `.gitattributes` (`eol=lf` for `*.sh`), Windows `cmd /c npx` in `.mcp.json`, tracked `.githooks/pre-commit` + `hooks:install` | Stop hook blocked on temp TS error (`stop_hook_active: false`) and skipped when `true`; Parity: 0; `tsc`: 0; `test:all`: 14/14 |

**Vite `GEMINI_API_KEY` audit (read-only):** `GEMINI_API_KEY` appears ONLY in `.env.example` — NOT referenced in `vite.config.ts` or `src/` — so it is **not** injected into the client bundle. No `.env` or secret files are tracked or staged.

---

## 3. Open Items & Design Proposals

### 3.1 `expo-notifications` & Lock-Screen Rest Timer (`mobile/src/native/restTimerService.ts`, `mobile/app.json`)
- **Current state:** `expo-notifications` was installed in `63e8723` (`mobile/package.json` + `mobile/package-lock.json`) and wired in `mobile/src/native/restTimerService.ts` via lazy `require('expo-notifications')`. However, `mobile/app.json` has **no** `expo-notifications` config plugin and **no** `POST_NOTIFICATIONS` permission configured yet. **Runtime delivery is UNVERIFIED on device.**
- **Design Proposal (Do Not Implement Until Approved):**
  1. **Lock-screen alert flow:** Keep `endsAtMs` in SQLite `rest_timer_state` as source of truth. On `restTimerService.start()`/`update()`, schedule a local `DATE` notification on Android channel `rest-timer` (`AndroidImportance.HIGH`, default sound + `[0, 200, 100, 200]` vibration). Cancel on `stop()`/skip/finish.
  2. **Permission prompt timing (Android 13+ `POST_NOTIFICATIONS`):** Do **not** prompt on cold boot or onboarding. Prompt once **just-in-time** when the user logs their first set in `ActiveWorkoutScreen` (or toggles auto-rest), with silent fallback to the in-app timer if denied.
  3. **Dev-build impact:** Adding the `expo-notifications` plugin/icon config to `mobile/app.json` changes native Android manifest/resources, requiring a new development build (`npx expo run:android` or 1 EAS build).

### 3.2 Vault Backup Encryption & Auto-Backup Stubs (`mobile/src/native/vaultBackupService.ts`)
- `registeredCryptoPort` is never registered on mobile (`encryptNative()` returns `'unsupported'`).
- `isAutoBackupEnabled()` returns `false` and `runAutoBackupIfConfigured()` returns `'unsupported'`.
- Mobile `.haki` exports are currently SHA-256 signed plaintext JSON, not encrypted archives.

### 3.3 Oversized Files Requiring Future Phased Splits
- `mobile/src/screens/workout/ActiveWorkoutScreen.tsx` (~3,400 LOC)
- `mobile/src/state/activeSessionStore.ts` (2,828 LOC)
- `mobile/src/screens/import/SmartTextImportScreen.tsx` (~2,500 LOC)
- `mobile/src/instruments/KineticEquipmentRig.tsx` (2,238 LOC)
- `mobile/src/screens/history/PosterStudioScreen.tsx` (1,889 LOC)
- `mobile/src/screens/history/HistoryScreen.tsx` (~1,809 LOC)

### 3.4 ESLint Triage List (`react-hooks/set-state-in-effect`: 17, `react-hooks/purity`: 13)
Remaining errors in `mobile/eslint-baseline.json` (plus `eslint.config.js::no-undef`: 1, `preserve-manual-memoization`: 3, `SettingsVaultScreen.tsx::refs`: 2):

- **`react-hooks/set-state-in-effect` (17):**
  - `src/kit/PhysicsSheet.tsx:140`
  - `src/navigation/AppNavigator.tsx:98`
  - `src/navigation/Phase5OverlayHost.tsx:305`, `555`
  - `src/screens/history/HistorySheets.tsx:88`
  - `src/screens/programs/ProgramSheets.tsx:442`
  - `src/screens/programs/ProgramsScreen.tsx:154`
  - `src/screens/programs/SplitBalanceDiffSheet.tsx:184`
  - `src/screens/settings/ExerciseBaselinesScreen.tsx:392`
  - `src/screens/settings/SettingsVaultScreen.tsx:216`
  - `src/screens/train/TrainScreen.tsx:78`
  - `src/screens/workout/ActiveWorkoutScreen.tsx:136`, `988`, `993`, `1004`, `1020` *(note: line numbers may be +2 after testID edits)*
  - `src/state/useRestTimer.ts:81`
- **`react-hooks/purity` (13):**
  - `src/kit/FlywheelStepper.tsx:236`
  - `src/motion/RootTouchObserver.tsx:47`, `55`
  - `src/screens/history/HistorySheets.tsx:96`
  - `src/screens/history/WorkoutDetailScreen.tsx:239` (x2)
  - `src/screens/train/MuscleBreakdownScreen.tsx:84`
  - `src/screens/train/TrainSheets.tsx:63`
  - `src/screens/workout/ActiveWorkoutScreen.tsx:1259`
  - `src/screens/workout/FinishWorkoutSheet.tsx:53`
  - `src/screens/workout/PreWorkoutPreviewSheet.tsx:271`, `525`
  - `src/screens/workout/WorkoutSubSheets.tsx:329`

---

## 4. Unverified on Device (**UNVERIFIED**)
- All 5 Maestro E2E flows in `.maestro/` (`01-launch.yaml` .. `05-haki-backup-restore.yaml`)
- `ActiveWorkoutScreen` 30s rest timer render-count / React Profiler on real Android hardware
- `expo-notifications` lock-screen delivery & `POST_NOTIFICATIONS` prompt on Android 13+
- `KineticEquipmentRig`, `SculptedAnatomyStage`, `VolumetricDepthCanvas` (including `Static Background` toggle), and `SlideToLogBar` gestures on Android
- End-to-end `.haki` file export/restore picker & share sheet on Android

---

## 5. Decisions Needed From User
1. Approve adding the `expo-notifications` config plugin + `POST_NOTIFICATIONS` permission to `mobile/app.json` (requires a dev-build rebuild) or defer lock-screen notifications?
2. Should `mobile/eslint.config.js` add `env/globals` for Node (`__dirname`) so `eslint.config.js::no-undef` (1 error) drops cleanly from `36` to `35`?
3. Merge `chore/agent-setup` into `main` (note `.github/workflows/android-apk.yml` builds Capacitor `android/` on push to `main`).

---

## 6. Next 5 Tasks (Priority Order)
1. **Verify Maestro + Rest Timer on Android Emulator:** `maestro test .maestro/` passes all 5 flows on a dev build of `com.mxohaki.app`.
2. **Finalize `expo-notifications` Config & Permission Timing:** After user approval, add plugin to `mobile/app.json` and verify lock-screen chime fires while phone is locked.
3. **Triage `react-hooks/purity` (13) & `set-state-in-effect` (17):** Replace `Date.now()` in render/memo with clock args or lazy state init; `npm run lint:ratchet` drops errors from 36 → 0.
4. **Fix `eslint.config.js::no-undef` & `SettingsVaultScreen.tsx` memo/refs:** `npm run lint:ratchet` reports 0 errors in `eslint.config.js` and `SettingsVaultScreen.tsx`.
5. **Begin Phased Split of `ActiveWorkoutScreen.tsx`:** Extract `PostWorkoutSummaryView` into its own file with zero diff in `test:all` and `typecheck`.
