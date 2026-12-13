---
name: polish-feature
description: >-
  Use when polishing an existing HAKI screen or component in mobile/src/ through
  a strict plan, small focused edit, verification gate, and visual/device review
  loop without adding scope or breaking invariants.
---

# Polish Feature Workflow (`/polish-feature`)

Run a disciplined, single-concern polish pass on an existing HAKI screen or component in `mobile/src/`.

## Procedure
1. **Read Context First:**
   - Read `mobile/AGENTS.md`, `docs/DESIGN.md`, and `docs/AGENT_HANDOFF.md`.
   - Inspect only the target files in `mobile/src/` (check line count; never grow an already oversized file past `~800 LOC` — run `/plan-split` first if splitting is required).
2. **Confirm Guardrails Before Editing:**
   - No new native dependencies or Android permissions without explicit owner approval.
   - No banned RN primitives (`<Modal`, `TouchableOpacity`, `android_ripple`, `BlurView`, `StyleSheet.absoluteFill*`, `runOnJS(`).
   - If the polish involves motion, load `haki-motion`; if haptics/sound, load `haki-tactile-audio`; if Skia/RNGH, load `skia-sksl-safety` / `rngh-fabric-gestures`.
3. **Apply Minimal Focused Diff:**
   - Fix one clear UI/UX, token, typography, accessibility, or motion issue per commit. Keep layout parity intact between Dark Carbon and Daylight Paper.
4. **Run Static & Domain Gates (`/verify`):**
   - Repo root: `scripts/check-domain-parity.sh` (Windows: Git Bash)
   - `mobile/`: `typecheck`, `test:all`, `lint:ratchet` (all sequential; never add lint errors/warnings above `mobile/eslint-baseline.json`).
5. **Visual & Device Critique (`haki-ui-critique`):**
   - Capture and critique Dark Carbon, Daylight Paper, and `font_scale 1.3` via `mobile-mcp` / `adb` if an emulator/device is available; otherwise mark visual/gesture/motion checks explicitly as **`UNVERIFIED on device`**.
6. **Handoff:**
   - Update `docs/AGENT_HANDOFF.md` with exact commit hash, check results, and any remaining `UNVERIFIED` items before reporting completion.
