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
import { EXERCISE_CATALOG, getAllExercises } from '../domain';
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
