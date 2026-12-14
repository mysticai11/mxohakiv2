---
name: haki-brand-icon
description: >-
  Use when inspecting, auditing, or regenerating app icons, Android adaptive
  layers, splash assets, or geometric brand marks in mobile/assets/ and
  mobile/app.json. Preserves the Concept B icon pack unless approved.
---

# HAKI Brand & Icon Skill

Read `mobile/app.json` and inspect `mobile/assets/` before touching any icon, splash, or brand mark file.

## Hard Invariants
- **Concept B Protection:** **NEVER overwrite** the existing Concept B icon pack (`mobile/assets/icon.png`, `mobile/assets/android-icon-foreground.png`, `mobile/assets/android-icon-background.png`, `mobile/assets/android-icon-monochrome.png`, `mobile/assets/splash-icon.png`, `mobile/assets/favicon.png`) unless the owner explicitly approves replacing it.
- **Splash Theme Alignment:** `expo-splash-screen` in `mobile/app.json` MUST use a PNG asset (`./assets/splash-icon.png`), never SVG, with `backgroundColor: "#EBE6DC"` (`DAYLIGHT_PAPER_PALETTE.bg`) and `dark.backgroundColor: "#0B0C0F"` (`DARK_CARBON_PALETTE.bg`).
- **Aesthetic Fit:** Swiss machined-instrument geometry (precision angles, calibrated hairlines, zero noisy gradients, zero AI image-generator artifacts for final marks).

## Icon & Adaptive Asset Standards
- **SVG-First Source of Truth:** Author or refine geometric brand marks as clean SVG (`viewBox` integer grid) before exporting raster PNGs. Test legibility across sizes from `16 px` (favicon/small badge) up to `512 px` (Play Store listing).
- **Android Adaptive Icon Geometry (`mobile/app.json`):**
  - Master canvas: `108×108 dp` (exported high-res PNG, e.g., `1024×1024 px`).
  - Critical foreground artwork MUST stay inside the **`66×66 dp` circular safe zone** (~`61%` center diameter) so launcher masks (circle, squircle, teardrop) never clip edges.
  - Maintain `android-icon-monochrome.png` (clean 1-color silhouette) alongside `foreground` and `background` for Android 13+ Material You themed icons.
- **PROPOSED Play Store & Export Deliverables:** When preparing a release brand refresh (with owner approval), export `512×512` high-res Play Store icon PNG and verify light/dark launcher Contrast against `#EBE6DC` and `#0B0C0F`.
- **Local Tooling Note:** `svgo` and `inkscape` are not installed on this Windows machine, while the global `logo-design` skill's `render_png.py` works locally via headless `chrome` for SVG→PNG rendering and visual concept sheets (always run a Concept Checkpoint before overwriting `mobile/assets/`).

## Review Checklist
- [ ] Concept B files in `mobile/assets/` untouched unless explicitly approved.
- [ ] Light splash `#EBE6DC` and dark splash `#0B0C0F` intact in `mobile/app.json`.
- [ ] Adaptive foreground stays inside `66/108 dp` safe zone with clean monochrome silhouette.
