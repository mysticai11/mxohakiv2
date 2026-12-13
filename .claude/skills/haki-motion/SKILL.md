---
name: haki-motion
description: >-
  Use when adding or tuning animations, springs, transitions, or Reanimated 4
  worklets in mobile/src/. Enforces SPRING_PRESETS, MOTION_DURATIONS,
  ReduceMotion.System, and Split-Node transform/opacity isolation.
---

# HAKI Motion Skill

Read [`docs/DESIGN.md`](../../../docs/DESIGN.md) §6, `mobile/src/motion/tokens.ts`, and existing `mobile/src/motion/` modules before writing animation code. For gestures and Skia shaders, defer to `rngh-fabric-gestures` and `skia-sksl-safety` rather than duplicating them here.

## Codebase Invariants
- **Runtime:** Reanimated `4.7.1`, `react-native-worklets` `0.13.0`, and React Native Gesture Handler `~3.3.0` on New Architecture (Fabric).
- **RNGH 3.3 Idiom:** HAKI uses the **`Gesture.Pan()` builder API** (12 call sites; 0 `usePanGesture` hooks). Keep new gestures consistent with `Gesture.Pan()` / `Gesture.Exclusive(...)` and cross-check `rngh-fabric-gestures`.
- **Worklet Thread Bridge:** Always import `scheduleOnRN` from `react-native-worklets`. Never use banned `runOnJS(`.
- **Split-Node & UI-Thread Rule:** Only animate `transform` and `opacity` on `<Animated.View>` (inner child of outer layout/hit-target `<Pressable>` per `mobile/src/kit/TactilePressable.tsx`). Never trigger layout thrashing (`width`/`height`/`margin`/`padding`) per frame.
- **Reduced Motion:** `SPRING_PRESETS` all pass `reduceMotion: ReduceMotion.System`, and omitted `reduceMotion` in Reanimated 4 defaults to `ReduceMotion.System`. Never pass `ReduceMotion.Never` without explicit justification.
- **Motion Tokens First:** Reuse `SPRING_PRESETS`, `MOTION_DURATIONS`, and `MOTION_THRESHOLDS` from `mobile/src/motion/tokens.ts` instead of ad-hoc inline numbers.
- **No Frame-Interval Leaks:** Never drive screen-level state via `setInterval` ticks (keep high-frequency timers leaf-isolated as in `RestTimerPillLeaf` / `RestVernierHairline` or Reanimated shared values).

## PROPOSED Guidelines (Verify on Hardware Before Locking)
- **PROPOSED Frequency Gate:** Reserve expressive overshoot/celebratory pops (`SPRING_PRESETS.pop` or `WAVEFRONT`) for high-significance events (PR completion, workout finish); keep high-frequency micro-interactions (steppers, chips, tabs) crisp and understated within `140–220 ms` (`microPressMs: 160`, `navTabGlideMs: 200`).
- **PROPOSED Mass Normalization:** When authoring brand-new physical spring configs outside `SPRING_PRESETS`, prefer `mass: 1` with explicit `stiffness` / `damping` derived from physical response targets, keeping `reduceMotion: ReduceMotion.System`.

## Review Checklist
- [ ] Motion tokens come from `mobile/src/motion/tokens.ts` (or documented `PROPOSED` additions).
- [ ] Only `transform` and `opacity` animate on the UI thread; outer `<Pressable>` owns layout and `hitSlop`.
- [ ] Zero `runOnJS(` calls, zero nested conflicting RNGH handlers, zero `ReduceMotion.Never`.
- [ ] Verified in `mobile/` on Android device/emulator or explicitly recorded as `UNVERIFIED on device`.
