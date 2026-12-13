# HAKI Design System

Derived strictly from `mobile/src/theme/tokens.ts`, `mobile/src/motion/tokens.ts`, `mobile/src/kit/`, `mobile/src/native/tactile.ts`, `mobile/src/native/haptics.ts`, `mobile/src/native/audio.ts`, `mobile/src/assets/audioMap.ts`, and `mobile/app.json`.

---

## 1. Design Principles (Swiss Machined-Instrument Direction)
- **4-Level Architectural Depth:** `L0` deep canvas (`bg`) → `L1` primary machined card (`surface`) → `L2` elevated sheets & dock (`elevated`) → `L3` recessed wells & slider tracks (`well`).
- **Tactile Materiality:** `1dp` top inner specular lip (`topSpecularLip`) on cards/sheets, `1dp` inner top shadow + bottom lip on recessed wells, structural hairline dividers (`hairline`), and nested corners via `concentricRadius(outerRadius, padding)`.
- **Instrument Restraint:** Calm negative space, `tabular-nums` (`TABULAR_NUMS_STYLE`) on all weights/reps/timers, plain-English layman copy, `44–48 dp` minimum touch targets, zero decorative badge clutter.

---

## 2. Color Tokens (`mobile/src/theme/tokens.ts`)

| Role | Dark Carbon (`DARK_CARBON_PALETTE`) | Daylight Paper (`DAYLIGHT_PAPER_PALETTE`) |
| :--- | :--- | :--- |
| **L0 Canvas (`bg`)** | `#0B0C0F` | `#EBE6DC` |
| **L1 Surface (`surface`)** | `#14161C` (`['#181B22','#12141A']`) | `#FAF8F4` (`['#FFFFFF','#F7F4EC']`) |
| **L2 Elevated (`elevated`)** | `#1C1E24` (`['#22252D','#181A20']`) | `#FFFFFF` (`['#FFFFFF','#FAF8F4']`) |
| **L3 Recessed (`well`)** | `#090A0C` | `#E2DCD0` |
| **Text Primary** | `#F3F1EA` | `#171614` |
| **Text Secondary / Muted** | `rgba(243,241,234,0.72)` / `0.56` | `#4B4742` / `#5B564E` |
| **Tier-1 CTA (`ctaBg` / `ctaText`)** | `#F3F1EA` / `#0B0C0F` | `#171614` / `#FAF8F4` |
| **Earned Sage (`accent` / `accentBright`)** | `#5E9474` / `#6BBF94` | `#2F6D4F` / `#2A694B` |
| **Anodized Copper (`copper` / `copperText`)** | `#D48754` / `#E29E6E` | `#B85D2A` / `#9E4B1E` |
| **Warning / Danger** | `#E09860` / `#C23B45` (`#F0717A`) | `#9A561E` / `#A62F37` |
| **Borders (`border` / `hairline`)** | `rgba(243,241,234,0.085)` / `0.065` | `rgba(25,24,22,0.13)` / `0.10` |

---

## 3. Typography, Spacing, Radii & Elevation (`mobile/src/theme/tokens.ts`)
- **Bundled Static Fonts (`NATIVE_FONT_FAMILY`):** `Fraunces` (Regular 400, Medium 500, SemiBold 600), `Inter` (Regular 400, Medium 500, SemiBold 600, Bold 700), `JetBrainsMono` (Regular 400, Medium 500, SemiBold 600, Bold 700).
- **Type Scale (`TYPOGRAPHY`):**
  - `displayHero`: Fraunces SemiBold `30/36`, `-0.6` tracking
  - `displayTitle` / `displaySheet`: Fraunces SemiBold `22/28` / `21/26`
  - `cardTitle`: Inter SemiBold `16/21`
  - `body` / `bodyMedium`: Inter Regular/Medium `14/20`
  - `caption` / `micro`: Inter Medium `12/16` / Inter SemiBold `11/14`
  - `monoLarge` / `monoMedium` / `monoSmall`: JetBrainsMono `28/34`, `16/20`, `12/16` (all `tabular-nums`)
- **`SPACING`:** `xs: 4`, `sm: 8`, `md: 12`, `lg: 16`, `xl: 20`, `xxl: 24`, `xxxl: 32`, `screenHorizontal: 16`, `dockHeight: 58`, `miniBarHeight: 54`.
- **`RADII`:** `button: 15`, `buttonCompact: 14`, `chip: 12`, `well: 16`, `card: 22`, `cardCompact: 18`, `sheet: 26`, `dock: 22`, `round: 999` (never `999` pill capsules on primary CTAs).
- **Elevation:** `cardShadowOpacity` (`0.34` dark / `0.13` light), `elevatedShadowOpacity` (`0.48` dark / `0.20` light), `shadowColor` (`#000000` / `#171614`).

---

## 4. Component Conventions (`mobile/src/kit/`) & Layout Rules
- **Surface & Layout Kit:** `SafeScreen` (`useBottomDockClearance()`), `MachinedCard`, `DepthCard`, `RecessedWell`, `EmptySearchState`, `RootErrorBoundary`, `WidgetErrorBoundary`.
- **Interactive Controls:** `TactileButton`, `TactilePressable` (Split-Node Rule: outer `<Pressable>` owns layout/margins/`hitSlop`/accessibility; inner `<Animated.View>` owns only `transform` & `opacity`), `TactileSwitch`, `IconButton`, `ChoiceChip`, `FlywheelStepper`, `ScrubbableRail`, `OdometerNumber`, `PhysicsSheetPortal`, `SwipeableRow`, `DraggableReorderRow`.
- **Touch & A11y Rules:** Enforce `>= 44–48 dp` hit targets (`minHeight: 44` or `hitSlop`), `>= 8 dp` separation between paired icon buttons so `hitSlop` zones never overlap, `accessibilityRole`/`accessibilityLabel`, and `maxFontSizeMultiplier` caps (`1.2–1.35`) on compact chrome.

---

## 5. Must Never Appear (Banned Patterns)
- **Banned RN Primitives:** `<Modal`, `TouchableOpacity`, `android_ripple`, `BlurView`, `StyleSheet.absoluteFill*`, `runOnJS(` (use `PhysicsSheet`, `TactilePressable`, `scheduleOnRN`, explicit fill styles).
- **Visual & Copy Bans:** Signal Vermilion or neon accents, generic multi-hue gradients, glassmorphism blur overlays, emoji icons (use `lucide-react-native`), and internal jargon in UI copy (`MRV`, `SQLite`, `SHA-256`, `dry-run`).
- **GPU Shader Bans:** `pow()` on potentially negative values in SKSL (`VolumetricDepthCanvas.tsx` uses `x * x` and short-circuits `exp()` when energy/bloom <= `0.004`).

---

## 6. Motion Spec (`mobile/src/motion/tokens.ts`)
- **Current Implementation:**
  - `SPRING_PRESETS` (all set `reduceMotion: ReduceMotion.System`): `pressDown` (`680/38/0.5`, clamped), `pressReleaseQuick` (`520/30/0.56`), `pressReleaseHeavy` (`420/27/0.72`), `thumb` (`500/36/0.65`), `tilt` (`420/30/0.58`), `drum` (`520/38/0.55`, clamped), `recoil` (`430/28/0.72`), `settle` (`380/36/0.78`, clamped), `pop` (`480/24/0.66`).
  - `MOTION_DURATIONS`: `microPressMs: 160`, `navTabGlideMs: 200`, `overlayPushMs: 220`, `workoutRiseMs: 240`, `specularSweepMs: 290`, `wavefrontRevealMs: 460`, `themeCrossfadeFallbackMs: 200`, `scrollCancelMs: 35`, `flywheelTapMaxMs: 240`, `holdRepeatInitialMs: 360`, `holdRepeatIntervalMs: 85`.
  - `MOTION_THRESHOLDS`: `maxWaveDisplacementDp: 8`, `cardMaxTiltDeg: 1.4`, `cardPressTravelDp: 1.5`, `buttonPressTravelDp: 2.2`, `scrollCancelDp: 8`, `flywheelTapMaxDp: 6`, `swipeRevealMinDp: 12`, `viewportRecedeScale: 0.976`, `viewportRecedeRadius: 20`.
- **Target Standard for New Work:**
  - Animate only `transform` and `opacity` on the UI thread (Split-Node Rule).
  - Always pass `reduceMotion: ReduceMotion.System` to every `withTiming` and `withSpring` call.
  - Use `SPRING_PRESETS` and `MOTION_DURATIONS` tokens instead of ad-hoc values.

---

## 7. Haptics Map (`mobile/src/native/tactile.ts` & `haptics.ts`)
- **Current Implementation (all 328 UI call sites use `tactile.*`):**
  - `navTap` (143 calls) → `selection` | `validationReject` (62) → `error` | `magneticSnap` (32) → `light`
  - `hydraulicRelease` (24) → `selection` | `glide` (22) → `selection` | `setLatch` (21) → `medium` (`success` on PR)
  - `scrubDetent` (12) → `spin` (`24 ms` cooldown) | `calibrationStep` (4) → `selection`/`light` | `toggleSnap` (4) → `light`/`selection`
  - `restComplete` (1) → `selection` + `95 ms` delayed `impactLight`.
  - Cooldowns: `70 ms` global (`TACTILE_HAPTIC_GLOBAL_COOLDOWN_MS`), `24 ms` spinTick (`TACTILE_HAPTIC_SPIN_COOLDOWN_MS`). Gated by `preferencesStore.hapticsEnabled`.
- **Target Standard for New Work:**
  - Selection tick for steppers; `success` notification when a set logs; `heavy` impact for PRs and rest end; `error` for invalid input.
  - Never fire per-frame; always pair with a visual cue at state change; route strictly through `tactile.ts` and respect `hapticsEnabled`.

---

## 8. Sound Map (`mobile/src/native/tactile.ts`, `audio.ts`, `audioMap.ts`)
- **Current Implementation:**
  - `TACTILE_AUDIO_MODE`: `interruptionMode: 'mixWithOthers'`, `interruptionModeAndroid: 'mixWithOthers'`, `playsInSilentMode: false`, `shouldPlayInBackground: false`, `allowsRecording: false`.
  - Bundled WAVs (`mobile/assets/audio/`): `detent_tick.wav` (dual-voice `tickPool`), `steel_latch.wav`, `pr_chime.wav`, `air_glide.wav`, plus fallback/legacy `tick.wav`, `light.wav`, `medium.wav`, `heavy.wav`, `success.wav`.
  - Gain scaling (`TACTILE_SOUND_LEVEL_GAIN`): `off: 0.0`, `subtle: 0.45`, `crisp: 0.78`. Retrigger guard: `35 ms` (`TACTILE_PLAYER_INFLIGHT_GUARD_MS`).
- **Target Standard for New Work:**
  - Keep cues `< 300 ms`, preloaded, loudness-normalized with faded tails, gated by `soundLevel` (`Off / Subtle / Crisp`), non-interrupting (`mixWithOthers`), and routed solely through `tactile.ts`.

---

## 9. Observed Codebase Inconsistencies (Reported, Not Silently Changed)
1. **Tokens:** Remaining intentional non-token hexes in `screens/` are limited to `PosterStudioScreen.tsx` (Dark/Paper poster export presets) and `ActiveWorkoutScreen.tsx` (`#000000` OLED Pocket Guard overlay). Genuine UI chrome drift (`SlideToLogBar.tsx`, `MuscleBreakdownScreen.tsx`, `ActiveWorkoutScreen.tsx` lock icon) and the `TrainScreen.tsx` header doc comment (`16`) have been aligned.
2. **Motion:** Some `withTiming` calls omit `reduceMotion` (Reanimated 4 defaults omitted `reduceMotion` to `ReduceMotion.System`, and `ReducedMotionConfig` / `ReduceMotion.Never` have 0 occurrences, so it is not a bug). `AppNavigator.tsx` doc comment (`0.935`, `26`) was synced to `MOTION_THRESHOLDS` (`0.976`, `20`).
3. **Haptics:** Duplicate `haptics.ts` adapter exists alongside `tactile.ts` with separate cooldown state (`haptics.ts` only used in tests + stale JSDoc in `FlywheelStepper`/`TactileButton`). `setLatch` uses `medium`/`success` and `restComplete` uses `selection`+`impactLight` rather than `success`/`heavy`.
4. **Sound:** Duplicate `audio.ts`/`audioMap.ts` alongside `tactile.ts` (remaining only for `phase2NativeCore.test.ts`; `activeSessionStore.ts` now imports `SoundLevel` from `preferencesStore`). JSDoc comments in both match `0.0 / 0.45 / 0.78`. `air_glide.wav` is preloaded (`glidePlayer`) in `tactile.ts` but intentionally muted in `glide()` and `hydraulicRelease()`.
