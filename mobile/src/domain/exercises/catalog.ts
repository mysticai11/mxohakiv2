/**
 * HAKIV2 Exercise Catalog & Canonical Muscle Taxonomy — 100% Pure TypeScript
 */

import type { CanonicalMuscleId, ExerciseDefinition, MuscleId, WorkoutExercise } from '../types';
import { EXTENDED_EXERCISE_PACK } from './extendedPack';

export const CANONICAL_MUSCLE_ORDER: readonly CanonicalMuscleId[] = [
  'chest',
  'back',
  'shoulders',
  'quads',
  'hamstrings',
  'glutes',
  'biceps',
  'triceps',
  'calves',
  'core',
] as const;

export const CANONICAL_MUSCLE_RANK: Readonly<Record<MuscleId, number>> = {
  chest: 0,
  back: 1,
  shoulders: 2,
  quads: 3,
  hamstrings: 4,
  glutes: 5,
  biceps: 6,
  triceps: 7,
  calves: 8,
  core: 9,
  other: 99,
};

export const EXERCISE_CATALOG: readonly ExerciseDefinition[] = [
  // Back & Lats
  { id: 'lat_pulldown', legacyIds: ['lib_lat_pulldown', 'ex_lat_pulldown'], name: 'Lat Pulldown (Wide Grip)', primaryMuscle: 'back', secondaryMuscle: 'biceps', movementPattern: 'pull_vertical', equipment: 'cable', swapGroup: 'vertical_pull', sets: 3, reps: '8-12', rest: 90, cue: 'Wide overhand grip, drive elbows down toward hips' },
  { id: 'close_grip_lat_pulldown', legacyIds: [], name: 'Close-Grip Lat Pulldown', primaryMuscle: 'back', secondaryMuscle: 'biceps', movementPattern: 'pull_vertical', equipment: 'cable', swapGroup: 'vertical_pull', sets: 3, reps: '8-12', rest: 90, cue: 'V-bar grip, tuck elbows tight to ribs' },
  { id: 'supinated_lat_pulldown', legacyIds: [], name: 'Underhand Lat Pulldown', primaryMuscle: 'back', secondaryMuscle: 'biceps', movementPattern: 'pull_vertical', equipment: 'cable', swapGroup: 'vertical_pull', sets: 3, reps: '8-12', rest: 90, cue: 'Supinated grip, drive elbows down smoothly' },
  { id: 'neutral_lat_pulldown', legacyIds: [], name: 'Neutral-Grip Lat Pulldown', primaryMuscle: 'back', secondaryMuscle: 'biceps', movementPattern: 'pull_vertical', equipment: 'cable', swapGroup: 'vertical_pull', sets: 3, reps: '8-12', rest: 90, cue: 'Palms facing each other, shoulder friendly' },
  { id: 'single_arm_lat_pulldown', legacyIds: [], name: 'Single-Arm Cable Pulldown', primaryMuscle: 'back', secondaryMuscle: 'biceps', movementPattern: 'pull_vertical', equipment: 'cable', swapGroup: 'vertical_pull', sets: 3, reps: '10-12', rest: 60, cue: 'Unilateral lat focus with full stretch' },
  { id: 'straight_arm_pulldown', legacyIds: [], name: 'Straight-Arm Cable Pushdown', primaryMuscle: 'back', movementPattern: 'pull_vertical', equipment: 'cable', swapGroup: 'vertical_pull', sets: 3, reps: '12-15', rest: 60, cue: 'Arms straight, sweep bar down to thighs' },
  { id: 'machine_row', legacyIds: ['machine_row_b'], name: 'Chest-Supported Machine Row', primaryMuscle: 'back', secondaryMuscle: 'biceps', movementPattern: 'pull_horizontal', equipment: 'machine', swapGroup: 'horizontal_pull', sets: 3, reps: '8-12', rest: 90, cue: 'Drive elbows back, squeeze upper and mid back' },
  { id: 'cable_row', legacyIds: ['lib_cable_row'], name: 'Seated Cable Row', primaryMuscle: 'back', secondaryMuscle: 'biceps', movementPattern: 'pull_horizontal', equipment: 'cable', swapGroup: 'horizontal_pull', sets: 3, reps: '8-12', rest: 90, cue: 'Pull handle to lower abdomen, control the stretch' },
  { id: 'wide_grip_cable_row', legacyIds: [], name: 'Wide-Grip Cable Row', primaryMuscle: 'back', secondaryMuscle: 'shoulders', movementPattern: 'pull_horizontal', equipment: 'cable', swapGroup: 'horizontal_pull', sets: 3, reps: '10-12', rest: 90, cue: 'Wide grip to upper abdomen for upper back' },
  { id: 'tbar_row', legacyIds: [], name: 'Chest-Supported T-Bar Row', primaryMuscle: 'back', secondaryMuscle: 'biceps', movementPattern: 'pull_horizontal', equipment: 'barbell', swapGroup: 'horizontal_pull', sets: 3, reps: '8-10', rest: 120, cue: 'Brace chest on pad, pull elbows high' },
  { id: 'barbell_row', legacyIds: ['lib_bb_row', 'ex_barbell_row'], name: 'Barbell Bent-Over Row', primaryMuscle: 'back', secondaryMuscle: 'biceps', movementPattern: 'pull_horizontal', equipment: 'barbell', swapGroup: 'horizontal_pull', sets: 3, reps: '8-10', rest: 120, cue: 'Hinge 45 degrees, pull bar to navel' },
  { id: 'pendlay_row', legacyIds: [], name: 'Pendlay Barbell Row', primaryMuscle: 'back', secondaryMuscle: 'biceps', movementPattern: 'pull_horizontal', equipment: 'barbell', swapGroup: 'horizontal_pull', sets: 3, reps: '6-8', rest: 120, cue: 'Dead-stop off the floor each rep' },
  { id: 'db_row', legacyIds: [], name: 'Single-Arm Dumbbell Row', primaryMuscle: 'back', secondaryMuscle: 'biceps', movementPattern: 'pull_horizontal', equipment: 'dumbbell', swapGroup: 'horizontal_pull', sets: 3, reps: '8-12', rest: 90, cue: 'Brace on bench, row dumbbell toward hip' },
  { id: 'pull_ups', legacyIds: ['lib_pullup'], name: 'Pull-Ups', primaryMuscle: 'back', secondaryMuscle: 'biceps', movementPattern: 'pull_vertical', equipment: 'bodyweight', swapGroup: 'vertical_pull', sets: 3, reps: '6-12', rest: 120, cue: 'Full hang to chin above bar', bodyweight: true },
  { id: 'chin_ups', legacyIds: [], name: 'Chin-Ups', primaryMuscle: 'back', secondaryMuscle: 'biceps', movementPattern: 'pull_vertical', equipment: 'bodyweight', swapGroup: 'vertical_pull', sets: 3, reps: '6-12', rest: 120, cue: 'Underhand grip, strong lat & bicep pull', bodyweight: true },
  { id: 'assisted_pullup', legacyIds: [], name: 'Assisted Pull-Up Machine', primaryMuscle: 'back', secondaryMuscle: 'biceps', movementPattern: 'pull_vertical', equipment: 'machine', swapGroup: 'vertical_pull', sets: 3, reps: '8-12', rest: 90, cue: 'Smooth controlled full range of motion' },

  // Chest
  { id: 'bench', legacyIds: ['lib_bench', 'ex_bench'], name: 'Flat Barbell Bench Press', primaryMuscle: 'chest', secondaryMuscle: 'triceps', movementPattern: 'push_horizontal', equipment: 'barbell', swapGroup: 'horizontal_push', sets: 3, reps: '6-10', rest: 150, cue: 'Upper back tight, bar to lower chest' },
  { id: 'incline_bench', legacyIds: ['alt_incline_bb'], name: 'Incline Barbell Bench Press', primaryMuscle: 'chest', secondaryMuscle: 'shoulders', movementPattern: 'push_horizontal', equipment: 'barbell', swapGroup: 'upper_chest_push', sets: 3, reps: '6-10', rest: 150, cue: '30-degree incline for upper chest' },
  { id: 'flat_db_press', legacyIds: ['alt_db_bench'], name: 'Flat Dumbbell Press', primaryMuscle: 'chest', secondaryMuscle: 'triceps', movementPattern: 'push_horizontal', equipment: 'dumbbell', bilateralDumbbell: true, swapGroup: 'horizontal_push', sets: 3, reps: '8-12', rest: 120, cue: 'Deep bottom stretch, controlled press' },
  { id: 'incline_db_press', legacyIds: ['lib_incline_db', 'ex_db_incline'], name: 'Incline Dumbbell Press', primaryMuscle: 'chest', secondaryMuscle: 'shoulders', movementPattern: 'push_horizontal', equipment: 'dumbbell', bilateralDumbbell: true, swapGroup: 'upper_chest_push', sets: 3, reps: '8-12', rest: 120, cue: '30-degree bench, press smoothly' },
  { id: 'machine_chest_press', legacyIds: ['alt_machine_press', 'chest_press_machine'], name: 'Seated Chest Press Machine', primaryMuscle: 'chest', secondaryMuscle: 'triceps', movementPattern: 'push_horizontal', equipment: 'machine', swapGroup: 'horizontal_push', sets: 3, reps: '8-12', rest: 90, cue: 'Seat height aligned with mid-chest' },
  { id: 'incline_smith_press', legacyIds: ['alt_smith_incline'], name: 'Incline Smith Machine Press', primaryMuscle: 'chest', secondaryMuscle: 'shoulders', movementPattern: 'push_horizontal', equipment: 'machine', swapGroup: 'upper_chest_push', sets: 3, reps: '8-12', rest: 120, cue: 'Fixed path upper chest press' },
  { id: 'pec_deck', legacyIds: ['pec_deck_b'], name: 'Pec Deck / Machine Fly', primaryMuscle: 'chest', movementPattern: 'isolation', equipment: 'machine', swapGroup: 'chest_fly', sets: 3, reps: '10-15', rest: 75, cue: 'Soft elbow bend, deep stretch' },
  { id: 'high_to_low_cable_fly', legacyIds: ['lib_cable_fly'], name: 'High-to-Low Cable Fly', primaryMuscle: 'chest', movementPattern: 'isolation', equipment: 'cable', swapGroup: 'chest_fly', sets: 3, reps: '10-15', rest: 75, cue: 'Sweep handles down and across' },
  { id: 'low_to_high_cable_fly', legacyIds: ['alt_cable_press'], name: 'Low-to-High Cable Fly', primaryMuscle: 'chest', movementPattern: 'isolation', equipment: 'cable', swapGroup: 'chest_fly', sets: 3, reps: '10-15', rest: 75, cue: 'Scoop up toward upper chest' },
  { id: 'flat_cable_fly', legacyIds: [], name: 'Seated / Standing Cable Fly', primaryMuscle: 'chest', movementPattern: 'isolation', equipment: 'cable', swapGroup: 'chest_fly', sets: 3, reps: '10-15', rest: 75, cue: 'Constant horizontal tension' },
  { id: 'dips', legacyIds: ['lib_dips', 'alt_weighted_dips'], name: 'Chest Dips', primaryMuscle: 'chest', secondaryMuscle: 'triceps', movementPattern: 'push_horizontal', equipment: 'bodyweight', swapGroup: 'horizontal_push', sets: 3, reps: '8-12', rest: 120, cue: 'Slight forward torso lean', bodyweight: true },
  { id: 'pushups', legacyIds: [], name: 'Push-Ups', primaryMuscle: 'chest', secondaryMuscle: 'triceps', movementPattern: 'push_horizontal', equipment: 'bodyweight', swapGroup: 'horizontal_push', sets: 3, reps: '12-20', rest: 60, cue: 'Full depth to lockout', bodyweight: true },

  // Shoulders
  { id: 'ohp', legacyIds: ['lib_ohp'], name: 'Barbell Overhead Press', primaryMuscle: 'shoulders', secondaryMuscle: 'triceps', movementPattern: 'push_vertical', equipment: 'barbell', swapGroup: 'overhead_press', sets: 3, reps: '6-10', rest: 150, cue: 'Brace core & glutes, press straight up' },
  { id: 'seated_db_press', legacyIds: [], name: 'Seated Dumbbell Shoulder Press', primaryMuscle: 'shoulders', secondaryMuscle: 'triceps', movementPattern: 'push_vertical', equipment: 'dumbbell', bilateralDumbbell: true, swapGroup: 'overhead_press', sets: 3, reps: '8-12', rest: 120, cue: 'Press smoothly in scapular plane' },
  { id: 'shoulder_press_machine', legacyIds: ['shoulder_press_b'], name: 'Machine Shoulder Press', primaryMuscle: 'shoulders', secondaryMuscle: 'triceps', movementPattern: 'push_vertical', equipment: 'machine', swapGroup: 'overhead_press', sets: 3, reps: '8-12', rest: 90, cue: 'Keep elbows stacked under wrists' },
  { id: 'smith_ohp', legacyIds: [], name: 'Smith Machine Overhead Press', primaryMuscle: 'shoulders', secondaryMuscle: 'triceps', movementPattern: 'push_vertical', equipment: 'machine', swapGroup: 'overhead_press', sets: 3, reps: '8-12', rest: 120, cue: 'Press cleanly past chin' },
  { id: 'lateral_raise_db', legacyIds: ['lib_lat_raise', 'lib_lateral_raise', 'ex_lateral_raise', 'lateral_raise'], name: 'Dumbbell Lateral Raise', primaryMuscle: 'shoulders', movementPattern: 'isolation', equipment: 'dumbbell', bilateralDumbbell: true, swapGroup: 'lateral_raise', sets: 3, reps: '12-15', rest: 60, cue: 'Raise in scapular plane, control descent' },
  { id: 'cable_lateral', legacyIds: ['alt_cable_lateral'], name: 'Cable Lateral Raise', primaryMuscle: 'shoulders', movementPattern: 'isolation', equipment: 'cable', swapGroup: 'lateral_raise', sets: 3, reps: '12-15', rest: 60, cue: 'Continuous tension from wrist-height pulley' },
  { id: 'lateral_raise_machine', legacyIds: ['alt_machine_lateral', 'lateral_raise_b'], name: 'Machine Lateral Raise', primaryMuscle: 'shoulders', movementPattern: 'isolation', equipment: 'machine', swapGroup: 'lateral_raise', sets: 3, reps: '12-15', rest: 60, cue: 'Drive outward through elbows' },
  { id: 'face_pull', legacyIds: ['lib_rear_delt'], name: 'Face Pull (Rope)', primaryMuscle: 'shoulders', secondaryMuscle: 'back', movementPattern: 'pull_horizontal', equipment: 'cable', swapGroup: 'rear_delt', sets: 3, reps: '12-15', rest: 60, cue: 'Pull rope toward forehead and rotate out' },
  { id: 'rear_delt_fly', legacyIds: [], name: 'Reverse Pec Deck / Rear Delt Fly', primaryMuscle: 'shoulders', secondaryMuscle: 'back', movementPattern: 'isolation', equipment: 'machine', swapGroup: 'rear_delt', sets: 3, reps: '12-15', rest: 60, cue: 'Chest on pad, sweep arms straight back' },
  { id: 'db_rear_delt', legacyIds: [], name: 'Dumbbell Rear Delt Fly', primaryMuscle: 'shoulders', movementPattern: 'isolation', equipment: 'dumbbell', bilateralDumbbell: true, swapGroup: 'rear_delt', sets: 3, reps: '12-15', rest: 60, cue: 'Hinge forward, sweep pinkies wide' },

  // Biceps
  { id: 'ez_bar_curl', legacyIds: [], name: 'EZ-Bar Bicep Curl', primaryMuscle: 'biceps', movementPattern: 'isolation', equipment: 'barbell', swapGroup: 'bicep_curl', sets: 3, reps: '8-12', rest: 75, cue: 'Elbows pinned at sides, strict curl' },
  { id: 'barbell_curl', legacyIds: ['lib_bicep_curl', 'ex_bicep_curl', 'bicep_curl'], name: 'Barbell Bicep Curl', primaryMuscle: 'biceps', movementPattern: 'isolation', equipment: 'barbell', swapGroup: 'bicep_curl', sets: 3, reps: '8-10', rest: 90, cue: 'Strict form, avoid torso swing' },
  { id: 'incline_db_curl', legacyIds: [], name: 'Incline Dumbbell Curl', primaryMuscle: 'biceps', movementPattern: 'isolation', equipment: 'dumbbell', bilateralDumbbell: true, swapGroup: 'bicep_curl', sets: 3, reps: '8-12', rest: 75, cue: 'Deep stretch on biceps at 45° incline' },
  { id: 'preacher_curl', legacyIds: [], name: 'Preacher Curl', primaryMuscle: 'biceps', movementPattern: 'isolation', equipment: 'barbell', swapGroup: 'bicep_curl', sets: 3, reps: '8-12', rest: 75, cue: 'Upper arms braced on pad' },
  { id: 'machine_preacher_curl', legacyIds: [], name: 'Machine Preacher Curl', primaryMuscle: 'biceps', movementPattern: 'isolation', equipment: 'machine', swapGroup: 'bicep_curl', sets: 3, reps: '10-12', rest: 75, cue: 'Smooth tension throughout rep' },
  { id: 'bayesian_cable_curl', legacyIds: [], name: 'Bayesian Cable Curl', primaryMuscle: 'biceps', movementPattern: 'isolation', equipment: 'cable', swapGroup: 'bicep_curl', sets: 3, reps: '10-12', rest: 60, cue: 'Step forward of low pulley for stretch' },
  { id: 'cable_curl', legacyIds: [], name: 'Standing Cable Curl', primaryMuscle: 'biceps', movementPattern: 'isolation', equipment: 'cable', swapGroup: 'bicep_curl', sets: 3, reps: '10-12', rest: 60, cue: 'Constant cable tension' },
  { id: 'hammer_curl', legacyIds: ['lib_hammer_curl'], name: 'Dumbbell Hammer Curl', primaryMuscle: 'biceps', movementPattern: 'isolation', equipment: 'dumbbell', bilateralDumbbell: true, swapGroup: 'hammer_curl', sets: 3, reps: '8-12', rest: 75, cue: 'Neutral palms, targets brachialis' },
  { id: 'rope_hammer_curl', legacyIds: [], name: 'Cable Rope Hammer Curl', primaryMuscle: 'biceps', movementPattern: 'isolation', equipment: 'cable', swapGroup: 'hammer_curl', sets: 3, reps: '10-15', rest: 60, cue: 'Neutral grip rope pull' },

  // Triceps
  { id: 'triceps_pushdown', legacyIds: ['lib_tricep_pushdown', 'tricep_push'], name: 'Triceps Pushdown (Bar)', primaryMuscle: 'triceps', movementPattern: 'isolation', equipment: 'cable', swapGroup: 'tricep_pushdown', sets: 3, reps: '10-12', rest: 60, cue: 'Elbows tucked, full lockout' },
  { id: 'rope_pushdown', legacyIds: [], name: 'Triceps Rope Pushdown', primaryMuscle: 'triceps', movementPattern: 'isolation', equipment: 'cable', swapGroup: 'tricep_pushdown', sets: 3, reps: '10-15', rest: 60, cue: 'Flare rope ends apart at bottom' },
  { id: 'overhead_triceps_ext', legacyIds: [], name: 'Overhead Cable Triceps Extension', primaryMuscle: 'triceps', movementPattern: 'isolation', equipment: 'cable', swapGroup: 'tricep_overhead', sets: 3, reps: '10-15', rest: 75, cue: 'Full overhead long-head stretch' },
  { id: 'overhead_db_ext', legacyIds: [], name: 'Overhead Dumbbell Extension', primaryMuscle: 'triceps', movementPattern: 'isolation', equipment: 'dumbbell', swapGroup: 'tricep_overhead', sets: 3, reps: '8-12', rest: 75, cue: 'Cup grip, stretch behind head' },
  { id: 'skull_crushers', legacyIds: ['lib_skull_crusher'], name: 'EZ-Bar Skull Crushers', primaryMuscle: 'triceps', movementPattern: 'isolation', equipment: 'barbell', swapGroup: 'tricep_overhead', sets: 3, reps: '8-12', rest: 90, cue: 'Lower behind forehead, elbows steady' },
  { id: 'close_grip_bench', legacyIds: [], name: 'Close-Grip Bench Press', primaryMuscle: 'triceps', secondaryMuscle: 'chest', movementPattern: 'push_horizontal', equipment: 'barbell', swapGroup: 'horizontal_push', sets: 3, reps: '8-10', rest: 120, cue: 'Shoulder-width grip, elbows tucked' },

  // Legs
  { id: 'back_squat', legacyIds: ['lib_squat', 'lib_back_squat', 'ex_back_squat', 'squat'], name: 'Barbell Back Squat', primaryMuscle: 'quads', secondaryMuscle: 'glutes', movementPattern: 'squat', equipment: 'barbell', swapGroup: 'squat', sets: 3, reps: '6-10', rest: 180, cue: 'Brace core, hit parallel depth' },
  { id: 'front_squat', legacyIds: ['lib_front_squat'], name: 'Barbell Front Squat', primaryMuscle: 'quads', secondaryMuscle: 'glutes', movementPattern: 'squat', equipment: 'barbell', swapGroup: 'squat', sets: 3, reps: '6-8', rest: 180, cue: 'Elbows high, upright torso' },
  { id: 'hack_squat', legacyIds: [], name: 'Hack Squat Machine', primaryMuscle: 'quads', secondaryMuscle: 'glutes', movementPattern: 'squat', equipment: 'machine', swapGroup: 'squat', sets: 3, reps: '8-12', rest: 150, cue: 'Deep knee flexion, back flat on pad' },
  { id: 'leg_press', legacyIds: ['lib_leg_press'], legacyNames: ['45° Leg Press'], name: 'Leg Press', primaryMuscle: 'quads', secondaryMuscle: 'glutes', movementPattern: 'squat', equipment: 'machine', swapGroup: 'squat', sets: 3, reps: '10-15', rest: 120, cue: 'Full depth without lower back rounding' },
  { id: 'leg_extension', legacyIds: ['lib_leg_extension', 'leg_ext', 'leg_extension_b'], name: 'Leg Extension Machine', primaryMuscle: 'quads', movementPattern: 'isolation', equipment: 'machine', swapGroup: 'quad_isolation', sets: 3, reps: '12-15', rest: 75, cue: 'Squeeze quads at top lockout' },
  { id: 'rdl', legacyIds: ['lib_rdl', 'ex_rdl', 'romanian_deadlift'], name: 'Romanian Deadlift', primaryMuscle: 'hamstrings', secondaryMuscle: 'glutes', movementPattern: 'hinge', equipment: 'barbell', swapGroup: 'hinge', sets: 3, reps: '8-12', rest: 150, cue: 'Push hips back, feel hamstring stretch' },
  { id: 'leg_curl', legacyIds: ['lib_leg_curl', 'hamstring_curl', 'hamstring_curl_b'], name: 'Seated / Lying Leg Curl', primaryMuscle: 'hamstrings', movementPattern: 'isolation', equipment: 'machine', swapGroup: 'hamstring_isolation', sets: 3, reps: '10-15', rest: 90, cue: 'Slow controlled eccentric' },
  { id: 'deadlift', legacyIds: [], name: 'Barbell Deadlift', primaryMuscle: 'back', secondaryMuscle: 'hamstrings', movementPattern: 'hinge', equipment: 'barbell', swapGroup: 'hinge', sets: 2, reps: '4-6', rest: 240, cue: 'Brace hard, push floor away' },
  { id: 'hip_thrust', legacyIds: [], name: 'Barbell Hip Thrust', primaryMuscle: 'glutes', secondaryMuscle: 'hamstrings', movementPattern: 'hinge', equipment: 'barbell', swapGroup: 'glute_drive', sets: 3, reps: '8-12', rest: 120, cue: 'Drive hips to lockout, pause at top' },
  { id: 'bulgarian_split_squat', legacyIds: [], name: 'Bulgarian Split Squat', primaryMuscle: 'quads', secondaryMuscle: 'glutes', movementPattern: 'squat', equipment: 'dumbbell', bilateralDumbbell: true, swapGroup: 'squat', sets: 3, reps: '8-12', rest: 120, cue: 'Rear foot elevated, drop hips deep' },
  { id: 'walking_lunges', legacyIds: [], name: 'Walking Lunges', primaryMuscle: 'quads', secondaryMuscle: 'glutes', movementPattern: 'squat', equipment: 'dumbbell', bilateralDumbbell: true, swapGroup: 'squat', sets: 3, reps: '10-16', rest: 90, cue: 'Long controlled strides' },
  { id: 'calf_raise', legacyIds: ['lib_calf_raise', 'ex_calf_raise', 'calf_stand'], name: 'Standing Calf Raise', primaryMuscle: 'calves', movementPattern: 'isolation', equipment: 'machine', swapGroup: 'calf_raise', sets: 4, reps: '12-20', rest: 60, cue: 'Deep pause at bottom stretch' },
  { id: 'seated_calf_raise', legacyIds: [], name: 'Seated Calf Raise', primaryMuscle: 'calves', movementPattern: 'isolation', equipment: 'machine', swapGroup: 'calf_raise', sets: 3, reps: '12-20', rest: 60, cue: 'Full ankle range of motion' },

  // Core
  { id: 'cable_crunch', legacyIds: [], name: 'Cable Crunch', primaryMuscle: 'core', movementPattern: 'isolation', equipment: 'cable', swapGroup: 'core_flexion', sets: 3, reps: '12-15', rest: 60, cue: 'Flex spine toward pelvis, hips stationary' },
  { id: 'hanging_leg_raise', legacyIds: [], name: 'Hanging Leg Raise', primaryMuscle: 'core', movementPattern: 'isolation', equipment: 'bodyweight', swapGroup: 'core_flexion', sets: 3, reps: '10-15', rest: 60, cue: 'Curl pelvis up, control descent', bodyweight: true },
  { id: 'ab_wheel', legacyIds: [], name: 'Ab Wheel Rollout', primaryMuscle: 'core', movementPattern: 'carry', equipment: 'bodyweight', swapGroup: 'core_anti_extension', sets: 3, reps: '8-12', rest: 60, cue: 'Keep core braced, avoid lower back sag', bodyweight: true },
  { id: 'plank', legacyIds: [], name: 'Plank', primaryMuscle: 'core', movementPattern: 'carry', equipment: 'bodyweight', swapGroup: 'core_anti_extension', sets: 3, reps: '45-60s', rest: 60, cue: 'Squeeze glutes and abs', bodyweight: true },

  // v3 additive pack (Dumbbells-Only + Hotel/Bodyweight profiles)
  ...EXTENDED_EXERCISE_PACK,
] as const;

export function normalizeExerciseName(value: string | null | undefined): string {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const BUILTIN_BY_ID = new Map<string, ExerciseDefinition>();
const BUILTIN_BY_NAME = new Map<string, ExerciseDefinition>();

for (const ex of EXERCISE_CATALOG) {
  BUILTIN_BY_ID.set(ex.id, ex);
  for (const legacyId of ex.legacyIds ?? []) {
    BUILTIN_BY_ID.set(legacyId, ex);
  }
  BUILTIN_BY_NAME.set(normalizeExerciseName(ex.name), ex);
  for (const legacyName of ex.legacyNames ?? []) {
    BUILTIN_BY_NAME.set(normalizeExerciseName(legacyName), ex);
  }
}

export function getAllExercises(customExercises: readonly ExerciseDefinition[] = []): ExerciseDefinition[] {
  return [...EXERCISE_CATALOG, ...customExercises];
}

export function getExerciseById(
  idOrName: string | null | undefined,
  customExercises: readonly ExerciseDefinition[] = []
): ExerciseDefinition | null {
  if (!idOrName) return null;
  const key = String(idOrName).trim();
  const builtIn = BUILTIN_BY_ID.get(key);
  if (builtIn) return builtIn;

  for (const custom of customExercises) {
    if (custom.id === key || (custom.legacyIds ?? []).includes(key)) {
      return custom;
    }
  }

  const norm = normalizeExerciseName(key);
  if (!norm) return null;
  const byName = BUILTIN_BY_NAME.get(norm);
  if (byName) return byName;

  for (const custom of customExercises) {
    if (normalizeExerciseName(custom.name) === norm) {
      return custom;
    }
  }
  return null;
}

const GYM_QUERY_SYNONYMS: Readonly<Record<string, readonly string[]>> = {
  rdl: ['romanian', 'deadlift'],
  sldl: ['romanian', 'deadlift', 'stiff'],
  dl: ['deadlift'],
  db: ['dumbbell'],
  dbs: ['dumbbell'],
  bb: ['barbell'],
  ohp: ['overhead', 'press', 'shoulder'],
  bp: ['bench', 'press'],
  cgbp: ['close', 'grip', 'bench'],
  inc: ['incline'],
  dec: ['decline'],
  lat: ['lat', 'lateral'],
  lats: ['lat', 'back'],
  ez: ['ez', 'bar'],
  tri: ['triceps', 'tricep'],
  tris: ['triceps', 'tricep'],
  tricep: ['triceps'],
  bi: ['biceps', 'bicep'],
  bis: ['biceps', 'bicep'],
  bicep: ['biceps'],
  delt: ['shoulders', 'delt'],
  delts: ['shoulders', 'delt'],
  shoulder: ['shoulders'],
  ham: ['hamstrings', 'hamstring'],
  hams: ['hamstrings', 'hamstring'],
  quad: ['quads'],
  calf: ['calves', 'calf'],
  glute: ['glutes', 'glute'],
  abs: ['core', 'ab', 'crunch'],
  ab: ['core', 'ab'],
  trap: ['back', 'traps', 'shrug'],
  traps: ['back', 'traps', 'shrug'],
  pec: ['chest', 'pec'],
  pecs: ['chest', 'pec'],
  pullup: ['pull', 'ups'],
  pullups: ['pull', 'ups'],
  chinup: ['chin', 'ups'],
  chinups: ['chin', 'ups'],
  pushup: ['push', 'ups'],
  pushups: ['push', 'ups'],
  ext: ['extension'],
  flye: ['fly'],
  flyes: ['fly'],
  flies: ['fly'],
  skull: ['skull', 'crushers'],
  skullcrusher: ['skull', 'crushers'],
  bss: ['bulgarian', 'split', 'squat'],
  kb: ['dumbbell', 'kettlebell'],
  bw: ['bodyweight'],
  mach: ['machine'],
  smith: ['smith'],
};

function boundedEditDistance(a: string, b: string, maxDist: number): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (la === 0) return lb;
  if (lb === 0) return la;

  const prev = new Array<number>(lb + 1);
  const curr = new Array<number>(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;

  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      let val = Math.min(prev[j]! + 1, curr[j - 1]! + 1, prev[j - 1]! + cost);
      // Adjacent transposition (e.g. "bnech" -> "bench") counts as 1 edit
      if (
        i > 1 &&
        j > 1 &&
        ca === b.charCodeAt(j - 2) &&
        a.charCodeAt(i - 2) === b.charCodeAt(j - 1)
      ) {
        val = Math.min(val, prev[j - 1]!);
      }
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    for (let j = 0; j <= lb; j++) prev[j] = curr[j]!;
  }
  return prev[lb]!;
}

function scoreTokenAgainstWords(token: string, words: readonly string[]): number {
  let best = 0;
  const maxDist = token.length >= 7 ? 2 : token.length >= 4 ? 1 : 0;

  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    if (w === token) return 100;
    if (w.startsWith(token)) {
      best = Math.max(best, 84);
      continue;
    }
    if (token.length >= 3 && w.includes(token)) {
      best = Math.max(best, 72);
      continue;
    }
    if (maxDist > 0 && w.length >= 3) {
      const dist = boundedEditDistance(token, w, maxDist);
      if (dist <= maxDist) {
        best = Math.max(best, dist === 1 ? 62 : 48);
      }
    }
  }
  return best;
}

function scoreExerciseSearchMatch(ex: ExerciseDefinition, normalizedQuery: string): number {
  const normName = normalizeExerciseName(ex.name);
  const normId = normalizeExerciseName(ex.id);
  const aliasStr = (ex.aliases ?? []).map(normalizeExerciseName).join(' ');
  const legacyStr = (ex.legacyNames ?? []).map(normalizeExerciseName).join(' ');
  const haystack = `${normName} ${normId} ${aliasStr} ${legacyStr} ${ex.primaryMuscle} ${ex.secondaryMuscle ?? ''} ${ex.equipment} ${normalizeExerciseName(ex.swapGroup)}`.trim();

  if (normName === normalizedQuery || normId === normalizedQuery) return 1000;
  if (normName.startsWith(normalizedQuery)) return 900;
  if (normName.includes(normalizedQuery)) return 820;

  const words = haystack.split(/\s+/).filter(Boolean);
  const rawTokens = normalizedQuery.split(/\s+/).filter(Boolean);
  if (rawTokens.length === 0) return 0;

  let totalScore = 0;
  for (const tok of rawTokens) {
    let tokScore = scoreTokenAgainstWords(tok, words);
    const expanded = GYM_QUERY_SYNONYMS[tok];
    if (expanded) {
      if (expanded.length === 1) {
        tokScore = Math.max(tokScore, scoreTokenAgainstWords(expanded[0]!, words));
      } else {
        // Multi-word shorthand like "rdl" -> ["romanian", "deadlift"] or "ohp" -> ["overhead", "press", "shoulder"]
        let matched = 0;
        let sum = 0;
        for (const syn of expanded) {
          const s = scoreTokenAgainstWords(syn, words);
          if (s >= 60) {
            matched += 1;
            sum += s;
          }
        }
        if (matched >= Math.min(2, expanded.length)) {
          tokScore = Math.max(tokScore, Math.round(sum / matched) + 12);
        } else if (matched === 1) {
          tokScore = Math.max(tokScore, Math.round(sum * 0.72));
        }
      }
    }

    if (tokScore <= 0) return 0;
    totalScore += tokScore;
  }

  const avgScore = totalScore / rawTokens.length;
  // Bonus when query tokens appear directly in the exercise name
  const nameWords = normName.split(/\s+/).filter(Boolean);
  let nameHits = 0;
  for (const tok of rawTokens) {
    const expanded = GYM_QUERY_SYNONYMS[tok];
    if (
      scoreTokenAgainstWords(tok, nameWords) >= 60 ||
      (expanded && expanded.some((s) => scoreTokenAgainstWords(s, nameWords) >= 60))
    ) {
      nameHits += 1;
    }
  }
  return Math.round(avgScore * 5 + (nameHits / rawTokens.length) * 140);
}

export function searchExerciseList(
  pool: readonly ExerciseDefinition[],
  query: string
): ExerciseDefinition[] {
  const q = normalizeExerciseName(query);
  if (!q) return [...pool];

  const scored: { ex: ExerciseDefinition; score: number; idx: number }[] = [];
  for (let i = 0; i < pool.length; i++) {
    const ex = pool[i]!;
    const score = scoreExerciseSearchMatch(ex, q);
    if (score > 0) {
      scored.push({ ex, score, idx: i });
    }
  }
  scored.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx));
  return scored.map((s) => s.ex);
}

export function searchExercises(
  query: string,
  muscleFilter: MuscleId | '' = '',
  customExercises: readonly ExerciseDefinition[] = []
): ExerciseDefinition[] {
  const pool = getAllExercises(customExercises).filter((ex) => {
    if (muscleFilter && ex.primaryMuscle !== muscleFilter) return false;
    return true;
  });
  return searchExerciseList(pool, query);
}

export function getSwapAlternatives(
  exerciseId: string,
  customExercises: readonly ExerciseDefinition[] = []
): ExerciseDefinition[] {
  const current = getExerciseById(exerciseId, customExercises);
  if (!current) return [];
  const all = getAllExercises(customExercises).filter((ex) => ex.id !== current.id);
  const sameSwapGroup = all.filter((ex) => ex.swapGroup === current.swapGroup);
  if (sameSwapGroup.length > 0) return sameSwapGroup;
  return all.filter((ex) => ex.primaryMuscle === current.primaryMuscle);
}

export function isExerciseBodyweight(
  ex: Partial<Pick<WorkoutExercise, 'bodyweight' | 'equipment'>> | null | undefined,
  catalogEx: ExerciseDefinition | null = null
): boolean {
  return Boolean(
    ex?.bodyweight ||
      catalogEx?.bodyweight ||
      ex?.equipment === 'bodyweight' ||
      catalogEx?.equipment === 'bodyweight'
  );
}
