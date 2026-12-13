---
name: skia-sksl-safety
description: Rules and pre-merge checklist for @shopify/react-native-skia 2.14 shaders and canvases in HAKI.
---

# Skia & SKSL Safety in HAKI

## Hard GPU Rules (Adreno / Mali Android Safety)
1. **ZERO `pow()` calls on potentially negative values** (`mobile/src/motion/VolumetricDepthCanvas.tsx`):
   - Negative bases in `pow(x, y)` cause black screens / undefined NaN output on Adreno & Mali GPUs.
   - Always use explicit multiplication (`bloomDelta * bloomDelta`, `skyFalloff * skyFalloff`) instead of `pow(..., 2.0)`.
2. **Short-circuit heavy math at rest:**
   - Guard `exp()` / radial wave loops behind `if (uEnergy > 0.004)` and `if (uBloomInt > 0.004)` so mid-tier Android GPUs stay idle when the user isn't touching or committing a set.
3. **Low-luminance budget:**
   - Keep touch micro-glow subtle (peak alpha `0.050` dark / `0.062` light) and honor the `staticBackground` low-power switch in `mobile/App.tsx`.
4. **Canvas & `SkImage` lifecycle (`WavefrontThemeReveal.tsx`):**
   - Unmount the snapshot `<Canvas>` **before** calling `SkImage.dispose()`, and never create `<Canvas>` inside list rows (`FlatList`/`ScrollView` items).

## Pre-Merge Checklist
- [ ] `Select-String -Path mobile\src\motion\VolumetricDepthCanvas.tsx -Pattern "\bpow\("` returns `0` matches.
- [ ] New runtime shaders guard `exp()` / `inversesqrt()` / division with `max(..., 0.001)` and uniform thresholds.
- [ ] Any `SkImage` / offscreen surface is explicitly disposed after `<Canvas>` unmount.
- [ ] Marked "verified on emulator" or explicitly "not verified on device".
