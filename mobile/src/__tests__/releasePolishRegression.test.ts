/// <reference types="node" />
/**
 * HAKI Release Polish Regression Suite
 *
 * Verifies real production logic (zero mocks/stubs):
 * 1. Exercise Baselines muscle/search filtering + real SQLite/Zustand CRUD (`seedPR` on/off + clear).
 * 2. PR ledger `seedPR` merge (`selectPRLedgerEntries`) + `commitSmartImport` baseline PR seeding & lossless `undoImportBatch`.
 * 3. Sheet `×` dismiss isolation (`PhysicsSheet.tsx` & `Phase5OverlayHost.tsx`).
 * 4. `SlideToLogBar.tsx` pan offsets & tap coexistence (`activeOffsetX`, `failOffsetY`, `Gesture.Exclusive`).
 * 5. Poster Studio deterministic slug + timestamped PNG filename generation & fresh cache write helper.
 * 6. 360° Sculpted Anatomy turntable angle normalization, quadrant resolution, and multi-turn snapping.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { LATEST_SCHEMA_VERSION, runMigrations } from '../data/migrations';
import { VaultRepository } from '../data/vaultRepository';
import { createWebMemoryDatabase } from '../data/webMemoryDatabase';
import {
  computeMuscleBreakdown,
  createFullBody3DayProgram,
  EXERCISE_CATALOG,
  getAllExercises,
  getExerciseById,
  moveLiftInProgramDay,
  searchExercises,
  solveEquipmentRig,
  swap,
  type WorkoutRecord,
} from '../domain';
import { selectPRLedgerEntries } from '../domain/selectors/train';
import { parseWorkoutTextOffline } from '../domain/textImport';
import type { ExerciseBaseline } from '../domain/textImport/types';
import {
  normalizeAnatomyAngle,
  resolveAnatomyQuadrant,
  snapAnatomyAngleToQuadrant,
} from '../instruments/anatomyHelpers';
import { filterBaselineExercises } from '../screens/settings/baselineHelpers';
import {
  buildTimestampedPosterFilename,
  getPosterTargetSlug,
} from '../screens/shared/phase6Helpers';
import { useActiveSessionStore } from '../state/activeSessionStore';
import { clearPersistedPreferences } from '../state/preferencesStore';
import { DARK_CARBON_PALETTE, DAYLIGHT_PAPER_PALETTE } from '../theme/tokens';

type TestCase = { readonly name: string; readonly run: () => Promise<void> | void };
const tests: TestCase[] = [];

function assertEqual<T>(actual: T, expected: T, msg?: string): void {
  if (!Object.is(actual, expected)) {
    throw new Error(
      msg ?? `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
    );
  }
}

function assertOk(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

function test(name: string, run: () => Promise<void> | void): void {
  tests.push({ name, run });
}

async function createHydratedEnv(): Promise<VaultRepository> {
  clearPersistedPreferences();
  const db = createWebMemoryDatabase();
  const version = await runMigrations(db);
  assertEqual(version, LATEST_SCHEMA_VERSION, 'schema migrated to latest version');
  const repo = new VaultRepository(db);
  useActiveSessionStore.getState().bindRepository(repo);
  await useActiveSessionStore.getState().hydrate({ forcePreferences: true });
  return repo;
}

const MOBILE_SRC_ROOT = path.resolve(__dirname, '..');

test('1. Exercise Baselines filtering & SQLite/Zustand CRUD (save, seedPR toggle, clear)', async () => {
  const all = getAllExercises([]);
  assertOk(all.length >= EXERCISE_CATALOG.length, 'catalog loaded');

  const allFiltered = filterBaselineExercises(all, '', 'all');
  assertEqual(allFiltered.length, all.length, 'all filter returns full catalog');

  const armsFiltered = filterBaselineExercises(all, '', 'arms');
  assertOk(armsFiltered.length > 0, 'arms filter returns exercises');
  for (const ex of armsFiltered) {
    assertOk(
      ex.primaryMuscle === 'biceps' || ex.primaryMuscle === 'triceps',
      `arms filter should only include biceps/triceps, found ${ex.primaryMuscle} (${ex.name})`
    );
  }

  const chestBench = filterBaselineExercises(all, '  BENCH ', 'chest');
  assertOk(chestBench.length > 0, 'case-insensitive trimmed bench query finds chest bench exercises');
  assertOk(
    chestBench.every((e) => e.primaryMuscle === 'chest'),
    'chest filter isolates chest exercises'
  );

  // Real SQLite + Zustand CRUD round-trip
  const repo = await createHydratedEnv();
  const bench = all.find((e) => e.id === 'bench') ?? all[0]!;

  await useActiveSessionStore.getState().setManualExerciseBaseline({
    exerciseId: bench.id,
    weightKg: 100,
    reps: 5,
    seedPR: true,
  });

  const saved = useActiveSessionStore.getState().exerciseBaselines[bench.id];
  assertOk(saved !== undefined, 'manual baseline stored in Zustand');
  assertEqual(saved.workingWeightKg, 100, 'baseline workingWeightKg persisted');
  assertEqual(saved.workingReps, 5, 'baseline workingReps persisted');
  assertEqual(saved.seedPR, true, 'baseline seedPR persisted');

  // Re-hydrate from SQLite to prove durable persistence across cold launch
  useActiveSessionStore.setState({ exerciseBaselines: {} });
  useActiveSessionStore.getState().bindRepository(repo);
  await useActiveSessionStore.getState().hydrate({ forcePreferences: true });

  const reloaded = useActiveSessionStore.getState().exerciseBaselines[bench.id];
  assertOk(reloaded !== undefined, 'manual baseline survived SQLite cold re-hydrate');
  assertEqual(reloaded.workingWeightKg, 100, 'reloaded workingWeightKg matches');
  assertEqual(reloaded.seedPR, true, 'reloaded seedPR matches');

  // Update seedPR off
  await useActiveSessionStore.getState().setManualExerciseBaseline({
    exerciseId: bench.id,
    weightKg: 102.5,
    reps: 6,
    seedPR: false,
  });
  assertEqual(
    useActiveSessionStore.getState().exerciseBaselines[bench.id]?.seedPR,
    false,
    'seedPR updated to false'
  );
  assertEqual(
    useActiveSessionStore.getState().exerciseBaselines[bench.id]?.workingWeightKg,
    102.5,
    'workingWeightKg updated to 102.5'
  );

  // Clear baseline
  await useActiveSessionStore.getState().clearExerciseBaseline(bench.id);
  assertEqual(
    useActiveSessionStore.getState().exerciseBaselines[bench.id],
    undefined,
    'baseline removed from store'
  );
  useActiveSessionStore.getState().bindRepository(repo);
  await useActiveSessionStore.getState().hydrate({ forcePreferences: true });
  assertEqual(
    useActiveSessionStore.getState().exerciseBaselines[bench.id],
    undefined,
    'baseline removal persisted in SQLite'
  );
});

test('2. PR ledger seedPR merge + Smart Import baseline seeding & lossless undo', async () => {
  await createHydratedEnv();

  const seededMap: Record<string, ExerciseBaseline> = {
    bench: {
      exerciseId: 'bench',
      workingWeightKg: 100,
      workingReps: 5,
      workingSets: 3,
      loadMode: null,
      estimated1RmKg: 116.5,
      updatedAt: '2026-04-01T12:00:00.000Z',
      source: 'manual',
      importBatchId: null,
      seedPR: true,
    },
    barbell_row: {
      exerciseId: 'barbell_row',
      workingWeightKg: 80,
      workingReps: 8,
      workingSets: 3,
      loadMode: null,
      estimated1RmKg: 101.5,
      updatedAt: '2026-04-01T12:00:00.000Z',
      source: 'manual',
      importBatchId: null,
      seedPR: false,
    },
  };

  const ledger = selectPRLedgerEntries([], [], seededMap);
  assertEqual(ledger.length, 1, 'only seedPR:true baselines appear in PR ledger');
  assertEqual(ledger[0]?.exerciseId, 'bench', 'seeded bench merged into PR ledger');
  assertEqual(ledger[0]?.topWeightKg, 100, 'seeded PR weight matches');
  assertEqual(ledger[0]?.topReps, 5, 'seeded PR reps matches');

  // Seed an existing baseline first, then import a baseline batch with seedPR: true, then undo
  await useActiveSessionStore.getState().setManualExerciseBaseline({
    exerciseId: 'bench',
    weightKg: 80,
    reps: 8,
    seedPR: false,
  });

  const parsed = parseWorkoutTextOffline({
    rawText: 'Flat Barbell Bench Press 105kg x5\nBarbell Back Squat 140kg x5',
    defaultUnit: 'kg',
    anchorDateKey: '2026-04-10',
    customExercises: [],
    existingWorkouts: [],
  });
  assertOk(parsed.sessions.length > 0, 'baseline text parsed');

  const commitRes = await useActiveSessionStore.getState().commitSmartImport({
    mode: 'baseline',
    sessions: parsed.sessions,
    newCustomExercises: [],
    customIdByBlockId: {},
    seedPR: true,
    markTodayComplete: false,
    programId: null,
    programDayId: null,
  });

  assertOk(commitRes.baselinesUpdated >= 2, 'baselines updated from import');
  const postImportBaselines = useActiveSessionStore.getState().exerciseBaselines;
  const postImportPRs = selectPRLedgerEntries([], [], postImportBaselines);
  assertOk(
    postImportPRs.some((p) => p.exerciseId === 'bench' && p.topWeightKg === 105),
    'imported baseline with seedPR:true surfaced in PR ledger'
  );

  // Lossless Undo must restore original 80kg seedPR:false baseline
  const undone = await useActiveSessionStore.getState().undoImportBatch(commitRes.batchId);
  assertEqual(undone, true, 'undoImportBatch succeeded');
  const restored = useActiveSessionStore.getState().exerciseBaselines['bench'];
  assertOk(restored !== undefined, 'pre-existing bench baseline restored');
  assertEqual(restored.workingWeightKg, 80, 'original workingWeightKg restored after undo');
  assertEqual(restored.seedPR, false, 'original seedPR restored after undo');
});

test('3. Sheet close button isolation (outside GestureDetector pan area)', () => {
  const physicsSheetSrc = fs.readFileSync(
    path.join(MOBILE_SRC_ROOT, 'kit', 'PhysicsSheet.tsx'),
    'utf8'
  );
  const overlayHostSrc = fs.readFileSync(
    path.join(MOBILE_SRC_ROOT, 'navigation', 'Phase5OverlayHost.tsx'),
    'utf8'
  );

  const detectorCloseIdx = physicsSheetSrc.indexOf('</GestureDetector>');
  const closePressIdx = physicsSheetSrc.indexOf('accessibilityLabel="Close sheet"');
  assertOk(detectorCloseIdx !== -1, 'PhysicsSheet contains GestureDetector drag handle');
  assertOk(closePressIdx !== -1, 'PhysicsSheet renders accessible Close sheet button');
  assertOk(
    closePressIdx > detectorCloseIdx,
    'PhysicsSheet Close button must be placed OUTSIDE </GestureDetector> so pan never steals × taps'
  );

  assertOk(
    overlayHostSrc.includes('exercise_baseline_edit') &&
      overlayHostSrc.includes('settings_profile_edit'),
    'Phase5OverlayHost registers exercise_baseline_edit and settings_profile_edit sheets'
  );
});

test('4. SlideToLogBar pan offsets & tap coexistence invariants', () => {
  const slideSrc = fs.readFileSync(
    path.join(MOBILE_SRC_ROOT, 'screens', 'workout', 'SlideToLogBar.tsx'),
    'utf8'
  );

  assertOk(
    slideSrc.includes('.activeOffsetX([-6, 6])'),
    'SlideToLogBar configures .activeOffsetX([-6, 6])'
  );
  assertOk(
    slideSrc.includes('.failOffsetY([-18, 18])'),
    'SlideToLogBar configures .failOffsetY([-18, 18])'
  );
  assertOk(
    slideSrc.includes('Gesture.Exclusive(pan, tap)'),
    'SlideToLogBar composes Gesture.Exclusive(pan, tap)'
  );
});

test('5. Poster Studio slug & timestamped filename generation + fresh cache write', () => {
  const workoutSlug = getPosterTargetSlug({
    scope: 'day',
    workout: {
      id: 'w_1',
      profileId: 'default',
      name: 'Upper A (Heavy!)',
      dateKey: '2026-04-12',
      startTime: '2026-04-12T10:00:00.000Z',
      endTime: '2026-04-12T11:00:00.000Z',
      durationMinutes: 60,
      exercises: [],
    },
  });
  assertEqual(workoutSlug, 'haki-session-w_1-2026-04-12', 'day poster slug deterministic');

  const weekSlug = getPosterTargetSlug({
    scope: 'week',
    block: {
      id: 'week_2026-04-06',
      weekStartKey: '2026-04-06',
      weekEndKey: '2026-04-12',
      rangeLabel: 'Apr 6 – Apr 12',
      sessions: [],
      sessionCount: 4,
      activeDays: 4,
      totalSets: 48,
      totalVolumeKg: 24500,
      totalDurationMinutes: 220,
      totalPRs: 2,
      dayCells: [],
      topMuscles: [],
      topLifts: [],
      delta: {
        pct: null,
        label: 'First period',
        direction: 'baseline',
      },
    },
  });
  assertEqual(weekSlug, 'haki-week-2026-04-06', 'week poster slug deterministic');

  const fileA = buildTimestampedPosterFilename('haki-pr-bench.png  ', 1712928000000);
  const fileB = buildTimestampedPosterFilename('haki-pr-bench', 1712928000500);
  assertEqual(fileA, 'haki-pr-bench-1712928000000.png', 'trailing .png and whitespace stripped cleanly');
  assertOk(fileA !== fileB, 'distinct timestamps yield distinct cache filenames');

  const filesSrc = fs.readFileSync(path.join(MOBILE_SRC_ROOT, 'native', 'files.ts'), 'utf8');
  assertOk(
    filesSrc.includes('writeFreshPosterPng'),
    'native/files.ts implements writeFreshPosterPng fresh cache helper'
  );
});

test('6. 360° Sculpted Anatomy turntable angle wrap, quadrant resolution, and snapping', () => {
  assertEqual(normalizeAnatomyAngle(0), 0, '0 wraps to 0');
  assertEqual(normalizeAnatomyAngle(360), 0, '360 wraps to 0');
  assertEqual(normalizeAnatomyAngle(-90), 270, '-90 wraps to 270');
  assertEqual(normalizeAnatomyAngle(450), 90, '450 wraps to 90');
  assertEqual(normalizeAnatomyAngle(Number.NaN), 0, 'NaN normalizes safely to 0');

  assertEqual(resolveAnatomyQuadrant(0), 'front', '0 -> front');
  assertEqual(resolveAnatomyQuadrant(44.9), 'front', '44.9 -> front');
  assertEqual(resolveAnatomyQuadrant(45), 'right', '45 -> right');
  assertEqual(resolveAnatomyQuadrant(90), 'right', '90 -> right');
  assertEqual(resolveAnatomyQuadrant(135), 'back', '135 -> back');
  assertEqual(resolveAnatomyQuadrant(180), 'back', '180 -> back');
  assertEqual(resolveAnatomyQuadrant(225), 'left', '225 -> left');
  assertEqual(resolveAnatomyQuadrant(-90), 'left', '-90 -> left');
  assertEqual(resolveAnatomyQuadrant(315), 'front', '315 -> front');

  assertEqual(snapAnatomyAngleToQuadrant(35), 0, '35 snaps to 0');
  assertEqual(snapAnatomyAngleToQuadrant(60), 90, '60 snaps to 90');
  assertEqual(snapAnatomyAngleToQuadrant(350), 360, '350 snaps forward to 360 without jump-back');
  assertEqual(snapAnatomyAngleToQuadrant(-80), -90, '-80 snaps to -90');
});

test('7. Gym-fluent fuzzy exercise search matches abbreviations, multi-word queries, and typos', () => {
  const rdlHits = searchExercises('rdl', '', []);
  assertOk(
    rdlHits.some((e) => e.id === 'rdl' || e.name.toLowerCase().includes('romanian')),
    'rdl finds Romanian Deadlift'
  );

  const ohpHits = searchExercises('ohp', '', []);
  assertOk(
    ohpHits.some((e) => e.id === 'ohp' || e.name.toLowerCase().includes('overhead')),
    'ohp finds Overhead Press'
  );

  const dbPressHits = searchExercises('db press', '', []);
  assertOk(
    dbPressHits.some((e) => e.equipment === 'dumbbell' && e.name.toLowerCase().includes('press')),
    'db press finds dumbbell presses'
  );

  const typoBench = searchExercises('bnech', '', []);
  assertOk(
    typoBench.slice(0, 5).some((e) => e.name.toLowerCase().includes('bench')),
    'transposed typo bnech still finds Bench Press near top'
  );

  const typoLateral = searchExercises('latteral raise', '', []);
  assertOk(
    typoLateral.slice(0, 5).some((e) => e.name.toLowerCase().includes('lateral')),
    'typo latteral raise still finds Lateral Raise near top'
  );
});

test('8. Swap starting-load guardrails & adaptive cable stack 455 -> 5 kg shrink-back', () => {
  const nullSwap = swap.estimateSwapLoad({
    fromExerciseId: 'lateral_raise_db',
    toExerciseId: 'lateral_raise_machine',
    fromWorkingKg: null,
    fromReps: 12,
    nowDateKey: '2026-04-12',
  });
  assertEqual(nullSwap.startKg, null, 'null source working load must never fabricate a ratio load');

  const realSwap = swap.estimateSwapLoad({
    fromExerciseId: 'lateral_raise_db',
    toExerciseId: 'lateral_raise_machine',
    fromWorkingKg: 12,
    fromReps: 12,
    nowDateKey: '2026-04-12',
  });
  assertOk(
    realSwap.startKg !== null && realSwap.startKg > 0 && realSwap.startKg <= 100,
    `lateral_raise_db (12kg) -> machine must produce realistic weight, got ${String(realSwap.startKg)}`
  );

  const lateralMachine = getExerciseById('lateral_raise_machine') ?? null;
  const clamped = swap.clampReasonableStartingWeightKg(lateralMachine, 455);
  assertOk(
    clamped !== null && clamped <= 140,
    `isolation machine starting load must be clamped well below 455 kg, got ${String(clamped)}`
  );

  // Cable stack: extreme 455 kg -> immediate drop to 5 kg must cleanly reset to slot 1 with 5 kg step
  const highStack = solveEquipmentRig(
    { id: 'cable_fly', name: 'Cable Fly', equipment: 'cable' },
    455,
    'kg'
  );
  assertEqual(highStack.classification.rigType, 'cable_stack', 'cable exercise classified as cable_stack');
  assertOk(highStack.stackTotalSlots <= 60, 'extreme stack capped safely at <= 60 slots');

  const lowStack = solveEquipmentRig(
    { id: 'cable_fly', name: 'Cable Fly', equipment: 'cable' },
    5,
    'kg'
  );
  assertEqual(lowStack.stackStepDisplay, 5, 'light cable loads (< 50 kg) use 5 kg plate steps');
  assertEqual(lowStack.stackSlotIndex, 1, '5 kg locks cleanly at slot 1');
  assertEqual(lowStack.stackTotalSlots, 15, 'stack shrinks cleanly back to standard 15-slot tower');
});

test('9. Dual-record computeMuscleBreakdown returns both Est. 1RM and heaviest single lift with dates', () => {
  const workouts: readonly WorkoutRecord[] = [
    {
      id: 'w_rep_pr',
      profileId: 'default',
      name: 'Push A',
      dateKey: '2026-04-08',
      startTime: '2026-04-08T10:00:00.000Z',
      endTime: '2026-04-08T11:00:00.000Z',
      durationMinutes: 60,
      exercises: [
        {
          id: 'ex_1',
          exerciseId: 'bench',
          name: 'Flat Barbell Bench Press',
          sets: [
            { id: 's1', setNumber: 1, setType: 'working', weightKg: 100, reps: 10, isCompleted: true },
            { id: 's2', setNumber: 2, setType: 'working', weightKg: 100, reps: 8, isCompleted: true },
          ],
        },
      ],
    },
    {
      id: 'w_heavy_single',
      profileId: 'default',
      name: 'Push Heavy',
      dateKey: '2026-04-11',
      startTime: '2026-04-11T10:00:00.000Z',
      endTime: '2026-04-11T11:00:00.000Z',
      durationMinutes: 60,
      exercises: [
        {
          id: 'ex_2',
          exerciseId: 'bench',
          name: 'Flat Barbell Bench Press',
          sets: [
            { id: 's3', setNumber: 1, setType: 'working', weightKg: 120, reps: 1, isCompleted: true },
          ],
        },
      ],
    },
  ];

  const breakdown = computeMuscleBreakdown({
    workouts,
    recoveryMap: {},
    anchorDateKey: '2026-04-12',
  });
  const chest = breakdown.entries.find((e) => e.muscle === 'chest');
  assertOk(chest !== undefined, 'chest entry present');
  assertEqual(chest.weeklySets, 3, '3 working chest sets in last 7 days');
  assertOk(chest.bestE1rm !== null, 'bestE1rm populated');
  assertEqual(chest.bestE1rm.weightKg, 100, 'bestE1rm comes from 100x10 rep PR');
  assertEqual(chest.bestE1rm.reps, 10, 'bestE1rm reps = 10');
  assertEqual(chest.bestE1rm.dateKey, '2026-04-08', 'bestE1rm preserves exact date');
  assertOk(chest.heaviestLift !== null, 'heaviestLift populated');
  assertEqual(chest.heaviestLift.weightKg, 120, 'heaviestLift comes from 120x1 heavy single');
  assertEqual(chest.heaviestLift.reps, 1, 'heaviestLift reps = 1');
  assertEqual(chest.heaviestLift.dateKey, '2026-04-11', 'heaviestLift preserves exact date');
});

test('10. Exact multi-row moveLiftInProgramDay reorders across arbitrary indices cleanly', () => {
  const program = createFullBody3DayProgram('2026-04-01');
  const firstDay = program.days[0]!;
  const originalIds = firstDay.lifts.map((l) => l.exerciseId);
  assertOk(originalIds.length >= 4, 'default Full Body A has at least 4 lifts');

  const movedDown = moveLiftInProgramDay(program, firstDay.id, 0, 3);
  const downIds = movedDown.days[0]!.lifts.map((l) => l.exerciseId);
  assertEqual(downIds[3], originalIds[0], 'moving index 0 -> 3 places former index 0 at index 3');
  assertEqual(downIds[0], originalIds[1], 'former index 1 shifts up to index 0');

  const movedUp = moveLiftInProgramDay(movedDown, firstDay.id, 3, 1);
  const upIds = movedUp.days[0]!.lifts.map((l) => l.exerciseId);
  assertEqual(upIds[1], originalIds[0], 'moving index 3 -> 1 places lift at index 1');
  assertEqual(upIds[0], originalIds[1], 'index 0 remains untouched');
});

test('11. V3 Theme & SKSL invariants (Warm Ivory Paper, Mineral Sage/Copper preserved, 0 Signal Vermilion, 0 pow())', () => {
  assertEqual(DARK_CARBON_PALETTE.bg, '#0B0C0F', 'Dark Carbon #0B0C0F preserved');
  assertEqual(DARK_CARBON_PALETTE.accent, '#5E9474', 'Dark Mineral Sage preserved');
  assertEqual(DARK_CARBON_PALETTE.copper, '#D48754', 'Dark Anodized Copper preserved');
  assertEqual(DAYLIGHT_PAPER_PALETTE.bg, '#EBE6DC', 'Warm Ivory Paper canvas #EBE6DC');
  assertEqual(DAYLIGHT_PAPER_PALETTE.surface, '#FAF8F4', 'Warm Ivory Paper surface #FAF8F4');
  assertEqual(DAYLIGHT_PAPER_PALETTE.accent, '#2F6D4F', 'Light Mineral Sage preserved');
  assertEqual(DAYLIGHT_PAPER_PALETTE.copper, '#B85D2A', 'Light Anodized Copper preserved');

  const tokensSrc = fs.readFileSync(path.join(MOBILE_SRC_ROOT, 'theme', 'tokens.ts'), 'utf8');
  assertOk(
    !/#FF5232|#D9381E/i.test(tokensSrc),
    'tokens.ts must NEVER introduce Signal Vermilion (#FF5232 / #D9381E)'
  );

  const canvasSrc = fs.readFileSync(
    path.join(MOBILE_SRC_ROOT, 'motion', 'VolumetricDepthCanvas.tsx'),
    'utf8'
  );
  assertOk(!canvasSrc.includes('pow('), 'VolumetricDepthCanvas.tsx must have 0 pow() calls');
  assertOk(
    canvasSrc.includes('bloomDelta * bloomDelta'),
    'VolumetricDepthCanvas.tsx must preserve bloomDelta * bloomDelta SKSL fix'
  );
});

async function main(): Promise<void> {
  let passed = 0;
  for (const tc of tests) {
    try {
      await tc.run();
      passed += 1;
      console.log(`PASS  ${tc.name}`);
    } catch (err) {
      console.error(`FAIL  ${tc.name}`);
      console.error(err instanceof Error ? err.stack ?? err.message : String(err));
      process.exitCode = 1;
    }
  }
  console.log(`\nRelease Polish Regression Suite: ${passed}/${tests.length} passed.`);
}

void main();
