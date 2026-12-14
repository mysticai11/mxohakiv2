# HAKI Mobile (`mobile/`) — Agent Instructions

HAKI is an offline-first strength-training and body-tracking Android/mobile app. Always read the relevant files before editing and verify every claim against the codebase.

## Verified Stack (`mobile/package.json` & `mobile/app.json`)
- **Framework:** Expo SDK 58 (`~58.1.2`), React Native `0.88.2`, React `19.3.0`, TypeScript `~6.0.3` (`strict: true` in `tsconfig.json`)
- **Runtime:** New Architecture (`newArchEnabled: true` / Fabric) + Hermes
- **State & Storage:** Zustand `^5.1.0` (`src/state/`), `expo-sqlite` `~58.0.18` (100% offline-only SQLite WAL v6 in `src/data/`)
- **Graphics, Animation & Gestures:** `@shopify/react-native-skia` `2.14.0`, `react-native-reanimated` `4.7.1`, `react-native-worklets` `0.13.0`, `react-native-gesture-handler` `~3.3.0`, `react-native-svg` `15.16.0`
- **Native Expo Modules:** `expo-audio`, `expo-document-picker`, `expo-file-system`, `expo-font`, `expo-haptics`, `expo-image-picker`, `expo-keep-awake`, `expo-linear-gradient`, `expo-media-library` (photo-only), `expo-notifications`, `expo-sharing`, `expo-splash-screen`, `expo-status-bar`

## Navigation & UI Architecture
- Navigation is **hand-rolled** in `src/navigation/AppNavigator.tsx` (3-tab mounted shell: `Train`, `Programs`, `History`, plus full-screen `ActiveWorkoutScreen` and `OnboardingScreen`), `src/navigation/Phase5OverlayHost.tsx` (overlay stack & Android `BackHandler`), and `src/kit/PhysicsSheet.tsx` (`PhysicsSheetPortal` via `src/state/sheetStore.ts`).
- **Do NOT introduce React Navigation or Expo Router (`src/app/`).**

## Commands (run inside `mobile/`)
- `npm run typecheck` — TypeScript check (`tsc --noEmit`)
- `npm run test:all` — All 14 `tsx` verification suites
- `npm run lint` — ESLint flat config (`eslint .`)
- `npm run check:parity` — Verify `.agents/skills/` and `.claude/skills/` mirrors are byte-for-byte identical
- `npm run hooks:install` (from repo root) — Point `core.hooksPath` to tracked `.githooks/`
- `npx expo install <package>` — Install SDK-compatible Expo packages (always commit `mobile/package-lock.json` and verify `npm ci --include=dev`)

## Non-Negotiable Invariants
1. **Canonical Domain:** `mobile/src/domain/` is the single zero-DOM source of truth (no external web mirror).
2. **SQLite Emergency Backup Parity:** Every table created in `src/data/migrations.ts` MUST be listed in `EMERGENCY_DUMP_TABLES` in `src/data/sqliteDatabase.ts`.
3. **Expo Packages & Lockfile:** Install Expo packages exclusively with `npx expo install` and commit `mobile/package-lock.json`. Do not add native dependencies or Android permissions without asking first.
4. **Native Android (CNG):** Expo manages native Android via CNG and `mobile/app.json`.
5. **Assets & Permissions:** Never overwrite Concept B icons in `mobile/assets/` (`icon.png`, `android-icon-*.png`, `splash-icon.png`, `favicon.png`) and preserve Android 13+ photo-only `expo-media-library` config (`granularPermissions: ["photo"]`, `isAccessMediaLocationEnabled: false`) in `mobile/app.json`.
6. **Settings Persistence Parity:** Every user-facing setting toggle or preference MUST persist through an `activeSessionStore` SQLite action, hydrate in `hydrate()`, appear in `EXPORTED_APP_SETTING_KEYS` (`vaultRepository.ts`), and be covered by a reload round-trip test — never mutate `usePreferencesStore` in RAM alone.

## Banned Patterns
- **Timer re-render bombs:** Never put `setInterval`-driven React state at the top level of large screens (`ActiveWorkoutScreen.tsx`). Isolate timers in `React.memo` leaf components (e.g., `RestVernierHairline`, `RestTimerPillLeaf`, `ActiveElapsedClock`) or Reanimated shared values.
- **Unsafe SKSL `pow()`:** Never call `pow()` on potentially negative values in SKSL (`VolumetricDepthCanvas.tsx` breaks on Adreno/Mali GPUs). Use `x * x` instead, and short-circuit `exp()` when energy/intensity is near zero.
- **Nested RNGH conflicts:** Never nest conflicting `GestureDetector` pan handlers inside `ScrollView` or `PhysicsSheet` drag zones without `activeOffsetX` / `failOffsetY` or `Gesture.Exclusive(pan, tap)` (`SlideToLogBar.tsx`). Keep sheet close buttons outside pan detectors.
- **Banned RN primitives:** Never use `<Modal`, `TouchableOpacity`, `android_ripple`, `BlurView`, `StyleSheet.absoluteFill*`, or `runOnJS(` in `mobile/src/` or `mobile/App.tsx`. Use `PhysicsSheet`, `TactilePressable`, `scheduleOnRN`, and explicit fill styles.

## Definition of Done
Run `/verify` (or the four commands: `check:parity`, `typecheck`, `test:all`, `lint:ratchet`) before saying "done":
1. `npm run check:parity` exits `0`
2. `npm run typecheck` exits `0`
3. `npm run test:all` exits `0` (all suites pass)
4. `npm run lint:ratchet` exits `0` (no new lint errors or warnings vs. `mobile/eslint-baseline.json`; regenerate `--update-baseline` **only** when counts go DOWN, never to hide new errors/warnings)
5. Zero banned RN primitives and `0 pow()` calls in `VolumetricDepthCanvas.tsx`
6. Note clearly whether UI/gesture/Skia changes were verified on an Android emulator or are unverified on device.

## Standing Rules for All Future Work
1. **Plan & Scope:** Plan before coding; keep diffs small; one concern per commit.
2. **File Size & Splits:** Never grow a file past ~800 LOC; extract helpers/components instead. Split existing oversized files (`ActiveWorkoutScreen.tsx`, `activeSessionStore.ts`, `SmartTextImportScreen.tsx`, `KineticEquipmentRig.tsx`, `PosterStudioScreen.tsx`, `HistoryScreen.tsx`) ONLY in separate, test-backed steps — never mixed with features.
3. **Domain Discipline:** Keep `mobile/src/domain/` zero-DOM (no React, RN, or SQLite imports).
4. **Verification Gate:** Before saying "done", `typecheck`, `test:all`, `lint`, and `check:parity` must run and report exact counts.
5. **Device Verification:** UI, gesture, or Skia changes require an emulator check (`mobile-mcp` or `.maestro/`) OR an explicit `"not verified on device"` note.
6. **Native Dependencies & Permissions:** Ask the user before adding any new native dependency or Android permission.
7. **Lessons Learned Discipline:** Whenever corrected on a mistake, add a one-line entry under **Lessons Learned** below so it is not repeated.
8. **Handoff Discipline:** Before finishing any task, update `docs/AGENT_HANDOFF.md`.
9. **Design System:** UI, motion, haptic and sound work: follow the `haki-design-system` skill and `docs/DESIGN.md`.

## Lessons Learned
- Leaf-isolate `useRestTimer()` (`RestVernierHairline`, `RestTimerPillLeaf`) so 250 ms timer ticks never re-render `ActiveWorkoutScreen`.
- Always mirror new `migrations.ts` tables into `EMERGENCY_DUMP_TABLES` (`sqliteDatabase.ts`).
- Never declare unused `FOREGROUND_SERVICE*` permissions in `mobile/app.json`.
- `.git/hooks/*` scripts must resolve the repo root via `git rev-parse --show-toplevel`, not relative to `BASH_SOURCE[0]`.
- Use `MediaLibrary.Asset.create(uri)` instead of deprecated `MediaLibrary.createAssetAsync` in Expo SDK 58.
- Pin `SESSION COMPLETE` / bottom action bars outside `<ScrollView>` above `bottomStatusDock`, and give `flex: 1, flexShrink: 1` to toast text beside an `Undo` action.
- Use `useState(() => Date.now())` (never `useMemo(() => Date.now(), [])`) for render-pure timestamps, and pass `reduceMotion: ReduceMotion.System` on all `withTiming`/`withSpring` calls.
