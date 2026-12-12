/**
 * HAKI Exercise Baselines — Pure Node-Testable Filter Helpers
 *
 * Zero React Native / Expo imports so both `ExerciseBaselinesScreen.tsx` and
 * `releasePolishRegression.test.ts` execute identical deterministic filtering.
 */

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
 * and case-insensitive search across name, equipment, muscle, and aliases.
 */
export function filterBaselineExercises(
  exercises: readonly ExerciseDefinition[],
  query: string,
  muscleFilter: BaselineMuscleFilter
): ExerciseDefinition[] {
  const q = query.trim().toLowerCase();
  return exercises.filter((ex) => {
    if (muscleFilter !== 'all') {
      if (muscleFilter === 'arms') {
        if (ex.primaryMuscle !== 'biceps' && ex.primaryMuscle !== 'triceps') {
          return false;
        }
      } else if (ex.primaryMuscle !== muscleFilter) {
        return false;
      }
    }
    if (!q) return true;
    if (ex.name.toLowerCase().includes(q)) return true;
    if (ex.equipment.toLowerCase().includes(q)) return true;
    if (ex.primaryMuscle.toLowerCase().includes(q)) return true;
    if (ex.aliases?.some((a) => a.toLowerCase().includes(q))) return true;
    return false;
  });
}
