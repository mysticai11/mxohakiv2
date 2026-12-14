# HAKI Prioritized Backlog & Research Audit

> Derived strictly from live repository inspection on branch `chore/agent-setup` (verified against `mobile/AGENTS.md`, `docs/DESIGN.md`, and `docs/AGENT_HANDOFF.md`). Where external research proposals disagreed with the codebase or `AGENTS.md`, the code and `AGENTS.md` won.

---

## 1. Research Claims Verified Against Repo (Part 1)

| Research Claim / Check | Verdict | Verified Repo Evidence |
| :--- | :--- | :--- |
| `src/domain` ↔ `mobile/src/domain` byte parity | **false (superseded)** | Legacy root `src/`, `public/`, `android/`, and `android-apk.yml` were removed in `7afe477`. `mobile/src/domain/` is now the single canonical domain; `scripts/check-domain-parity.sh` guards all 10 mirrored skills between `.agents/skills/` and `.claude/skills/`. |
| Dark Carbon / Daylight Paper tokens & light splash sync | **already done** | `mobile/src/theme/tokens.ts` (`#0B0C0F` / `#EBE6DC`, `#5E9474` / `#2F6D4F`); `mobile/app.json:46` light splash aligned to `#EBE6DC` in `007cc53`. |
| Bundled fonts (`Fraunces`, `Inter`, `JetBrainsMono`) & `tabular-nums` | **already done** | `mobile/src/theme/tokens.ts:16-34` (`NATIVE_FONT_FAMILY`, `TABULAR_NUMS_STYLE`) and `mobile/src/assets/fontMap.ts`. |
| RNGH 3.3 `usePanGesture` hooks in codebase | **false** | `0` hits for `usePanGesture`; `12` hits for `Gesture.Pan()` builder API in `mobile/src/`. |
| Stack matches Expo SDK 58 / RN 0.88 / Reanimated 4.7 / Skia 2.14 | **true** | `mobile/package.json` (`expo ~58.1.2`, `react-native 0.88.2`, `react-native-reanimated 4.7.1`, `react-native-worklets 0.13.0`, `react-native-gesture-handler ~3.3.0`, `@shopify/react-native-skia 2.14.0`, `expo-sqlite ~58.0.18`, `expo-haptics ~58.0.8`, `expo-audio ~58.0.12`). |
| Centralized haptics/audio, user toggles & non-ducking audio mode | **already done** | `mobile/src/native/tactile.ts` (`interruptionMode: 'mixWithOthers'`, `playsInSilentMode: false`), toggled via `hapticsEnabled` + `soundLevel` in `mobile/src/screens/settings/SettingsVaultScreen.tsx:597-640`. Legacy `haptics.ts`/`audio.ts`/`audioMap.ts` remain only for `SoundLevel` (`activeSessionStore.ts`) and `phase2NativeCore.test.ts`. |
| System `Appearance` + manual theme override | **already done** | `mobile/src/theme/ThemeProvider.tsx` handles both OS `Appearance` (`system`) and manual `themePreference` (`dark`/`light`/`system`). |
| `.tmp/` ignored in `.gitignore` | **false (now fixed)** | `.tmp/` was absent from `.gitignore`; added in `05765c4` for `haki-ui-critique` scratch captures. |
| SQLite WAL, `NORMAL` sync, `busy_timeout`, FK, `VACUUM INTO`, SHA-256 | **already done** | `mobile/src/data/sqliteDatabase.ts` (WAL, `foreign_keys = ON`, `VACUUM INTO`) and `mobile/src/domain/backup/sha256.ts`. |
| Vault backup encryption & auto-backup stubs | **true** | `mobile/src/native/vaultBackupService.ts:96-170`: `registeredCryptoPort = null`, `isAutoBackupEnabled()` returns `false` unless registered, `runAutoBackupIfConfigured()` returns early/unsupported. |
| `mobile/metro.config.js` with `inlineRequires` | **false** | `mobile/metro.config.js` does not exist. |
| Global `ErrorUtils` crash ring buffer | **false** | `0` hits for `ErrorUtils` in `mobile/src/`; only React `RootErrorBoundary` / `WidgetErrorBoundary` exist. |
| Zustand `useShallow` selectors | **false** | `0` hits for `useShallow`; stores use atomic field selectors. |
| Local Windows CLI availability (`node`, `java`, `adb`, `maestro`, `svgo`, `ffmpeg`, `inkscape`) | **partial** | `node` and `java`: **true**; `adb`, `maestro`, `svgo`, `ffmpeg`, `inkscape`: **false** (not on `PATH`). |
| 16 KB ELF page alignment, `targetSdk 36` merged manifest, R8 rules, device rest timer/Doze | **can't check** | No local `mobile/android/` prebuild directory, no Android SDK/`adb`, and no EAS/Gradle build permitted in this session. |

---

## 2. Third-Party Skill Shortlist (Inspected Outside Repo, NOT Installed)

| Source Repo & Skill | Commit SHA & Date | License | Scripts | Conflicts with `mobile/AGENTS.md` | Recommendation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `callstackincubator/agent-skills` — `skills/react-native-best-practices` | `59e9d17446a248b21d86f078fcd0bd2d36db1ca4` (`2026-10-08`) | MIT | 0 (Markdown only) | Recommends React Compiler (`js-react-compiler.md`) & native navigation (`react-native-screens`); HAKI has React Compiler OFF & hand-rolled navigation (`AGENTS.md` overrides). | **Approve (selective global install)** for Hermes/TTI profiling, `inlineRequires`, R8 & 16 KB alignment guidance. |
| `expo/skills` — `plugins/expo/skills/expo-animation` | `6ec5639dbb9c75b2e5ee89ff7f0b2c1c0bae9f1f` (`2026-12-11`) | MIT | 0 (Markdown only) | Recommends `expo-router` (`formSheet`, `NativeTabs`); aligns well on Reanimated 4 + `Gesture.Pan()` + `scheduleOnRN`. | **Approve (selective global install)** with `AGENTS.md` navigation override. |
| `expo/skills` — `plugins/expo/skills/expo-design-system` | `6ec5639dbb9c75b2e5ee89ff7f0b2c1c0bae9f1f` (`2026-12-11`) | MIT | 0 (Markdown only) | Assumes `expo-native-ui` and root `src/theme/`; overlaps `docs/DESIGN.md` & `haki-design-system`. | **Skip / Optional** — `haki-design-system` + `haki-ui-critique` cover HAKI better without router/native-ui drift. |

---

## 3. Prioritized Backlog

### Blocks Release

1. **Android 16 KB ELF page-size alignment verification (Google Play deadline: Feb 1, 2027)**
   - **Evidence:** No `mobile/android/` prebuild locally; Expo SDK 58 / RN 0.88 native `.so` alignment (`zipalign -c -P 16` + APK analyzer check) could not be checked here.
   - **Effort:** `M` | **Risk:** High | **Owner approval required:** Yes (requires EAS or local Android build).
2. **`targetSdkVersion = 36` & merged `AndroidManifest.xml` permission audit**
   - **Evidence:** `mobile/app.json` (`expo-notifications`, photo-only `expo-media-library`, `blockedPermissions: ["android.permission.RECORD_AUDIO"]`); merged manifest must be inspected after `expo prebuild` to confirm `targetSdk 36`, `POST_NOTIFICATIONS`, photo-only media access, and absence of unintended `USE_EXACT_ALARM` / `FOREGROUND_SERVICE*`.
   - **Effort:** `S` | **Risk:** High | **Owner approval required:** Yes (requires prebuild / EAS build).
3. **Lock-screen rest timer delivery & Android Doze timing check**
   - **Evidence:** `mobile/src/native/restTimerService.ts` + `mobile/app.json` (`expo-notifications` plugin added in `f14e966`; pure Node tests pass 9/9, but real-device background & screen-off Doze latency is **UNVERIFIED**; `SCHEDULE_EXACT_ALARM` is not declared).
   - **Effort:** `S` | **Risk:** High | **Owner approval required:** Yes (new dev build + approval if adding exact-alarm permission).
4. **Full on-device & E2E verification pass**
   - **Evidence:** `.maestro/*.yaml` (5 flows), `mobile/src/screens/workout/ActiveWorkoutScreen.tsx` (30 s rest-timer React Profiler check), `mobile/src/navigation/Phase5OverlayHost.tsx:196` (`useLayoutEffect` immediate-touch check), and `.haki` export/restore round trip are **UNVERIFIED on device** (`docs/AGENT_HANDOFF.md` §4 & §6).
   - **Effort:** `M` | **Risk:** High | **Owner approval required:** Yes (Android emulator or physical device).

### Reliability and Data Safety

5. **Vault backup encryption & auto-backup resolution (`vaultBackupService.ts`)** *(UI copy verified honest)*
   - **Evidence:** `mobile/src/native/vaultBackupService.ts:96-170` (`registeredCryptoPort = null`, `isAutoBackupEnabled()` returns `false`); `.haki` exports are SHA-256 signed JSON rather than encrypted containers. `SettingsVaultScreen.tsx` copy was audited and confirmed plain-English with zero misleading encryption or auto-backup claims; native encryption awaits future native crypto adapter approval.
   - **Effort:** `L` | **Risk:** High | **Owner approval required:** Yes (if adding a native crypto dependency or Android SAF folder permissions).
6. **Triage & fix ESLint baseline correctness errors (`32` → `0`)** *(Done in `e49c62e`)*
   - **Evidence:** Resolved all `32` React 19 hook correctness errors (`set-state-in-effect`: 17, `purity`: 13, `preserve-manual-memoization`: 2) without `eslint-disable` suppressions and lowered `mobile/eslint-baseline.json` to `0` errors / `299` warnings.
   - **Effort:** `M` | **Risk:** Medium | **Owner approval required:** No.
7. **Offline `ErrorUtils` local crash ring buffer** *(Done in `ebd8a6a`; device test pending)*
   - **Evidence:** Implemented `mobile/src/native/crashLog.ts` (50-entry `Paths.document/haki-crash-log.json` ring buffer) wired in `mobile/App.tsx` with pure Node tests in `phase2NativeCore.test.ts` (`11/11`).
   - **Effort:** `S` | **Risk:** Low | **Owner approval required:** No.
8. **Create `mobile/metro.config.js` with `inlineRequires` & measure startup TTI** *(Config added; TTI benchmark pending)*
   - **Evidence:** Added `mobile/metro.config.js` (`inlineRequires: true`); cold-start TTI benchmark awaits a release/dev build (`react-native-best-practices` guidance).
   - **Effort:** `S` | **Risk:** Low | **Owner approval required:** No (requires device timing check).

### Polish

9. **Eliminate remaining hardcoded colors & header padding drift** *(Done in `polish(tokens)`)*
   - **Evidence:** Replaced genuine UI chrome hex drift in `SlideToLogBar.tsx`, `MuscleBreakdownScreen.tsx`, and `ActiveWorkoutScreen.tsx:249` with `tokens.ts` palette values, and synced `TrainScreen.tsx:5` doc comment (`20` → `16`). Intentional `PosterStudioScreen` photo presets and `#000000` OLED Pocket Guard preserved.
   - **Effort:** `S` | **Risk:** Low | **Owner approval required:** No.
10. **Tactile & audio feel tuning (device-dependent)** *(`air_glide.wav` preload removed in `bf03d91`)*
    - **Evidence:** Legacy `haptics.ts`, `audio.ts`, and `audioMap.ts` have been retired and `air_glide.wav` preload removed (`4` active players in `tactile.ts`). Remaining decision (requires phone): whether to adjust `setLatch`/`restComplete` cues on device.
    - **Effort:** `S` | **Risk:** Low | **Owner approval required:** No (test audio/haptics on device).
11. **First closed-loop `/haki-ui-critique` pass (Dark Carbon, Daylight Paper, `font_scale 1.3`, WCAG 2.2 AA)**
    - **Evidence:** `.agents/skills/haki-ui-critique/SKILL.md` written; awaits `mobile-mcp` global config + Android emulator. Verify `accentInk` contrast, `maxFontSizeMultiplier`, and SC 2.5.7 drag-alternative taps.
    - **Effort:** `M` | **Risk:** Low | **Owner approval required:** No (requires emulator).

### Later

12. **Phased splits of oversized files via `/plan-split`**
    - **Evidence:** `mobile/src/screens/workout/ActiveWorkoutScreen.tsx` (~3,400 LOC), `mobile/src/state/activeSessionStore.ts` (2,828 LOC), `mobile/src/screens/import/SmartTextImportScreen.tsx` (~2,500 LOC), `mobile/src/instruments/KineticEquipmentRig.tsx` (2,238 LOC), `mobile/src/screens/history/PosterStudioScreen.tsx` (1,889 LOC), `mobile/src/screens/history/HistoryScreen.tsx` (~1,809 LOC). Split one file at a time with dedicated unit tests.
    - **Effort:** `L` | **Risk:** Medium | **Owner approval required:** No.
13. **Android release R8 / ProGuard minification & `missing_rules.txt` check**
    - **Evidence:** Cannot verify without an Android release Gradle/EAS AAB build.
    - **Effort:** `M` | **Risk:** Medium | **Owner approval required:** Yes (release build).
