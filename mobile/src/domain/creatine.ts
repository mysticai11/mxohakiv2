/**
 * HAKI Creatine Monohydrate Kinetics & Saturation Engine — 100% Pure TypeScript (Zero DOM)
 *
 * Scientific Basis (Hultman et al., 1996; ISSN Position Stand):
 * - Weight-tiered daily maintenance recommendation (< 65 kg → 3g, 65–95 kg → 5g, > 95 kg → 7g;
 *   default 5g when no bodyweight is logged), always overrideable by the user.
 * - Net retained muscle creatine pool headroom scales smoothly by bodyweight:
 *   `maxPoolGrams = clamp(weightKg * 0.55, 30, 65)` (~44 g at 80 kg).
 * - Saturable first-order compartment uptake calibrated so:
 *   - ~80 kg @ 5g/day saturates (>= 95%) in ~28 days
 *   - ~80 kg @ 20g/day loading saturates (>= 95%) in ~6–7 days
 *   - ~60 kg @ 3g/day saturates (>= 95%) in ~28 days
 *   - ~100 kg @ 7g/day saturates (>= 95%) in ~28 days
 * - Realistic slow washout on missed days (~3%/day decay of added muscle pool so missing
 *   1–2 days dips saturation gently instead of resetting to 0; ~4–5 weeks washes toward baseline).
 */

import { addDaysToDateKey } from './analytics';

export type CreatineDoseGrams = 3 | 5 | 7;

export const CREATINE_DOSE_OPTIONS: readonly CreatineDoseGrams[] = [3, 5, 7] as const;

export const CREATINE_DAY_GRAM_OPTIONS: readonly number[] = [0, 3, 5, 7, 20] as const;

export const CREATINE_LOADING_GRAMS = 20 as const;

export const CREATINE_SATURATED_THRESHOLD_PCT = 95;

export const CREATINE_WASHOUT_DAILY_DECAY = 0.03;

export type CreatineStatus = 'building' | 'saturated' | 'tapering';

export interface CreatineLogEntry {
  readonly dateKey: string; // YYYY-MM-DD local date
  readonly grams: number;
  readonly updatedAt: string;
}

export interface CreatinePreferences {
  readonly doseGrams: CreatineDoseGrams;
  readonly doseOverridden?: boolean;
  readonly loadingMode: boolean;
  readonly tubTotalGrams: number | null;
  readonly tubRemainingGrams: number | null;
}

export const DEFAULT_CREATINE_PREFS: CreatinePreferences = {
  doseGrams: 5,
  doseOverridden: false,
  loadingMode: false,
  tubTotalGrams: null,
  tubRemainingGrams: null,
};

export interface CreatineSaturationSummary {
  readonly recommendedDoseGrams: CreatineDoseGrams;
  readonly maintenanceDoseGrams: CreatineDoseGrams;
  readonly effectiveDailyDoseGrams: number;
  readonly weightKgUsed: number;
  readonly hasLoggedWeight: boolean;
  readonly maxPoolGrams: number;
  readonly poolGrams: number;
  readonly saturationPct: number;
  readonly status: CreatineStatus;
  readonly daysToFullSaturation: number;
  readonly estimatedSaturationDateKey: string | null;
  readonly currentStreakDays: number;
  readonly adherence30dPct: number;
  readonly todayLoggedGrams: number;
  readonly tubDaysRemaining: number | null;
}

export interface ComputeCreatineSummaryParams {
  readonly logs: Readonly<Record<string, CreatineLogEntry>> | readonly CreatineLogEntry[];
  readonly prefs: CreatinePreferences;
  readonly todayKey: string;
  readonly latestWeightKg?: number | null;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function diffDateKeysDays(startKey: string, endKey: string): number {
  const s = startKey.split('-').map(Number);
  const e = endKey.split('-').map(Number);
  if (s.length !== 3 || e.length !== 3) return 0;
  const sMs = Date.UTC(s[0]!, s[1]! - 1, s[2]!);
  const eMs = Date.UTC(e[0]!, e[1]! - 1, e[2]!);
  if (!Number.isFinite(sMs) || !Number.isFinite(eMs)) return 0;
  return Math.round((eMs - sMs) / 86_400_000);
}

export function normalizeCreatineDose(raw: unknown, fallback: CreatineDoseGrams = 5): CreatineDoseGrams {
  const n = Number(raw);
  if (n === 3 || n === 5 || n === 7) return n;
  return fallback;
}

export function sanitizeCreatinePrefs(raw: unknown): CreatinePreferences {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_CREATINE_PREFS };
  const obj = raw as Record<string, unknown>;
  const doseGrams = normalizeCreatineDose(obj.doseGrams, 5);
  const doseOverridden = Boolean(obj.doseOverridden);
  const loadingMode = Boolean(obj.loadingMode);
  const rawTotal = typeof obj.tubTotalGrams === 'number' && Number.isFinite(obj.tubTotalGrams) && obj.tubTotalGrams > 0
    ? Math.round(clamp(obj.tubTotalGrams, 50, 5000))
    : null;
  const rawRemaining =
    rawTotal !== null &&
    typeof obj.tubRemainingGrams === 'number' &&
    Number.isFinite(obj.tubRemainingGrams)
      ? Math.round(clamp(obj.tubRemainingGrams, 0, rawTotal) * 10) / 10
      : rawTotal;
  return {
    doseGrams,
    doseOverridden,
    loadingMode,
    tubTotalGrams: rawTotal,
    tubRemainingGrams: rawRemaining,
  };
}

/**
 * Weight-based maintenance dose recommendation (< 65 kg → 3g, 65–95 kg → 5g, > 95 kg → 7g).
 * Defaults to 5g when no valid bodyweight is logged.
 */
export function getRecommendedCreatineDose(weightKg?: number | null): CreatineDoseGrams {
  if (weightKg === null || weightKg === undefined || !Number.isFinite(weightKg) || weightKg <= 0) {
    return 5;
  }
  if (weightKg < 65) return 3;
  if (weightKg > 95) return 7;
  return 5;
}

/**
 * Net retained muscle creatine pool headroom in grams: `clamp(weightKg * 0.55, 30, 65)`.
 * Uses 80 kg default (~44 g pool) when no bodyweight is logged.
 */
export function computeCreatinePoolHeadroomGrams(weightKg?: number | null): number {
  const safeWeight =
    weightKg !== null && weightKg !== undefined && Number.isFinite(weightKg) && weightKg > 0
      ? weightKg
      : 80;
  return Math.round(clamp(safeWeight * 0.55, 30, 65) * 100) / 100;
}

/**
 * Resolves the user's active daily maintenance dose (respecting explicit override when set,
 * otherwise following the bodyweight tier recommendation).
 */
export function resolveMaintenanceCreatineDose(
  prefs: CreatinePreferences,
  weightKg?: number | null
): CreatineDoseGrams {
  if (prefs.doseOverridden) {
    return normalizeCreatineDose(prefs.doseGrams, 5);
  }
  return getRecommendedCreatineDose(weightKg);
}

/**
 * Advances the retained muscle creatine pool by one calendar day under Hultman/ISSN kinetics.
 *
 * - On missed days (`grams <= 0`): decays added pool by 3%/day (`pool * 0.97`).
 * - On intake days (`grams > 0`): applies saturable first-order compartment refill scaled by
 *   bodyweight pool headroom and dose magnitude so ~60kg@3g, ~80kg@5g, ~100kg@7g all reach
 *   >= 95% saturation in ~27–29 days and ~80kg@20g loading reaches >= 95% in ~6–7 days.
 */
export function stepCreatinePoolDay(
  currentPoolGrams: number,
  intakeGrams: number,
  maxPoolGrams: number,
  weightKg: number
): number {
  const safeMax = Math.max(1, maxPoolGrams);
  const safePool = clamp(currentPoolGrams, 0, safeMax);
  const safeIntake = Number.isFinite(intakeGrams) && intakeGrams > 0 ? Math.min(intakeGrams, 40) : 0;

  if (safeIntake <= 0) {
    const decayed = safePool * (1 - CREATINE_WASHOUT_DAILY_DECAY);
    return decayed < 0.05 ? 0 : decayed;
  }

  // Smooth allometric uptake calibration across 60/80/100 kg cohorts and 3/5/7/20g doses
  const safeWeight = clamp(weightKg, 45, 130);
  const allometricScale = Math.pow(80 / safeWeight, 0.65);
  const fractionalDrive = (safeIntake / safeMax) * allometricScale;
  const refillFraction = 1 - Math.exp(-0.95 * fractionalDrive);
  const nextPool = safePool + (safeMax - safePool) * refillFraction;
  return clamp(nextPool, 0, safeMax);
}

function normalizeLogsToMap(
  logs: Readonly<Record<string, CreatineLogEntry>> | readonly CreatineLogEntry[]
): Map<string, number> {
  const map = new Map<string, number>();
  const entries = Array.isArray(logs) ? logs : Object.values(logs);
  for (const entry of entries) {
    if (!entry || typeof entry.dateKey !== 'string' || entry.dateKey.length !== 10) continue;
    const g = Number(entry.grams);
    if (!Number.isFinite(g) || g <= 0) continue;
    map.set(entry.dateKey, g);
  }
  return map;
}

/**
 * Computes live creatine muscle saturation, status, projected ETA, streak, 30-day adherence,
 * and optional tub countdown purely from logged dates + user preferences.
 */
export function computeCreatineSaturationSummary(
  params: ComputeCreatineSummaryParams
): CreatineSaturationSummary {
  const { prefs, todayKey, latestWeightKg } = params;
  const hasLoggedWeight =
    latestWeightKg !== null &&
    latestWeightKg !== undefined &&
    Number.isFinite(latestWeightKg) &&
    latestWeightKg > 0;
  const weightKgUsed = hasLoggedWeight ? (latestWeightKg as number) : 80;

  const recommendedDoseGrams = getRecommendedCreatineDose(latestWeightKg);
  const maintenanceDoseGrams = resolveMaintenanceCreatineDose(prefs, latestWeightKg);
  const effectiveDailyDoseGrams = prefs.loadingMode ? CREATINE_LOADING_GRAMS : maintenanceDoseGrams;
  const maxPoolGrams = computeCreatinePoolHeadroomGrams(weightKgUsed);

  const logMap = normalizeLogsToMap(params.logs);
  const todayLoggedGrams = logMap.get(todayKey) ?? 0;

  // Replay kinetics chronologically over all relevant days up to todayKey (capped at 180d horizon
  // since >150 missed days washes to <1% anyway — keeps simulation O(1) even on Year-5 vaults).
  const validPastDates = Array.from(logMap.keys())
    .filter((k) => k <= todayKey)
    .sort();

  let poolGrams = 0;
  if (validPastDates.length > 0) {
    const earliestLogged = validPastDates[0]!;
    const horizonStart = addDaysToDateKey(todayKey, -180);
    const startKey = earliestLogged > horizonStart ? earliestLogged : horizonStart;
    const totalSpan = Math.max(0, diffDateKeysDays(startKey, todayKey));

    for (let offset = 0; offset <= totalSpan; offset += 1) {
      const dayKey = addDaysToDateKey(startKey, offset);
      const grams = logMap.get(dayKey) ?? 0;
      // Do not penalize today with washout before the user has had the chance to take today's dose
      if (dayKey === todayKey && grams <= 0) {
        continue;
      }
      poolGrams = stepCreatinePoolDay(poolGrams, grams, maxPoolGrams, weightKgUsed);
    }
  }

  const rawPct = (poolGrams / maxPoolGrams) * 100;
  const saturationPct = Math.round(clamp(rawPct, 0, 100));

  // Determine tapering: had retained pool, missed yesterday (and today not logged yet) or missed >=2 recent days
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  const twoDaysAgoKey = addDaysToDateKey(todayKey, -2);
  const missedToday = todayLoggedGrams <= 0;
  const missedYesterday = (logMap.get(yesterdayKey) ?? 0) <= 0;
  const missedTwoDaysAgo = (logMap.get(twoDaysAgoKey) ?? 0) <= 0;

  let status: CreatineStatus;
  if (saturationPct >= CREATINE_SATURATED_THRESHOLD_PCT) {
    status = 'saturated';
  } else if (poolGrams > 0 && missedToday && (missedYesterday || missedTwoDaysAgo)) {
    status = 'tapering';
  } else {
    status = 'building';
  }

  // Project forward day-by-day to >= 95% saturation at current planned daily dose
  let daysToFullSaturation = 0;
  if (saturationPct < CREATINE_SATURATED_THRESHOLD_PCT) {
    let simPool = poolGrams;
    const maxProjectionDays = 90;
    for (let day = 1; day <= maxProjectionDays; day += 1) {
      simPool = stepCreatinePoolDay(simPool, effectiveDailyDoseGrams, maxPoolGrams, weightKgUsed);
      const simPct = Math.round(clamp((simPool / maxPoolGrams) * 100, 0, 100));
      if (simPct >= CREATINE_SATURATED_THRESHOLD_PCT) {
        daysToFullSaturation = day;
        break;
      }
    }
    if (daysToFullSaturation === 0) {
      daysToFullSaturation = maxProjectionDays;
    }
  }

  const estimatedSaturationDateKey =
    daysToFullSaturation > 0 ? addDaysToDateKey(todayKey, daysToFullSaturation) : null;

  // Consecutive streak (if today isn't logged yet, count streak ending yesterday so morning view stays honest)
  let currentStreakDays = 0;
  let cursorKey = todayLoggedGrams > 0 ? todayKey : yesterdayKey;
  while ((logMap.get(cursorKey) ?? 0) > 0 && currentStreakDays < 3650) {
    currentStreakDays += 1;
    cursorKey = addDaysToDateKey(cursorKey, -1);
  }

  // Rolling 30-day adherence (last 30 calendar days including today)
  let loggedLast30 = 0;
  for (let i = 0; i < 30; i += 1) {
    const dKey = addDaysToDateKey(todayKey, -i);
    if ((logMap.get(dKey) ?? 0) > 0) {
      loggedLast30 += 1;
    }
  }
  const adherence30dPct = Math.round((loggedLast30 / 30) * 100);

  // Optional tub supply countdown in days at current effective daily dose
  const tubDaysRemaining =
    prefs.tubTotalGrams !== null &&
    prefs.tubTotalGrams > 0 &&
    prefs.tubRemainingGrams !== null &&
    effectiveDailyDoseGrams > 0
      ? Math.max(0, Math.floor(prefs.tubRemainingGrams / effectiveDailyDoseGrams))
      : null;

  return {
    recommendedDoseGrams,
    maintenanceDoseGrams,
    effectiveDailyDoseGrams,
    weightKgUsed,
    hasLoggedWeight,
    maxPoolGrams,
    poolGrams: Math.round(poolGrams * 100) / 100,
    saturationPct,
    status,
    daysToFullSaturation,
    estimatedSaturationDateKey,
    currentStreakDays,
    adherence30dPct,
    todayLoggedGrams,
    tubDaysRemaining,
  };
}

/**
 * Classifies a day's logged creatine grams relative to the user's maintenance dose target
 * for Swiss dot-grid rendering (`'full' | 'partial' | 'missed'`).
 */
export function classifyCreatineDayFill(
  loggedGrams: number,
  targetDoseGrams: number
): 'full' | 'partial' | 'missed' {
  if (!Number.isFinite(loggedGrams) || loggedGrams <= 0) return 'missed';
  const target = Math.max(1, targetDoseGrams);
  return loggedGrams >= target ? 'full' : 'partial';
}
