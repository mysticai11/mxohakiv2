---
name: plan-split
description: >-
  Slash-command workflow (/plan-split) that inspects an oversized HAKI file
  (>800 LOC) and proposes small, test-backed extraction steps without editing
  any files.
---

# `/plan-split` — Read-Only Refactor Planner

Propose small, single-concern, test-backed extraction steps for an oversized HAKI file (`ActiveWorkoutScreen.tsx`, `activeSessionStore.ts`, `SmartTextImportScreen.tsx`, `KineticEquipmentRig.tsx`, `PosterStudioScreen.tsx`, or `HistoryScreen.tsx`). **Never edit files.**

## Steps
1. Read the target file's imports, state/store selectors, subcomponents, and style blocks.
2. Identify cohesive, low-coupling seams (e.g., pure helpers, leaf `React.memo` subviews, or sheet bodies).
3. Output a numbered extraction plan where each step is `< 300 LOC`, preserves 100% behavior, and specifies the exact `/verify` checks to run after each step.
