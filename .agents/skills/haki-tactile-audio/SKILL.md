---
name: haki-tactile-audio
description: >-
  Use when adding or changing tactile haptics (expo-haptics) or mechanical UI
  sound effects (expo-audio) in mobile/src/. Enforces routing through
  mobile/src/native/tactile.ts, <300ms assets, and user setting toggles.
---

# HAKI Tactile & Audio Skill

Read `mobile/src/native/tactile.ts` and [`docs/DESIGN.md`](../../../docs/DESIGN.md) §§7–8 before adding or editing any haptic or sound cue. *(This skill intentionally merges haptics and sound because HAKI coordinates both in one facade: `tactile.ts`.)*

## Non-Negotiable Rules
- **Single Screen Facade:** Trigger all haptics and UI audio exclusively via `tactile.*` in `mobile/src/native/tactile.ts` (`navTap`, `toggleSnap`, `magneticSnap`, `glide`, `setLatch`, `restComplete`, `hydraulicRelease`, `calibrationStep`, `validationReject`, `scrubDetent`, `previewSoundLevel`). Never import `expo-haptics` or `expo-audio` directly inside screens or kit components.
- **Respect User Toggles:** All cues must honor `usePreferencesStore` settings surfaced in `mobile/src/screens/settings/SettingsVaultScreen.tsx`:
  - `hapticsEnabled` (`TactileSwitch`)
  - `soundLevel` (`ScrubbableRail`: `off` = `0.0`, `subtle` = `0.45`, `crisp` = `0.78`)
- **Spotify / Music Safety:** Preserve `TACTILE_AUDIO_MODE` (`interruptionMode: 'mixWithOthers'`, `interruptionModeAndroid: 'mixWithOthers'`, `playsInSilentMode: false`, `shouldPlayInBackground: false`). UI clicks must never pause or duck the user's background music.
- **Preload, Lazy Require & Guarded Retrigger:** Keep `tactile.ts` Node test-runner safe (no top-level `require('*.wav')`; lazy-load inside `preload()`). Preserve cooldowns (`70 ms` global, `24 ms` spinTick) and `35 ms` in-flight audio guard. Never fire haptics per animation frame.
- **Sound Asset Hygiene (`mobile/assets/audio/`):** All UI sound effects MUST be **under `300 ms`**, preloaded, loudness-normalized, and trimmed with smooth faded tails to prevent clicks/pops. Note that `air_glide.wav` is currently preloaded as `glidePlayer` but intentionally muted in `glide()` and `hydraulicRelease()`.
- **Paired Visual Cue:** Every haptic/audio trigger must accompany a visible state transition at the exact moment of change.
- **Legacy Modules:** `mobile/src/native/haptics.ts`, `mobile/src/native/audio.ts`, and `mobile/src/assets/audioMap.ts` remain only for `SoundLevel` type re-export (`activeSessionStore.ts`) and `phase2NativeCore.test.ts`. Do not add new importers.

## PROPOSED Intent Mapping (Check Before Changing `tactile.ts`)
- **PROPOSED Semantic Alignment:** `docs/DESIGN.md` §7 notes a target hardware feel where steppers = `selection`, set log = `success` notification, PR & rest end = `heavy` impact, invalid input = `error`. Currently `tactile.ts` uses `medium`/`success` for `setLatch` and `selection` + `95 ms` `impactLight` for `restComplete` (never `pr_chime`). Keep current cues unless an approved polish PR updates and tests `tactile.ts` on device.

## Review Checklist
- [ ] New UI cue calls `tactile.*`, never raw `expo-haptics` or `expo-audio`.
- [ ] Any new WAV in `mobile/assets/audio/` is `< 300 ms`, loudness-normalized, faded at tail, and lazy-loaded in `preload()`.
- [ ] Respects `hapticsEnabled`, `soundLevel`, cooldowns, and `TACTILE_AUDIO_MODE`.
- [ ] Tactile feel and non-interruption verified with music playing on a real device (or marked `UNVERIFIED on device`).
