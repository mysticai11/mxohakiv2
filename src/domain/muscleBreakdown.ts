/**
 * HAKI Pure Muscle Breakdown & Dual All-Time Record Engine
 *
 * 100% Pure TypeScript (zero React / RN / Expo / DOM imports).
 * For each canonical muscle group, computes:
 * - Weighted 7-day weekly volume & MEV/MAV/MRV status
 * - Aggregated recovery freshness % & status from the 14-region recovery map
 * - All-time strongest Estimated 1RM (Epley) for primary-muscle working sets
 * - All-time heaviest single weight lifted for primary-muscle working sets
 * Both records include exercise name, weightKg, reps, and exact dateKey achieved.
 */

import { hasCompletedWorkingSets, isWorkingSet } from './analytics';
import { round2 } from './core/stats';
import { CANONICAL_MUSCLE_ORDER, getExerciseById } from './exercises/catalog';
import {
  computeWeightedWeeklyVolume,
  type FatigueRegionId,
  type RecoveryStatus,
  type RegionRecoveryState,
  type VolumeLandmarkPreset,
  type VolumeLandmarkStatus,
} from './fatigue';
import type {
  CanonicalMuscleId,
  ExerciseDefinition,
  WorkoutRecord,
} from './types';

export const CANONICAL_MUSCLE_LABELS: Readonly<Record<CanonicalMuscleId, string>> = {
  chest: 'Chest',
  back: 'Back',
  shoulders: 'Shoulders',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  glutes: 'Glutes',
  biceps: 'Biceps',
  triceps: 'Triceps',
  calves: 'Calves',
  core: 'Core',
};

export interface MuscleStrengthRecord {
  readonly exerciseId: string;
  readonly exerciseName: string;
  readonly weightKg: number;
  readonly reps: number;
  readonly e1rmKg: number;
  readonly dateKey: string;
}

export interface MuscleBreakdownEntry {
  readonly muscle: CanonicalMuscleId;
  readonly label: string;
  readonly weeklySets: number;
  readonly mev: number;
  readonly mav: number;
  readonly mrv: number;
  readonly volumeStatus: VolumeLandmarkStatus;
  readonly freshnessPct: number;
  readonly recoveryStatus: RecoveryStatus;
  readonly hoursRemaining: number;
  readonly lastTrainedDateKey: string | null;
  /** All-time strongest Estimated 1RM (Epley) for this primary muscle. */
  readonly bestE1rm: MuscleStrengthRecord | null;
  /** All-time heaviest single weight lifted for this primary muscle. */
  readonly heaviestLift: MuscleStrengthRecord | null;
}

export interface MuscleBreakdownSummary {
  readonly entries: readonly MuscleBreakdownEntry[];
  readonly totalWeeklySets: number;
  readonly freshCount: number;
  readonly recoveringCount: number;
  readonly fatiguedCount: number;
  readonly musclesWithRecords: number;
}

function estimateSet1RM(weightKg: number, reps: number): number {
  if (!Number.isFinite(weightKg) || weightKg <= 0 || !Number.isFinite(reps) || reps < 1) {
    return 0;
  }
  if (reps === 1) return round2(weightKg);
  const cappedReps = Math.min(reps, 15);
  return round2(weightKg * (1 + cappedReps / 30));
}

function isBetterE1rm(candidate: MuscleStrengthRecord, current: MuscleStrengthRecord | null): boolean {
  if (!current) return true;
  if (candidate.e1rmKg !== current.e1rmKg) return candidate.e1rmKg > current.e1rmKg;
  if (candidate.weightKg !== current.weightKg) return candidate.weightKg > current.weightKg;
  if (candidate.reps !== current.reps) return candidate.reps > current.reps;
  return candidate.dateKey > current.dateKey;
}

function isHeavierLift(candidate: MuscleStrengthRecord, current: MuscleStrengthRecord | null): boolean {
  if (!current) return true;
  if (candidate.weightKg !== current.weightKg) return candidate.weightKg > current.weightKg;
  if (candidate.reps !== current.reps) return candidate.reps > current.reps;
  return candidate.dateKey > current.dateKey;
}

function classifyFreshnessStatus(freshnessPct: number): RecoveryStatus {
  if (freshnessPct >= 85) return 'fresh';
  if (freshnessPct >= 50) return 'recovering';
  return 'fatigued';
}

export function computeMuscleBreakdown(params: {
  readonly workouts: readonly WorkoutRecord[];
  readonly recoveryMap: Readonly<Partial<Record<FatigueRegionId, RegionRecoveryState>>>;
  readonly anchorDateKey: string;
  readonly customExercises?: readonly ExerciseDefinition[];
  readonly landmarkPreset?: VolumeLandmarkPreset;
}): MuscleBreakdownSummary {
  const {
    workouts,
    recoveryMap,
    anchorDateKey,
    customExercises = [],
    landmarkPreset = 'intermediate',
  } = params;

  const weeklyVolume = computeWeightedWeeklyVolume({
    workouts,
    anchorDateKey,
    preset: landmarkPreset,
    customExercises,
  });

  // Aggregate recovery across sub-regions per canonical muscle (take the most fatigued sub-region)
  const recoveryByMuscle = new Map<
    CanonicalMuscleId,
    { freshnessPct: number; hoursRemaining: number; hasStimulus: boolean }
  >();
  for (const state of Object.values(recoveryMap)) {
    if (!state) continue;
    const prev = recoveryByMuscle.get(state.canonicalMuscle);
    const hasStimulus = state.stimulusSets > 0;
    if (!prev) {
      recoveryByMuscle.set(state.canonicalMuscle, {
        freshnessPct: state.freshnessPct,
        hoursRemaining: state.hoursRemaining,
        hasStimulus,
      });
    } else {
      recoveryByMuscle.set(state.canonicalMuscle, {
        freshnessPct: Math.min(prev.freshnessPct, state.freshnessPct),
        hoursRemaining: Math.max(prev.hoursRemaining, state.hoursRemaining),
        hasStimulus: prev.hasStimulus || hasStimulus,
      });
    }
  }

  const bestE1rmByMuscle = new Map<CanonicalMuscleId, MuscleStrengthRecord>();
  const heaviestByMuscle = new Map<CanonicalMuscleId, MuscleStrengthRecord>();
  const lastTrainedByMuscle = new Map<CanonicalMuscleId, string>();

  for (const workout of workouts) {
    if (!hasCompletedWorkingSets(workout)) continue;
    for (const ex of workout.exercises) {
      const cat = getExerciseById(ex.exerciseId || ex.name, customExercises);
      const primary = ex.primaryMuscle ?? cat?.primaryMuscle ?? 'other';
      const secondary = ex.secondaryMuscle ?? cat?.secondaryMuscle ?? null;
      const workingSets = ex.sets.filter(isWorkingSet);
      if (workingSets.length === 0) continue;

      if (primary !== 'other') {
        const prevDate = lastTrainedByMuscle.get(primary);
        if (!prevDate || workout.dateKey > prevDate) {
          lastTrainedByMuscle.set(primary, workout.dateKey);
        }
      }
      if (secondary && secondary !== 'other') {
        const prevSecDate = lastTrainedByMuscle.get(secondary);
        if (!prevSecDate || workout.dateKey > prevSecDate) {
          lastTrainedByMuscle.set(secondary, workout.dateKey);
        }
      }

      if (primary === 'other') continue;

      const resolvedName = ex.name?.trim() || cat?.name || ex.exerciseId;
      const resolvedId = cat?.id ?? ex.exerciseId ?? resolvedName;

      for (const s of workingSets) {
        if (
          typeof s.weightKg !== 'number' ||
          !Number.isFinite(s.weightKg) ||
          s.weightKg <= 0 ||
          !Number.isFinite(s.reps) ||
          s.reps < 1
        ) {
          continue;
        }
        const e1rmKg = estimateSet1RM(s.weightKg, s.reps);
        if (e1rmKg <= 0) continue;

        const candidate: MuscleStrengthRecord = {
          exerciseId: resolvedId,
          exerciseName: resolvedName,
          weightKg: round2(s.weightKg),
          reps: Math.round(s.reps),
          e1rmKg,
          dateKey: workout.dateKey,
        };

        if (isBetterE1rm(candidate, bestE1rmByMuscle.get(primary) ?? null)) {
          bestE1rmByMuscle.set(primary, candidate);
        }
        if (isHeavierLift(candidate, heaviestByMuscle.get(primary) ?? null)) {
          heaviestByMuscle.set(primary, candidate);
        }
      }
    }
  }

  let totalWeeklySets = 0;
  let freshCount = 0;
  let recoveringCount = 0;
  let fatiguedCount = 0;
  let musclesWithRecords = 0;

  const entries: MuscleBreakdownEntry[] = CANONICAL_MUSCLE_ORDER.map((muscle) => {
    const vol = weeklyVolume[muscle];
    const rec = recoveryByMuscle.get(muscle);
    const freshnessPct = rec ? Math.round(Math.max(0, Math.min(100, rec.freshnessPct))) : 100;
    const recoveryStatus = rec && !rec.hasStimulus ? 'fresh' : classifyFreshnessStatus(freshnessPct);
    const bestE1rm = bestE1rmByMuscle.get(muscle) ?? null;
    const heaviestLift = heaviestByMuscle.get(muscle) ?? null;

    totalWeeklySets += vol.weightedSets;
    if (recoveryStatus === 'fresh') freshCount += 1;
    else if (recoveryStatus === 'recovering') recoveringCount += 1;
    else fatiguedCount += 1;
    if (bestE1rm || heaviestLift) musclesWithRecords += 1;

    return {
      muscle,
      label: CANONICAL_MUSCLE_LABELS[muscle],
      weeklySets: Math.round(vol.weightedSets * 10) / 10,
      mev: vol.mev,
      mav: vol.mav,
      mrv: vol.mrv,
      volumeStatus: vol.status,
      freshnessPct,
      recoveryStatus,
      hoursRemaining: rec?.hoursRemaining ?? 0,
      lastTrainedDateKey: lastTrainedByMuscle.get(muscle) ?? null,
      bestE1rm,
      heaviestLift,
    };
  });

  return {
    entries,
    totalWeeklySets: Math.round(totalWeeklySets * 10) / 10,
    freshCount,
    recoveringCount,
    fatiguedCount,
    musclesWithRecords,
  };
}
