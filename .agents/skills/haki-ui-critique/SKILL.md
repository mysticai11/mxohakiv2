---
name: haki-ui-critique
description: >-
  Use when visually auditing HAKI mobile UI screens via screenshots and
  accessibility trees on Android emulator or device (Dark Carbon, Daylight Paper,
  font scale 1.3, touch targets, and WCAG 2.2 AA contrast).
---

# HAKI UI Critique Skill (`/haki-ui-critique`)

Read [`docs/DESIGN.md`](../../../docs/DESIGN.md) and `mobile/src/theme/tokens.ts` before starting a visual critique.

## Prerequisites & Environment Reality
- Requires a running Android emulator or USB-debugging device plus `mobile-mcp` (configured globally in `~/.gemini/config/mcp_config.json`) and/or `adb`.
- **Current Environment Note:** `adb` is not currently on PATH in this environment. If no emulator/device is attached, **stop the visual phase immediately** and mark visual/device items **`UNVERIFIED on device`** — never guess how a screen looks from code alone.
- Keep any temporary captured screenshots in `.tmp/` (git-ignored) and delete them before committing.

## Closed-Loop Audit Protocol
Capture and inspect each target screen across **all 3 stress states**:
1. **Dark Carbon (`#0B0C0F`):** Verify `L0 → L1 → L2 → L3` depth hierarchy, `topSpecularLip`, hairline dividers, `accent` (`#5E9474`) / `copper` (`#D48754`) restraint, and zero raw non-token colors.
2. **Daylight Paper (`#EBE6DC`):** Verify crisp daylight surfaces (`#FAF8F4` / `#FFFFFF`), `#171614` ink contrast, muted text readability (`#4B4742` / `#5B564E`), and light-mode card shadows.
3. **Android `font_scale 1.3` (`PROPOSED` Accessibility Stress Check):** Toggle system font scale up (`1.3`) to verify no clipped labels, truncated numbers, or overlapping controls, while compact chrome uses `maxFontSizeMultiplier` caps (`1.2–1.35`).

## Accessibility & Luxury Checklist
- [ ] **Touch Targets:** Interactive elements `>= 44–48 dp`; paired icon buttons separated by `>= 8 dp` so `hitSlop` zones never overlap.
- [ ] **Contrast (WCAG 2.2 AA):** `>= 4.5:1` normal text, `>= 3.0:1` large text & UI borders/icons; `accentInk` paired with `accent` (`#0B0C0F` dark / `#FAF8F4` light).
- [ ] **Dragging Alternative (WCAG 2.2 SC 2.5.7):** Drag/scrub controls (`SlideToLogBar`, `ScrubbableRail`, `PhysicsSheet`) have a working single-tap or button equivalent.
- [ ] **Typography & Copy:** `TABULAR_NUMS_STYLE` on all counters/timers/weights; plain-English UI copy (no `MRV`, `SQLite`, `SHA-256`, `dry-run`); zero emoji icons.
- [ ] **Render Safety:** Zero banned primitives (`<Modal`, `TouchableOpacity`, `android_ripple`, `BlurView`, `StyleSheet.absoluteFill*`, `runOnJS(`).

## Output Format
Report findings grouped as **Blocker / High / Medium / Low** with exact `mobile/src/...` file:line references and whether each item was **Verified with screenshot** or **UNVERIFIED on device**.
