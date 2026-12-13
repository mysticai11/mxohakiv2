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
| `9e80f65` | Created `docs/AGENT_HANDOFF.md` and added handoff discipline to `mobile/AGENTS.md` | Parity: 0; `tsc`: 0; `test:all`: 14/14 |
| `48fdf39` | Adapted to Antigravity: root `AGENTS.md` (`@[Mobile Agents](mobile/AGENTS.md)`), `.agents/skills/` (4 mirrored skills + `/verify` + `/plan-split`), `.agents/mcp_config.json`, `.agents/hooks.json` + `scripts/agy-*.sh`, extended `check-domain-parity.sh` | `agy-post-edit-parity` & `agy-stop-typecheck` tested; Parity: 0; `tsc`: 0 |
| `fc26c62` | Added `.github/workflows/ci.yml` (`pull_request` + `push` with `branches-ignore: [main]`) | Parity: 0; `tsc`: 0 |
| `0deef3f` | Fixed `eslint.config.js` `__dirname` `no-undef`, added per-file+rule warning tracking to `check-eslint-ratchet.mjs`, mutation-tested error + warning regressions, updated `mobile/eslint-baseline.json` (36 → 35 errors) | `lint:ratchet`: PASS (`35` errors, `301` warnings); error & warning mutations exited `1` |
| `f14e966` | Added `expo-notifications` plugin to `mobile/app.json`, non-nagging permission guard + `cancelIfExpired()` in `restTimerService.ts`, `App.tsx` foreground cancel, and pure Node tests in `phase2NativeCore.test.ts` | `test:phase2`: 9/9; `tsc`: 0; `lint:ratchet`: PASS |

**Vite `GEMINI_API_KEY` audit (read-only):** `GEMINI_API_KEY` appears ONLY in `.env.example` — NOT referenced in `vite.config.ts` or `src/` — so it is **not** injected into the client bundle. No `.env` or secret files are tracked or staged.

---

## 3. Open Items & Design Proposals

### 3.1 `expo-notifications` & Lock-Screen Rest Timer (`mobile/src/native/restTimerService.ts`, `mobile/app.json`)
- **Current state:** `expo-notifications` plugin (`["expo-notifications", { "color": "#5E9474" }]`) is now configured in `mobile/app.json` (SDK 58 prebuild auto-adds `POST_NOTIFICATIONS` on Android 13+). `restTimerService.ts` creates channel `rest-timer`, prompts once contextually on first rest-timer `start()` without nagging if denied, cancels/replaces on `update()`/`stop()`/foreground expiration (`cancelIfExpired()`), and is covered by pure Node tests (`phase2NativeCore.test.ts` 9/9).
- **Important:** **Requires a new Android dev build** (`npx expo run:android` or EAS dev build). **Expo Go is NOT valid** for testing notifications. **Runtime delivery is UNVERIFIED on device.**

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
- Antigravity `.agents/hooks.json` live runtime firing in IDE loop (scripts tested via CLI only) and `.agents/mcp_config.json` (this Antigravity version only loads global `~/.gemini/config/mcp_config.json` per `agy-customizations/docs/mcp_servers.md`)
- All 5 Maestro E2E flows in `.maestro/` (`01-launch.yaml` .. `05-haki-backup-restore.yaml`)
- `ActiveWorkoutScreen` 30s rest timer render-count / React Profiler on real Android hardware
- `expo-notifications` lock-screen delivery & `POST_NOTIFICATIONS` prompt/denial path on Android 13+ (needs new dev build; Expo Go invalid)
- `KineticEquipmentRig`, `SculptedAnatomyStage`, `VolumetricDepthCanvas` (including `Static Background` toggle), and `SlideToLogBar` gestures on Android
- End-to-end `.haki` file export/restore picker & share sheet on Android

---

## 5. Decisions Needed From User
1. Add `context7` and `mobile-mcp` to global `~/.gemini/config/mcp_config.json` via **Manage MCP Servers → View raw config** (since project `.agents/mcp_config.json` is not loaded by this Antigravity version).
2. Confirm when to build the new Android dev client (`npx expo run:android` or EAS) and merge `chore/agent-setup` into `main` after on-device checks.

---

## 6. Next 5 Tasks (Priority Order)
1. **Build New Dev Client & Run Maestro E2E:** `maestro test .maestro/` passes all 5 flows on `com.mxohaki.app`.
2. **Verify Lock-Screen Rest Alerts & Denial Path on Android 13+:** Rest notification fires while locked/backgrounded, cancels on skip/foreground, and falls back silently if denied.
3. **Profile `ActiveWorkoutScreen` 30s Rest Timer:** React Profiler confirms `ActiveWorkoutScreen` has 0 re-renders per 250 ms tick.
4. **Triage `react-hooks/purity` (13) & `set-state-in-effect` (17):** Replace `Date.now()` in render/memo with clock args or lazy state init; `npm run lint:ratchet` drops errors from 35 → 0.
5. **Begin Phased Split of `ActiveWorkoutScreen.tsx`:** Extract `PostWorkoutSummaryView` into its own file with zero diff in `test:all` and `typecheck`.
