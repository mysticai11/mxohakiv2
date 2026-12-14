---
name: haki-design-system
description: >-
  Use when designing or building HAKI screens, kit components, themes,
  typography, motion/Reanimated animations, expo-haptics tactile cues,
  expo-audio sound effects, or SVG icon/logo work. Enforces docs/DESIGN.md.
---

# HAKI Design System Skill

Read [`docs/DESIGN.md`](../../../docs/DESIGN.md) before modifying UI, motion, haptics, sound, or brand assets.

## Core Rules
- **Themes:** Support both Dark Carbon (`#0B0C0F`) and Daylight Paper (`#EBE6DC`) via `useTheme()` (`mobile/src/theme/tokens.ts`). Never use Signal Vermilion, neon accents, or glassmorphism.
- **Typography & Units:** Use `NATIVE_FONT_FAMILY` (`Fraunces`, `Inter`, `JetBrainsMono`) and `TABULAR_NUMS_STYLE` on all numbers/timers. Plain-English copy only.
- **Primitives:** Build from `mobile/src/kit/` (`TactilePressable`, `TactileButton`, `MachinedCard`, `DepthCard`, `RecessedWell`, `PhysicsSheetPortal`). Never use `<Modal`, `TouchableOpacity`, `android_ripple`, `BlurView`, `StyleSheet.absoluteFill*`, or `runOnJS(`.
- **Motion, Haptics & Audio:** Animate only `transform` and `opacity` on the UI thread via `SPRING_PRESETS` / `MOTION_DURATIONS` with `reduceMotion: ReduceMotion.System`. Route all haptics & audio through `mobile/src/native/tactile.ts` (never per-frame, always paired with a visual cue).
- **Icons & Marks:** Use `lucide-react-native` in UI (zero emoji icons). Build brand/app marks as clean geometric SVG verified from 16–512 px, with Android adaptive foreground + monochrome layers.
- **Accessibility & Contrast (WCAG 2.2 AA):** Maintain `>= 4.5:1` text contrast and `>= 3.0:1` UI/large-text contrast; pair `accent` (`#5E9474` / `#2F6D4F`) fills with `accentInk` (`#0B0C0F` / `#FAF8F4`) and primary CTAs with `ctaText`. Provide a single-tap/button alternative (SC 2.5.7) for every drag/scrub control (`SlideToLogBar`, `ScrubbableRail`, `PhysicsSheet` close button).

## Review Checklist for New UI Work
- [ ] Zero hardcoded palette hexes outside `tokens.ts` (both Dark Carbon & Daylight Paper verified).
- [ ] `TABULAR_NUMS_STYLE` on every numeric readout; `maxFontSizeMultiplier` on compact chrome.
- [ ] Touch targets `>= 44–48 dp` with `>= 8 dp` gaps between paired icon buttons, plus tap alternatives for drag controls.
- [ ] WCAG 2.2 AA contrast verified (`accentInk` on `accent`, `ctaText` on `ctaBg`, muted text legibility).
- [ ] All `withTiming` / `withSpring` calls honor `ReduceMotion.System` and Split-Node transform/opacity isolation.
- [ ] Toast/banner rows with trailing action buttons (`Undo`, `Retry`) give `flex: 1, flexShrink: 1, minWidth: 0` to the label and `flexShrink: 0` to the trailing button.
- [ ] Async Light/Dark loading states use `CalibratedLoader` (`CalibratedProgressRail` / `MachinedSkeletonWell`) rather than bare text-only states.
- [ ] Tactile cues go through `tactile.ts`, respect `hapticsEnabled`/`soundLevel`, and `check:parity` passes.
