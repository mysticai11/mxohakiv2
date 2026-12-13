/**
 * HAKI Exercise Baselines — Pure Node-Testable Filter Helpers
 *
 * Zero React Native / Expo imports so both `ExerciseBaselinesScreen.tsx` and
 * `releasePolishRegression.test.ts` execute identical deterministic filtering.
 */

import { searchExerciseList } from '../../domain/exercises/catalog';
import type { ExerciseDefinition } from '../../domain/types';

export type BaselineMuscleFilter =
  | 'all'
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'quads'
  | 'hamstrings'
  | 'arms'
  | 'core';

export const BASELINE_MUSCLE_FILTERS: readonly {
  readonly id: BaselineMuscleFilter;
  readonly label: string;
}[] = [
  { id: 'all', label: 'All' },
  { id: 'chest', label: 'Chest' },
  { id: 'back', label: 'Back' },
  { id: 'shoulders', label: 'Shoulders' },
  { id: 'quads', label: 'Quads' },
  { id: 'hamstrings', label: 'Hamstrings' },
  { id: 'arms', label: 'Arms' },
  { id: 'core', label: 'Core' },
] as const;

/**
 * Matches muscle-group chip semantics (`Arms` -> `biceps` | `triceps`)
 * and gym-fluent fuzzy search across name, shorthand, equipment, muscle, and aliases.
 */
export function filterBaselineExercises(
  exercises: readonly ExerciseDefinition[],
  query: string,
  muscleFilter: BaselineMuscleFilter
): ExerciseDefinition[] {
  const muscleMatched = exercises.filter((ex) => {
    if (muscleFilter === 'all') return true;
    if (muscleFilter === 'arms') {
      return ex.primaryMuscle === 'biceps' || ex.primaryMuscle === 'triceps';
    }
    return ex.primaryMuscle === muscleFilter;
  });
  return searchExerciseList(muscleMatched, query);
}
