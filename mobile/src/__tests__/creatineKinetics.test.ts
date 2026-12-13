/// <reference types="node" />
/**
 * HAKI Creatine Monohydrate Kinetics, Persistence & Photo Picker Regression Suite
 *
 * Verifies real production logic (zero mocks/stubs):
 * 1. Weight-based dose recommendation (<65kg → 3g, 65–95kg → 5g, >95kg → 7g, default 5g) & user override.
 * 2. Hultman/ISSN saturation curves (~60kg@3g, ~80kg@5g, ~100kg@7g in ~27–28d; ~80kg@20g in ~6–7d).
 * 3. Realistic slow missed-day washout (~3%/day gentle dip on 1–2 missed days, ~4–5w washout).
 * 4. Backfill live recalculation, partial-dose classification, streak & 30d adherence.
 * 5. SQLite v6 `creatine_logs` + `creatine_prefs` CRUD, tub scoop countdown, `.haki` backup/restore, and `wipeAllData()`.
 * 6. Photo picker UX contract (`pickAvatarImage` keeps 1:1 crop; `pickMirrorSelfieImage` instant zero-crop).
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { LATEST_SCHEMA_VERSION, runMigrations } from '../data/migrations';
import { VaultRepository } from '../data/vaultRepository';
import { createWebMemoryDatabase } from '../data/webMemoryDatabase';
import {
  addDaysToDateKey,
  classifyCreatineDayFill,
  computeCreatinePoolHeadroomGrams,
  computeCreatineSaturationSummary,
  DEFAULT_CREATINE_PREFS,
  getRecommendedCreatineDose,
  resolveMaintenanceCreatineDose,
  type CreatineLogEntry,
  type CreatinePreferences,
} from '../domain';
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

function buildConsecutiveLogs(
  endDateKey: string,
  days: number,
  grams: number
): Record<string, CreatineLogEntry> {
  const logs: Record<string, CreatineLogEntry> = {};
  for (let i = days - 1; i >= 0; i -= 1) {
    const dk = addDaysToDateKey(endDateKey, -i);
    logs[dk] = { dateKey: dk, grams, updatedAt: `${dk}T08:00:00.000Z` };
  }
  return logs;
}

async function createHydratedEnv(): Promise<{
  readonly repo: VaultRepository;
  readonly db: ReturnType<typeof createWebMemoryDatabase>;
}> {
  clearPersistedPreferences();
  const db = createWebMemoryDatabase();
  const version = await runMigrations(db);
  assertEqual(version, LATEST_SCHEMA_VERSION, 'schema migrated to v6');
  const repo = new VaultRepository(db);
  useActiveSessionStore.getState().bindRepository(repo);
  await useActiveSessionStore.getState().hydrate({ forcePreferences: true });
  return { repo, db };
}

test('1. Weight-based maintenance dose tiers & user override', () => {
  assertEqual(getRecommendedCreatineDose(null), 5, 'default 5g with no weight');
  assertEqual(getRecommendedCreatineDose(undefined), 5, 'default 5g with undefined weight');
  assertEqual(getRecommendedCreatineDose(58), 3, '< 65 kg → 3g');
  assertEqual(getRecommendedCreatineDose(64.9), 3, '64.9 kg → 3g');
  assertEqual(getRecommendedCreatineDose(65), 5, '65 kg → 5g');
  assertEqual(getRecommendedCreatineDose(80), 5, '80 kg → 5g');
  assertEqual(getRecommendedCreatineDose(95), 5, '95 kg → 5g');
  assertEqual(getRecommendedCreatineDose(95.1), 7, '> 95 kg → 7g');
  assertEqual(getRecommendedCreatineDose(105), 7, '105 kg → 7g');

  // Pool headroom clamp(weight * 0.55, 30, 65)
  assertEqual(computeCreatinePoolHeadroomGrams(50), 30, 'lower clamp 30g');
  assertEqual(computeCreatinePoolHeadroomGrams(80), 44, '80kg → 44g pool');
  assertEqual(computeCreatinePoolHeadroomGrams(130), 65, 'upper clamp 65g');

  // Automatic vs explicit override
  const autoPrefs: CreatinePreferences = { ...DEFAULT_CREATINE_PREFS, doseOverridden: false };
  assertEqual(resolveMaintenanceCreatineDose(autoPrefs, 60), 3, 'auto follows 60kg → 3g');
  assertEqual(resolveMaintenanceCreatineDose(autoPrefs, 102), 7, 'auto follows 102kg → 7g');

  const overridePrefs: CreatinePreferences = {
    ...DEFAULT_CREATINE_PREFS,
    doseGrams: 7,
    doseOverridden: true,
  };
  assertEqual(resolveMaintenanceCreatineDose(overridePrefs, 60), 7, 'override honored over weight tier');
});

test('2. Hultman/ISSN saturation curves across 60/80/100kg maintenance & 20g loading', () => {
  const todayKey = '2026-06-30';

  // Fresh start ETA checks
  const eta60 = computeCreatineSaturationSummary({
    logs: {},
    prefs: DEFAULT_CREATINE_PREFS,
    todayKey,
    latestWeightKg: 60,
  });
  assertEqual(eta60.maintenanceDoseGrams, 3);
  assertOk(
    eta60.daysToFullSaturation >= 26 && eta60.daysToFullSaturation <= 29,
    `60kg@3g ETA expected 26–29d, got ${eta60.daysToFullSaturation}d`
  );

  const eta80 = computeCreatineSaturationSummary({
    logs: {},
    prefs: DEFAULT_CREATINE_PREFS,
    todayKey,
    latestWeightKg: 80,
  });
  assertEqual(eta80.maintenanceDoseGrams, 5);
  assertOk(
    eta80.daysToFullSaturation >= 26 && eta80.daysToFullSaturation <= 29,
    `80kg@5g ETA expected 26–29d, got ${eta80.daysToFullSaturation}d`
  );

  const eta100 = computeCreatineSaturationSummary({
    logs: {},
    prefs: DEFAULT_CREATINE_PREFS,
    todayKey,
    latestWeightKg: 100,
  });
  assertEqual(eta100.maintenanceDoseGrams, 7);
  assertOk(
    eta100.daysToFullSaturation >= 26 && eta100.daysToFullSaturation <= 29,
    `100kg@7g ETA expected 26–29d, got ${eta100.daysToFullSaturation}d`
  );

  // Loading mode (20g/day) drops ETA to 6–7 days
  const etaLoad80 = computeCreatineSaturationSummary({
    logs: {},
    prefs: { ...DEFAULT_CREATINE_PREFS, loadingMode: true },
    todayKey,
    latestWeightKg: 80,
  });
  assertEqual(etaLoad80.effectiveDailyDoseGrams, 20);
  assertOk(
    etaLoad80.daysToFullSaturation >= 6 && etaLoad80.daysToFullSaturation <= 7,
    `80kg@20g loading ETA expected 6–7d, got ${etaLoad80.daysToFullSaturation}d`
  );

  // Replay 28 consecutive days at 80kg@5g → saturated (>= 95%), 0d left, 28d streak
  const logs28 = buildConsecutiveLogs(todayKey, 28, 5);
  const sat28 = computeCreatineSaturationSummary({
    logs: logs28,
    prefs: DEFAULT_CREATINE_PREFS,
    todayKey,
    latestWeightKg: 80,
  });
  assertOk(sat28.saturationPct >= 95, `28d@5g expected >=95%, got ${sat28.saturationPct}%`);
  assertEqual(sat28.status, 'saturated');
  assertEqual(sat28.daysToFullSaturation, 0);
  assertEqual(sat28.estimatedSaturationDateKey, null);
  assertEqual(sat28.currentStreakDays, 28);

  // Replay 7 consecutive days at 80kg@20g loading → saturated (>= 95%)
  const logsLoad7 = buildConsecutiveLogs(todayKey, 7, 20);
  const satLoad7 = computeCreatineSaturationSummary({
    logs: logsLoad7,
    prefs: { ...DEFAULT_CREATINE_PREFS, loadingMode: true },
    todayKey,
    latestWeightKg: 80,
  });
  assertOk(satLoad7.saturationPct >= 95, `7d@20g expected >=95%, got ${satLoad7.saturationPct}%`);
  assertEqual(satLoad7.status, 'saturated');
});

test('3. Slow missed-day washout (~3%/day gentle dip, ~4–5w washout)', () => {
  const satEndKey = '2026-06-01';
  const saturatedLogs = buildConsecutiveLogs(satEndKey, 35, 5);

  const atPeak = computeCreatineSaturationSummary({
    logs: saturatedLogs,
    prefs: DEFAULT_CREATINE_PREFS,
    todayKey: satEndKey,
    latestWeightKg: 80,
  });
  assertOk(atPeak.saturationPct >= 97, `35d@5g peak expected >=97%, got ${atPeak.saturationPct}%`);

  // Miss 2 full days (check on day +3 before logging day +3 → 2 missed days: +1 and +2)
  const after2Missed = computeCreatineSaturationSummary({
    logs: saturatedLogs,
    prefs: DEFAULT_CREATINE_PREFS,
    todayKey: addDaysToDateKey(satEndKey, 3),
    latestWeightKg: 80,
  });
  assertOk(
    after2Missed.saturationPct >= 89 && after2Missed.saturationPct <= 95,
    `2 missed days should dip gently to ~91-93%, got ${after2Missed.saturationPct}%`
  );
  assertEqual(after2Missed.status, 'tapering', 'status becomes tapering after missed days');

  // After 35 missed days (~5 weeks) → washes down well below 40%
  const after35Missed = computeCreatineSaturationSummary({
    logs: saturatedLogs,
    prefs: DEFAULT_CREATINE_PREFS,
    todayKey: addDaysToDateKey(satEndKey, 36),
    latestWeightKg: 80,
  });
  assertOk(
    after35Missed.saturationPct <= 38 && after35Missed.saturationPct >= 25,
    `35 missed days expected ~33%, got ${after35Missed.saturationPct}%`
  );
  assertEqual(after35Missed.status, 'tapering');
});

test('4. Backfill live recalculation, partial-dose fill classification & 30d adherence', () => {
  const todayKey = '2026-06-20';
  const baseLogs = buildConsecutiveLogs(todayKey, 10, 5);
  const before = computeCreatineSaturationSummary({
    logs: baseLogs,
    prefs: DEFAULT_CREATINE_PREFS,
    todayKey,
    latestWeightKg: 80,
  });

  // Backfill 5 extra earlier days (15 consecutive days total) → saturation & streak jump live
  const extendedLogs = buildConsecutiveLogs(todayKey, 15, 5);
  const after = computeCreatineSaturationSummary({
    logs: extendedLogs,
    prefs: DEFAULT_CREATINE_PREFS,
    todayKey,
    latestWeightKg: 80,
  });
  assertOk(after.saturationPct > before.saturationPct, 'backfilling increases saturation live');
  assertEqual(after.currentStreakDays, 15);
  assertEqual(after.adherence30dPct, 50, '15/30 days = 50% adherence');

  // Swiss dot-grid classification
  assertEqual(classifyCreatineDayFill(0, 5), 'missed');
  assertEqual(classifyCreatineDayFill(3, 5), 'partial');
  assertEqual(classifyCreatineDayFill(5, 5), 'full');
  assertEqual(classifyCreatineDayFill(20, 5), 'full');
});

test('5. SQLite v6 persistence, tub countdown, .haki export/restore round-trip & wipeAllData()', async () => {
  const { repo, db } = await createHydratedEnv();
  const store = useActiveSessionStore.getState();

  const todayKey = '2026-07-15';
  await store.startCreatineTub(300);
  await store.updateCreatinePrefs({ doseGrams: 5, doseOverridden: true, loadingMode: false });

  // Toggle today ON → logs 5g, reduces tub to 295g
  const checkedOn = await useActiveSessionStore.getState().toggleTodayCreatine(todayKey);
  assertEqual(checkedOn, true, 'toggleTodayCreatine marks today taken');
  assertEqual(useActiveSessionStore.getState().creatineLogs[todayKey]?.grams, 5);
  assertEqual(useActiveSessionStore.getState().creatinePrefs.tubRemainingGrams, 295);

  // Log 3 more past days (including a 20g loading day)
  await useActiveSessionStore.getState().logCreatineDay('2026-07-14', 20);
  await useActiveSessionStore.getState().logCreatineDay('2026-07-13', 5);
  await useActiveSessionStore.getState().logCreatineDay('2026-07-12', 3);

  // Tub remaining should be 300 - (5 + 20 + 5 + 3) = 267g
  assertEqual(useActiveSessionStore.getState().creatinePrefs.tubRemainingGrams, 267);

  // Verify SQLite rows directly
  const rows = await repo.getCreatineLogs();
  assertEqual(rows.length, 4, '4 creatine_logs rows persisted in SQLite');

  // Verify low-tub countdown (< 7 days)
  await useActiveSessionStore.getState().updateCreatinePrefs({
    tubTotalGrams: 300,
    tubRemainingGrams: 25,
  });
  const lowSummary = computeCreatineSaturationSummary({
    logs: useActiveSessionStore.getState().creatineLogs,
    prefs: useActiveSessionStore.getState().creatinePrefs,
    todayKey,
    latestWeightKg: 80,
  });
  assertEqual(lowSummary.tubDaysRemaining, 5, '25g / 5g = 5 days remaining (< 7d copper threshold)');

  // Export .haki vault bundle & restore into a brand-new SQLite database
  const bundle = await repo.exportVaultBundle('2026-07-15T12:00:00.000Z');
  assertOk(
    Array.isArray(bundle.settings?.creatine_logs) && bundle.settings.creatine_logs.length === 4,
    'exported .haki bundle contains all 4 creatine_logs entries'
  );
  assertOk(
    bundle.settings?.creatine_prefs !== undefined,
    'exported .haki bundle contains creatine_prefs'
  );

  const db2 = createWebMemoryDatabase();
  await runMigrations(db2);
  const repo2 = new VaultRepository(db2);
  await repo2.ensureDefaultProfile();
  const { plan } = await repo2.previewRestore({
    rawInput: JSON.stringify(bundle),
    mode: 'replace',
  });
  await repo2.commitRestore(plan);

  const restoredLogs = await repo2.getCreatineLogs();
  assertEqual(restoredLogs.length, 4, 'all 4 creatine logs restored cleanly');
  const restoredDay14 = restoredLogs.find((r) => r.dateKey === '2026-07-14');
  assertEqual(restoredDay14?.grams, 20, 'restored grams match original');

  const restoredPrefs = await repo2.getSetting<CreatinePreferences>(
    'creatine_prefs',
    DEFAULT_CREATINE_PREFS
  );
  assertEqual(restoredPrefs.tubRemainingGrams, 25, 'restored tub remaining grams match');

  // Verify wipeAllData() deletes creatine_logs table completely
  await repo.wipeAllData();
  const countRow = await db.getFirst<{ count: number }>(
    'SELECT COUNT(*) AS count FROM creatine_logs'
  );
  assertEqual(Number(countRow?.count ?? -1), 0, 'wipeAllData clears creatine_logs');
});

test('6. Photo picker UX contract in mobile/src/native/files.ts', () => {
  const filesTs = fs.readFileSync(
    path.resolve(process.cwd(), 'src/native/files.ts'),
    'utf8'
  );

  // Extract pickAvatarImage and pickMirrorSelfieImage blocks
  const avatarIdx = filesTs.indexOf('export async function pickAvatarImage');
  const mirrorIdx = filesTs.indexOf('export async function pickMirrorSelfieImage');
  assertOk(avatarIdx >= 0 && mirrorIdx > avatarIdx, 'both photo picker functions exist');

  const avatarBlock = filesTs.slice(avatarIdx, mirrorIdx);
  assertOk(
    avatarBlock.includes('allowsEditing: true') && avatarBlock.includes('aspect: [1, 1]'),
    'pickAvatarImage preserves allowsEditing: true and aspect: [1, 1]'
  );

  const mirrorBlock = filesTs.slice(mirrorIdx, mirrorIdx + 900);
  assertOk(
    mirrorBlock.includes('allowsEditing: false'),
    'pickMirrorSelfieImage sets allowsEditing: false for instant selection'
  );
  assertOk(
    !mirrorBlock.includes('aspect: [3, 4]'),
    'pickMirrorSelfieImage removes aspect: [3, 4]'
  );
});

test('7. EMERGENCY_DUMP_TABLES includes every table created in migrations.ts', () => {
  const migrationsPath = path.resolve(__dirname, '../data/migrations.ts');
  const sqlitePath = path.resolve(__dirname, '../data/sqliteDatabase.ts');
  const migrationsSrc = fs.readFileSync(migrationsPath, 'utf8');
  const sqliteSrc = fs.readFileSync(sqlitePath, 'utf8');

  const tableMatches = Array.from(
    migrationsSrc.matchAll(/CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+([a-zA-Z0-9_]+)/gi)
  ).map((m) => m[1]!);
  assertOk(tableMatches.length > 0, 'found CREATE TABLE IF NOT EXISTS statements in migrations.ts');

  const dumpMatch = sqliteSrc.match(/const\s+EMERGENCY_DUMP_TABLES\s*=\s*\[([\s\S]*?)\]\s*as\s*const/);
  assertOk(dumpMatch !== null, 'found EMERGENCY_DUMP_TABLES in sqliteDatabase.ts');
  const dumpEntries = new Set(
    Array.from(dumpMatch![1]!.matchAll(/'([a-zA-Z0-9_]+)'/g)).map((m) => m[1]!)
  );

  for (const table of new Set(tableMatches)) {
    assertOk(
      dumpEntries.has(table),
      `EMERGENCY_DUMP_TABLES must include "${table}" from migrations.ts`
    );
  }
});

async function main(): Promise<void> {
  let passed = 0;
  for (const t of tests) {
    await t.run();
    passed += 1;
    console.log(`  PASS  ${t.name}`);
  }
  console.log(`\nCreatine Kinetics & Photo Picker Suite: ${passed}/${tests.length} passed.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
