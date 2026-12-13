/**
 * HAKI Native Phase 2 Automated Verification Suite
 *
 * Covers:
 * - Schema v5 migrations + pre-migration hook invocation + PRAGMA user_version = 5
 * - VaultRepository deterministic ordering, .haki v4 SHA-256 export, tamper rejection, legacy restore
 * - preferencesStore 3-step sound lockstep, forced restore hydration, avatar cleanup hook
 * - activeSessionStore write-through logging, Set 1 -> Set 2 carry-forward, 1..200 rep clamp,
 *   bodyweight sync, atomic Edit Session + Undo, lossless import batch undo, wipe-safe resetAllData,
 *   monotonic factsVersion
 * - sheetStore root-portal stack coordination (open / replace / goBack / closeAll)
 * - haptics unified 70 ms global cooldown, 24 ms spinTick cadence, preference gating, silent failure
 * - audio mixWithOthers + playsInSilentMode: false, preload guard, 0.0 / 0.62 / 1.0 gain scaling,
 *   seekTo(0) replay reset across 100 taps, playSoundPreview(level), unloadAudioCues cleanup
 */

import { LATEST_SCHEMA_VERSION, runMigrations } from '../data/migrations';
import { VaultRepository } from '../data/vaultRepository';
import { createWebMemoryDatabase } from '../data/webMemoryDatabase';
import { parseWorkoutTextOffline } from '../domain/textImport';
import {
  clearCrashLog,
  installGlobalCrashHandlers,
  MAX_CRASH_LOG_ENTRIES,
  readCrashLog,
  recordCrashEntry,
  resetCrashLogForTesting,
  setCrashLogStorageForTesting,
} from '../native/crashLog';
import {
  resetRestTimerServiceForTesting,
  restTimerService,
  setNotificationsModuleForTesting,
  type NotificationsModuleLike,
} from '../native/restTimerService';
import {
  resetTactileStateForTest,
  resolveTactileVolume,
  setTactileTestHooks,
  tactile,
  TACTILE_AUDIO_MODE,
  TACTILE_HAPTIC_GLOBAL_COOLDOWN_MS,
  TACTILE_HAPTIC_SPIN_COOLDOWN_MS,
  type TactileAssetSlot,
  type TactileAudioDriver,
  type TactileAudioModeConfig,
  type TactileHapticDriver,
  type TactilePlayerLike,
} from '../native/tactile';
import { useActiveSessionStore } from '../state/activeSessionStore';
import {
  clearPersistedPreferences,
  registerAvatarCleanupHandler,
  usePreferencesStore,
} from '../state/preferencesStore';
import { useSheetStore } from '../state/sheetStore';

type TestCase = { readonly name: string; readonly run: () => Promise<void> | void };

const tests: TestCase[] = [];

interface AssertHelpers {
  equal<T>(actual: T, expected: T, msg?: string): void;
  deepEqual(actual: unknown, expected: unknown, msg?: string): void;
  ok(cond: unknown, msg?: string): asserts cond;
  rejects(fn: () => Promise<unknown>, pattern: RegExp): Promise<void>;
}

const assert: AssertHelpers = {
  equal<T>(actual: T, expected: T, msg?: string): void {
    if (!Object.is(actual, expected)) {
      throw new Error(msg ?? `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    }
  },
  deepEqual(actual: unknown, expected: unknown, msg?: string): void {
    const a = JSON.stringify(actual);
    const b = JSON.stringify(expected);
    if (a !== b) {
      throw new Error(msg ?? `Deep equality failed:\n  actual:   ${a}\n  expected: ${b}`);
    }
  },
  ok(cond: unknown, msg?: string): asserts cond {
    if (!cond) throw new Error(msg ?? 'Assertion failed: expected truthy value');
  },
  async rejects(fn: () => Promise<unknown>, pattern: RegExp): Promise<void> {
    let threw: unknown = null;
    try {
      await fn();
    } catch (err) {
      threw = err;
    }
    if (!threw) {
      throw new Error(`Expected promise to reject matching ${pattern}`);
    }
    const message = threw instanceof Error ? threw.message : String(threw);
    if (!pattern.test(message)) {
      throw new Error(`Expected rejection "${message}" to match ${pattern}`);
    }
  },
};

function test(name: string, run: () => Promise<void> | void): void {
  tests.push({ name, run });
}

async function createHydratedTestEnv(): Promise<{
  readonly repo: VaultRepository;
}> {
  clearPersistedPreferences();
  const db = createWebMemoryDatabase();
  const hookCalls: Array<{ from: number; to: number }> = [];
  const version = await runMigrations(db, {
    onBeforeMigration: async (from, to) => {
      hookCalls.push({ from, to });
    },
  });
  assert.equal(version, LATEST_SCHEMA_VERSION);
  assert.equal(hookCalls.length, 1);
  assert.equal(hookCalls[0]!.to, LATEST_SCHEMA_VERSION);

  const repo = new VaultRepository(db);
  useActiveSessionStore.getState().bindRepository(repo);
  await useActiveSessionStore.getState().hydrate({ forcePreferences: true });
  return { repo };
}

test('preferencesStore: 3-step soundLevel lockstep, forced hydration, and avatar cleanup hook', () => {
  clearPersistedPreferences();
  const deletedUris: string[] = [];
  registerAvatarCleanupHandler((uri) => deletedUris.push(uri));

  const prefs = usePreferencesStore.getState();
  prefs.setSoundLevel('off');
  assert.equal(usePreferencesStore.getState().soundLevel, 'off');
  assert.equal(usePreferencesStore.getState().soundEnabled, false);

  prefs.setSoundLevel('crisp');
  assert.equal(usePreferencesStore.getState().soundLevel, 'crisp');
  assert.equal(usePreferencesStore.getState().soundEnabled, true);

  prefs.setSoundEnabled(false);
  assert.equal(usePreferencesStore.getState().soundLevel, 'off');
  assert.equal(usePreferencesStore.getState().soundEnabled, false);

  prefs.setSoundEnabled(true);
  assert.equal(usePreferencesStore.getState().soundLevel, 'subtle');
  assert.equal(usePreferencesStore.getState().soundEnabled, true);

  // Forced hydrate overwrites locked user keys cleanly (including legacy soundLevel fallback)
  prefs.hydrateFromProfile(
    {
      themePreference: 'light',
      unit: 'lb',
      weightIncrementKg: 2.5,
      weightIncrementLb: 5,
      defaultRestSeconds: 120,
      autoStartRest: false,
      hapticsEnabled: false,
      soundLevel: undefined,
      soundEnabled: false,
      gymSetup: 'home_db',
      profileDisplayName: 'Kai',
      profileAvatarUri: 'file:///docs/haki-media/avatar-1.jpg',
    },
    { force: true }
  );
  assert.equal(usePreferencesStore.getState().themePreference, 'light');
  assert.equal(usePreferencesStore.getState().unit, 'lb');
  assert.equal(usePreferencesStore.getState().soundLevel, 'off');
  assert.equal(usePreferencesStore.getState().soundEnabled, false);
  assert.equal(usePreferencesStore.getState().gymSetup, 'home_db');
  assert.equal(usePreferencesStore.getState().profileDisplayName, 'Kai');

  // Replacing and clearing avatar triggers cleanup hook for previous URI only
  prefs.setProfileAvatarUri('file:///docs/haki-media/avatar-2.jpg');
  prefs.setProfileAvatarUri('file:///docs/haki-media/avatar-2.jpg'); // unchanged -> no duplicate cleanup
  prefs.setProfileAvatarUri(null);
  assert.deepEqual(deletedUris, [
    'file:///docs/haki-media/avatar-1.jpg',
    'file:///docs/haki-media/avatar-2.jpg',
  ]);

  registerAvatarCleanupHandler(null);
});

test('activeSessionStore: write-through logging, Set 1 -> Set 2 carry-forward, 1..200 rep clamp, and timestamp rest timer', async () => {
  const { repo } = await createHydratedTestEnv();
  const store = useActiveSessionStore.getState();

  const startMs = 1_750_000_000_000;
  const session = await store.startEmptySession('Upper A', '2026-05-01', startMs);
  assert.equal(session.exercises.length, 0);

  await store.addExerciseToSession('bench');
  // Add a 2nd working set so we can verify Set 1 -> Set 2 carry-forward
  await store.addSetToExercise(0);

  // Clear Set 2 weight explicitly to simulate an empty working set
  await store.updateSetValues(0, 1, { weightKg: null, reps: 999 });
  await store.flushPendingSessionWrites();

  const afterClamp = useActiveSessionStore.getState().activeSession!;
  assert.equal(afterClamp.exercises[0]!.sets[1]!.reps, 200);

  // Log Set 1 with reps = 0 (must clamp to 1) and weight 100 kg (must carry forward to empty Set 2)
  await store.logSet({
    exerciseIndex: 0,
    setIndex: 0,
    weightKg: 100,
    reps: 0,
    rir: 1,
    nowMs: startMs + 60_000,
    autoStartRest: true,
  });

  const active = useActiveSessionStore.getState().activeSession!;
  assert.equal(active.exercises[0]!.sets[0]!.reps, 1);
  assert.equal(active.exercises[0]!.sets[0]!.isCompleted, true);
  assert.equal(active.exercises[0]!.sets[1]!.weightKg, 100);
  assert.equal(active.exercises[0]!.sets[1]!.isCompleted, false);

  // Rest timer anchored to endsAtMs and persisted to SQLite
  const timer = useActiveSessionStore.getState().restTimer;
  assert.ok(timer.endsAtMs !== null && timer.endsAtMs > startMs + 60_000);
  const persistedRest = await repo.loadRestTimerState();
  assert.equal(persistedRest.endsAtMs, timer.endsAtMs);

  // Write-through persisted active session matches in-memory state
  const persistedSession = await repo.loadActiveSession();
  assert.equal(persistedSession?.exercises[0]?.sets[0]?.weightKg, 100);
  assert.equal(persistedSession?.exercises[0]?.sets[1]?.weightKg, 100);
});

test('activeSessionStore: canonical bodyweight sync & deterministic same-day ordering across reload', async () => {
  const { repo } = await createHydratedTestEnv();
  const store = useActiveSessionStore.getState();
  const profileId = useActiveSessionStore.getState().profile!.id;

  // Persist 3 same-day weigh-ins with deterministic created_at + id tiebreakers
  await repo.saveWeightEntry(profileId, {
    id: 'w_a',
    dateKey: '2026-05-02',
    weightKg: 80.2,
    createdAt: '2026-05-02T07:00:00.000Z',
  });
  await repo.saveWeightEntry(profileId, {
    id: 'w_b',
    dateKey: '2026-05-02',
    weightKg: 81.4,
    createdAt: '2026-05-02T09:00:00.000Z',
  });
  await repo.saveWeightEntry(profileId, {
    id: 'w_c',
    dateKey: '2026-05-02',
    weightKg: 81.6,
    createdAt: '2026-05-02T09:00:00.000Z',
  });

  // Reload from repository to verify SQL ORDER BY date_key DESC, created_at DESC, id DESC
  await store.hydrate();
  const weights = useActiveSessionStore.getState().profile!.weights;
  assert.deepEqual(
    weights.map((w) => w.id),
    ['w_c', 'w_b', 'w_a']
  );

  // Also test store-level logWeightEntry + deleteWeightEntry + undoDeleteWeight sync
  await store.logWeightEntry({ weightKg: 82.0, dateKey: '2026-05-03' });
  const latestLogged = useActiveSessionStore.getState().profile!.weights[0]!;
  assert.equal(latestLogged.weightKg, 82.0);
  await store.deleteWeightEntry(latestLogged.id);
  assert.deepEqual(
    useActiveSessionStore.getState().profile!.weights.map((w) => w.id),
    ['w_c', 'w_b', 'w_a']
  );

  await store.deleteWeightEntry('w_c');
  assert.deepEqual(
    useActiveSessionStore.getState().profile!.weights.map((w) => w.id),
    ['w_b', 'w_a']
  );

  await store.undoDeleteWeight();
  assert.deepEqual(
    useActiveSessionStore.getState().profile!.weights.map((w) => w.id),
    ['w_c', 'w_b', 'w_a']
  );
});

test('activeSessionStore: atomic finishWorkout, post-workout Edit Session + Undo, and monotonic factsVersion', async () => {
  await createHydratedTestEnv();
  const store = useActiveSessionStore.getState();
  const v0 = useActiveSessionStore.getState().factsVersion;

  const startMs = 1_750_100_000_000;
  await store.startEmptySession('Push', '2026-05-03', startMs);
  await store.addExerciseToSession('bench');
  await store.logSet({
    exerciseIndex: 0,
    setIndex: 0,
    weightKg: 90,
    reps: 8,
    nowMs: startMs + 120_000,
    autoStartRest: false,
  });

  const finished = await store.finishWorkout({ nowMs: startMs + 2_400_000 });
  assert.ok(finished !== null);
  assert.equal(useActiveSessionStore.getState().activeSession, null);
  assert.ok(useActiveSessionStore.getState().factsVersion > v0);

  const vAfterFinish = useActiveSessionStore.getState().factsVersion;
  const edited = {
    ...finished.workout,
    name: 'Push (Edited)',
    durationMinutes: 55,
  };
  await store.editCompletedWorkoutRecord(edited);
  assert.equal(useActiveSessionStore.getState().profile!.workouts[0]!.name, 'Push (Edited)');
  assert.ok(useActiveSessionStore.getState().lastEditedWorkoutSnapshot !== null);
  assert.ok(useActiveSessionStore.getState().factsVersion > vAfterFinish);

  await store.undoEditWorkoutRecord();
  assert.equal(useActiveSessionStore.getState().profile!.workouts[0]!.name, 'Push');
  assert.equal(useActiveSessionStore.getState().lastEditedWorkoutSnapshot, null);
});

test('activeSessionStore: lossless import batch undo & .haki v4 SHA-256 export / tamper dry-run / resetAllData', async () => {
  const { repo } = await createHydratedTestEnv();
  const store = useActiveSessionStore.getState();

  await store.setThemePreference('light');
  await store.setGymSetup('barbell_db');
  await store.setSoundLevel('crisp');
  await store.saveExerciseSetupPin('bench', 'Rack hole 4, safeties 2');

  const parsed = parseWorkoutTextOffline({
    rawText: 'Bench Press 100kg x 5, 5, 5',
    defaultUnit: 'kg',
    anchorDateKey: '2026-05-04',
  });
  const importRes = await store.commitSmartImport({
    mode: 'history',
    sessions: parsed.sessions,
    nowIso: '2026-05-04T12:00:00.000Z',
  });
  assert.equal(importRes.workoutsAdded, 1);
  assert.ok(Object.keys(useActiveSessionStore.getState().exerciseBaselines).length >= 1);

  // Export .haki v4 bundle and verify allowlisted settings + SHA-256 checksum
  const bundle = await repo.exportVaultBundle('2026-05-04T12:05:00.000Z');
  assert.equal(bundle.version, '4.0.0');
  assert.ok(typeof bundle.exportedAtMs === 'number' && bundle.exportedAtMs > 0);
  assert.ok(typeof bundle.checksum === 'string' && bundle.checksum.length === 64);
  assert.equal(bundle.settings?.theme_preference, 'light');
  assert.equal(bundle.settings?.gym_setup, 'barbell_db');
  assert.equal(bundle.settings?.sound_level, 'crisp');
  assert.ok(bundle.settings?.exercise_setup_pins !== undefined);
  assert.ok(bundle.settings?.exercise_baselines !== undefined);
  assert.ok(bundle.settings?.import_batches !== undefined);

  // Tampered checksum MUST fail in dry-run BEFORE any DB write
  const tampered = {
    ...bundle,
    checksum: '0'.repeat(64),
  };
  await assert.rejects(
    () => repo.previewRestore({ rawInput: tampered, mode: 'replace' }),
    /integrity|checksum|tamper/i
  );

  // Legacy checksum-free bundle stays importable
  const { checksum: _removed, ...legacyBundle } = bundle;
  const legacyPreview = await repo.previewRestore({
    rawInput: legacyBundle as unknown as Record<string, unknown>,
    mode: 'merge',
  });
  assert.equal(legacyPreview.summary.checksumStatus, 'legacy_unverified');
  assert.equal(legacyPreview.summary.profilesCount, 1);

  // Corrupt JSON, array root, non-HAKI JSON, and wrong-version files MUST fail without harming DB
  await assert.rejects(
    () => repo.previewRestore({ rawInput: '{corrupt json', mode: 'replace' }),
    /invalid json/i
  );
  await assert.rejects(
    () => repo.previewRestore({ rawInput: '[1, 2, 3]', mode: 'replace' }),
    /unsupported backup/i
  );
  await assert.rejects(
    () => repo.previewRestore({ rawInput: { foo: 'bar' }, mode: 'replace' }),
    /not a recognized haki backup/i
  );
  await assert.rejects(
    () =>
      repo.previewRestore({
        rawInput: { ...legacyBundle, schemaVersion: 99 } as unknown as Record<string, unknown>,
        mode: 'replace',
      }),
    /unsupported format version/i
  );
  await assert.rejects(
    () =>
      repo.previewRestore({
        rawInput: {
          format: 'HAKI_ENCRYPTED_VAULT',
          version: 99,
          ciphertext: 'abc',
          crypto: { iv: '123' },
        },
        mode: 'replace',
      }),
    /unsupported version/i
  );

  // Failed commitRestore mid-transaction MUST roll back cleanly without harming existing workouts
  const replacePlan = await repo.previewRestore({
    rawInput: {
      ...legacyBundle,
      profiles: [],
    } as unknown as Record<string, unknown>,
    mode: 'replace',
  });
  await assert.rejects(
    () =>
      repo.commitRestore(replacePlan.plan, {
        beforeCommitHook: async () => {
          throw new Error('simulated commit failure');
        },
      }),
    /simulated commit failure/
  );
  const postFailedRestore = await repo.exportVaultBundle('2026-05-04T12:06:00.000Z');
  assert.equal(postFailedRestore.profiles[0]?.workouts.length, 1);

  // Lossless undoImportBatch removes imported workout and restores empty baselines
  const undone = await store.undoImportBatch(importRes.batchId);
  assert.equal(undone, true);
  assert.equal(useActiveSessionStore.getState().profile!.workouts.length, 0);
  assert.equal(Object.keys(useActiveSessionStore.getState().exerciseBaselines).length, 0);

  // Wipe-safe resetAllData cancels pending debounced writes, closes sheets, and re-hydrates clean vault
  await store.startEmptySession('To Be Wiped', '2026-05-05', 1_750_200_000_000);
  await store.addExerciseToSession('bench');
  void store.updateSetValues(0, 0, { weightKg: 140 }); // pending coalesced write
  useSheetStore.getState().openSheet('plate_calculator', { initialWeightKg: 140 });

  const factsBeforeReset = useActiveSessionStore.getState().factsVersion;
  await store.resetAllData();

  assert.equal(useActiveSessionStore.getState().activeSession, null);
  assert.equal(useSheetStore.getState().isOpen, false);
  assert.equal(await repo.loadActiveSession(), null);
  assert.equal(useActiveSessionStore.getState().profile!.workouts.length, 0);
  assert.equal(Object.keys(useActiveSessionStore.getState().exerciseSetupPins).length, 0);
  assert.ok(useActiveSessionStore.getState().factsVersion > factsBeforeReset);
});

test('sheetStore: root-portal stack open / replace / goBack / closeAll coordination', () => {
  const sheet = useSheetStore.getState();
  sheet.closeAllSheets();
  assert.equal(useSheetStore.getState().isOpen, false);

  sheet.openSheet('exercise_detail', { exerciseId: 'bench', initialTab: 'history' });
  assert.equal(useSheetStore.getState().activeSheet?.id, 'exercise_detail');
  assert.equal(useSheetStore.getState().stack.length, 0);

  sheet.openSheet('plate_calculator', { initialWeightKg: 100 });
  assert.equal(useSheetStore.getState().activeSheet?.id, 'plate_calculator');
  assert.equal(useSheetStore.getState().stack.length, 1);

  sheet.replaceSheet('rest_timer_editor', { currentSeconds: 90 });
  assert.equal(useSheetStore.getState().activeSheet?.id, 'rest_timer_editor');
  assert.equal(useSheetStore.getState().stack.length, 1);

  sheet.goBackSheet();
  assert.equal(useSheetStore.getState().activeSheet?.id, 'exercise_detail');
  assert.equal(useSheetStore.getState().stack.length, 0);

  sheet.closeAllSheets();
  assert.equal(useSheetStore.getState().activeSheet, null);
  assert.equal(useSheetStore.getState().isOpen, false);
});

test('tactile haptics: unified 70 ms global cooldown, 24 ms spinTick cadence, preference gating, and silent failure', () => {
  resetTactileStateForTest();
  usePreferencesStore.getState().setHapticsEnabled(true);

  const fired: string[] = [];
  let clockMs = 1_000;
  const mockDriver: TactileHapticDriver = {
    selection: async () => {
      fired.push('selection');
    },
    impactLight: async () => {
      fired.push('light');
    },
    impactMedium: async () => {
      fired.push('medium');
    },
    impactHeavy: async () => {
      fired.push('heavy');
    },
    notificationSuccess: async () => {
      fired.push('success');
    },
    notificationError: async () => {
      throw new Error('Hardware vibration unavailable');
    },
  };

  setTactileTestHooks({ hapticDriver: mockDriver, now: () => clockMs });

  // First standard pulse fires; rapid pulse inside 70 ms is blocked
  tactile.magneticSnap();
  clockMs += TACTILE_HAPTIC_GLOBAL_COOLDOWN_MS - 1;
  tactile.setLatch(1.0, false);

  // At >= 70 ms, standard pulse fires cleanly
  clockMs += 1;
  tactile.setLatch(1.0, false);

  // scrubDetent uses dedicated 24 ms spin cadence independently of standard 70 ms cooldown
  tactile.scrubDetent(1.0, 1, { silentAudio: true });
  clockMs += TACTILE_HAPTIC_SPIN_COOLDOWN_MS - 1;
  tactile.scrubDetent(1.0, 1, { silentAudio: true });
  clockMs += 1;
  tactile.scrubDetent(1.0, 1, { silentAudio: true });

  // Error cue fails silently even when native driver throws
  clockMs += TACTILE_HAPTIC_GLOBAL_COOLDOWN_MS;
  tactile.validationReject();

  // Respects preferencesStore.hapticsEnabled === false
  usePreferencesStore.getState().setHapticsEnabled(false);
  clockMs += 500;
  tactile.setLatch(1.0, true);
  tactile.scrubDetent(1.0, 1, { silentAudio: true });

  assert.deepEqual(fired, ['light', 'medium', 'selection', 'selection']);

  resetTactileStateForTest();
  usePreferencesStore.getState().setHapticsEnabled(true);
});

test('tactile audio: non-interrupting audio mode, preload guard, 0.0 / 0.45 / 0.78 gain scaling, seekTo(0) replay across 100 taps, and dispose', async () => {
  resetTactileStateForTest();
  let capturedMode: TactileAudioModeConfig | null = null;
  const createdPlayers: {
    slot: TactileAssetSlot;
    volume: number;
    seekCalls: number[];
    playCalls: number;
    removed: boolean;
    volumesAtPlay: number[];
  }[] = [];

  const mockDriver: TactileAudioDriver = {
    setAudioMode: async (mode) => {
      capturedMode = mode;
    },
    createPlayer: (slot): TactilePlayerLike => {
      const record = {
        slot,
        volume: 0,
        seekCalls: [] as number[],
        playCalls: 0,
        removed: false,
        volumesAtPlay: [] as number[],
      };
      createdPlayers.push(record);
      return {
        get volume() {
          return record.volume;
        },
        set volume(v: number) {
          record.volume = v;
        },
        async seekTo(seconds: number) {
          record.seekCalls.push(seconds);
        },
        play() {
          record.playCalls += 1;
          record.volumesAtPlay.push(record.volume);
        },
        remove() {
          record.removed = true;
        },
      };
    },
  };

  setTactileTestHooks({ audioDriver: mockDriver });
  assert.equal(resolveTactileVolume(1.0, 'off'), 0.0);
  assert.equal(resolveTactileVolume(1.0, 'subtle'), 0.45);
  assert.equal(resolveTactileVolume(1.0, 'crisp'), 0.78);

  // Guard: calling cue before preload finishes does not throw or play prematurely
  usePreferencesStore.getState().setSoundLevel('subtle');
  assert.equal(tactile.isPreloaded(), false);
  tactile.magneticSnap();
  assert.equal(createdPlayers.length, 0);

  // Complete preload and verify mixWithOthers + playsInSilentMode: false
  await tactile.preload();
  assert.equal(tactile.isPreloaded(), true);
  assert.deepEqual(capturedMode, TACTILE_AUDIO_MODE);
  assert.equal(capturedMode!.interruptionMode, 'mixWithOthers');
  assert.equal(capturedMode!.playsInSilentMode, false);
  assert.equal(createdPlayers.length, 5); // 2 detent_tick + air_glide + steel_latch + pr_chime

  // Subtle plays at 0.45 * base (0.72 * 0.45 = 0.324) and resets seekTo(0) across 100 taps
  let nowMs = 10_000;
  setTactileTestHooks({ now: () => nowMs });
  usePreferencesStore.getState().setSoundLevel('subtle');
  for (let i = 0; i < 100; i++) {
    nowMs += 50; // > 35 ms inflight guard
    tactile.scrubDetent(1.0, 0);
    await Promise.resolve();
  }
  const tickPlayers = createdPlayers.filter((p) => p.slot === 'detent_tick');
  const totalTickPlays = tickPlayers.reduce((sum, p) => sum + p.playCalls, 0);
  assert.equal(totalTickPlays, 100);
  assert.ok(tickPlayers.every((p) => p.seekCalls.every((s) => s === 0)));
  assert.ok(tickPlayers.every((p) => p.volumesAtPlay.every((v) => v === 0.324)));

  // Crisp plays steel_latch at 0.92 * 0.78 = 0.718
  usePreferencesStore.getState().setSoundLevel('crisp');
  nowMs += 100;
  tactile.setLatch(1.0, false);
  await Promise.resolve();
  const latchPlayer = createdPlayers.find((p) => p.slot === 'steel_latch')!;
  assert.deepEqual(latchPlayer.volumesAtPlay, [0.718]);

  // Off suppresses playback completely
  usePreferencesStore.getState().setSoundLevel('off');
  nowMs += 100;
  tactile.setLatch(1.0, false);
  await Promise.resolve();
  assert.equal(latchPlayer.playCalls, 1);

  // previewSoundLevel previews explicit level immediately even while store is 'off'
  assert.equal(await tactile.previewSoundLevel('off'), false);
  nowMs += 100;
  assert.equal(await tactile.previewSoundLevel('subtle'), true);
  nowMs += 100;
  assert.equal(await tactile.previewSoundLevel('crisp'), true);
  assert.deepEqual(latchPlayer.volumesAtPlay, [0.718, 0.414, 0.718]);

  // Clean dispose frees all 5 native players
  tactile.dispose();
  assert.equal(tactile.isPreloaded(), false);
  assert.ok(createdPlayers.every((rec) => rec.removed === true));

  resetTactileStateForTest();
});

test('restTimerService: channel, contextual permission (no nag), replace on update, cancel on stop/foreground', async () => {
  resetRestTimerServiceForTesting();
  const calls: string[] = [];
  let nextId = 1;
  let granted = true;
  let requestCalls = 0;

  const mockNotif: NotificationsModuleLike = {
    AndroidImportance: { HIGH: 4 },
    SchedulableTriggerInputTypes: { DATE: 'date' },
    async setNotificationChannelAsync(id) {
      calls.push(`channel:${id}`);
    },
    async getPermissionsAsync() {
      return { granted };
    },
    async requestPermissionsAsync() {
      requestCalls += 1;
      return { granted };
    },
    async scheduleNotificationAsync(req) {
      const id = `notif-${nextId++}`;
      calls.push(`schedule:${id}:${req.content.body}`);
      return id;
    },
    async cancelScheduledNotificationAsync(id) {
      calls.push(`cancel:${id}`);
    },
  };

  setNotificationsModuleForTesting(mockNotif);

  const future1 = Date.now() + 90_000;
  await restTimerService.start(future1, 90, 'Bench Press');
  assert.deepEqual(calls, ['channel:rest-timer', 'schedule:notif-1:Next up: Bench Press']);

  const future2 = Date.now() + 120_000;
  await restTimerService.update(future2, 120);
  assert.deepEqual(calls.slice(2), ['cancel:notif-1', 'schedule:notif-2:Next up: Bench Press']);

  await restTimerService.stop();
  assert.equal(calls[calls.length - 1], 'cancel:notif-2');

  const future3 = Date.now() + 10_000;
  await restTimerService.start(future3, 10, 'Squat');
  await restTimerService.cancelIfExpired(future3 + 1);
  assert.equal(calls[calls.length - 1], 'cancel:notif-3');

  resetRestTimerServiceForTesting();
  setNotificationsModuleForTesting(mockNotif);
  granted = false;
  requestCalls = 0;
  await restTimerService.start(Date.now() + 60_000, 60, 'Row');
  await restTimerService.start(Date.now() + 60_000, 60, 'Curl');
  assert.equal(requestCalls, 1);

  resetRestTimerServiceForTesting();
});

test('hydrate mid-workout re-arms unexpired restTimerService alert and cancels expired ones', async () => {
  const db = createWebMemoryDatabase();
  await runMigrations(db);
  const repo = new VaultRepository(db);
  await repo.ensureDefaultProfile();
  const store = useActiveSessionStore.getState();
  store.bindRepository(repo);

  const scheduled: string[] = [];
  const cancelled: string[] = [];
  resetRestTimerServiceForTesting();
  const mockNotif: NotificationsModuleLike = {
    AndroidImportance: { HIGH: 4 },
    SchedulableTriggerInputTypes: { DATE: 'date' },
    async setNotificationChannelAsync() {},
    async getPermissionsAsync() {
      return { granted: true };
    },
    async requestPermissionsAsync() {
      return { granted: true };
    },
    async scheduleNotificationAsync(req) {
      scheduled.push(req.content.body);
      return 'rearmed-id';
    },
    async cancelScheduledNotificationAsync(id) {
      cancelled.push(id);
    },
  };
  setNotificationsModuleForTesting(mockNotif);

  const now = Date.now();
  const futureEnd = now + 75_000;
  await repo.saveRestTimerState(
    {
      startedAtMs: now,
      endsAtMs: futureEnd,
      totalSeconds: 75,
      exerciseName: 'Squat',
      acknowledged: false,
    },
    now
  );

  await store.hydrate({ forcePreferences: true });
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(scheduled.length, 1);
  assert.ok(scheduled[0].includes('Squat'));

  // Now simulate app restart after timer already expired
  await repo.saveRestTimerState(
    {
      startedAtMs: now - 85_000,
      endsAtMs: now - 10_000,
      totalSeconds: 75,
      exerciseName: 'Squat',
      acknowledged: false,
    },
    now
  );
  await store.hydrate({ forcePreferences: true });
  await new Promise((r) => setTimeout(r, 15));
  assert.ok(cancelled.includes('rearmed-id'));

  resetRestTimerServiceForTesting();
});

test('crashLog: bounded 50-entry offline ring buffer and ErrorUtils delegation', () => {
  resetCrashLogForTesting();
  let persisted = '[]';
  setCrashLogStorageForTesting({
    read: () => persisted,
    write: (payload) => {
      persisted = payload;
    },
  });

  // Ring buffer caps at MAX_CRASH_LOG_ENTRIES (50)
  for (let i = 1; i <= MAX_CRASH_LOG_ENTRIES + 5; i++) {
    recordCrashEntry(new Error(`boom-${i}`), { isFatal: false, nowIso: `2026-12-14T00:00:${String(i).padStart(2, '0')}Z` });
  }
  const entries = readCrashLog();
  assert.equal(entries.length, MAX_CRASH_LOG_ENTRIES);
  assert.equal(entries[0]?.message, 'boom-6');
  assert.equal(entries[entries.length - 1]?.message, `boom-${MAX_CRASH_LOG_ENTRIES + 5}`);

  clearCrashLog();
  assert.equal(readCrashLog().length, 0);

  // installGlobalCrashHandlers records error and delegates to previous handler
  let delegatedMsg = '';
  let activeHandler: ((error: unknown, isFatal?: boolean) => void) | undefined = (err) => {
    delegatedMsg = err instanceof Error ? err.message : String(err);
  };
  const fakeHost = {
    ErrorUtils: {
      getGlobalHandler: () => activeHandler,
      setGlobalHandler: (next: (error: unknown, isFatal?: boolean) => void) => {
        activeHandler = next;
      },
    },
  };
  assert.equal(installGlobalCrashHandlers(fakeHost), true);
  assert.equal(installGlobalCrashHandlers(fakeHost), false); // idempotent
  activeHandler?.(new Error('fatal-test'), true);
  assert.equal(delegatedMsg, 'fatal-test');
  const logged = readCrashLog();
  assert.equal(logged.length, 1);
  assert.equal(logged[0]?.isFatal, true);
  assert.equal(logged[0]?.message, 'fatal-test');

  resetCrashLogForTesting();
});

async function main(): Promise<void> {
  let passed = 0;
  for (const tc of tests) {
    try {
      await tc.run();
      passed += 1;
      console.log(`  PASS  ${tc.name}`);
    } catch (err) {
      console.error(`  FAIL  ${tc.name}`);
      console.error(err);
      process.exitCode = 1;
      return;
    }
  }
  console.log(`\nPhase 2 Native Core Suite: ${passed}/${tests.length} passed.`);
}

void main();
