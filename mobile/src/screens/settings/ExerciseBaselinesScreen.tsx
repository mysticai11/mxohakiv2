/**
 * HAKI Native Exercise Baselines Screen & Root Quick-Edit Sheet (Item 8)
 *
 * Guarantees:
 * - Search + 8 muscle-group filter chips (`All`, `Chest`, `Back`, `Shoulders`,
 *   `Quads`, `Hamstrings`, `Arms`, `Core`) over a flat hairline-divided list.
 * - Shows current working baseline (`80 kg × 8`, tabular numerals) or `Not set`.
 * - 1-tap row opens bottom `PhysicsSheet` quick-editor with Flywheel weight & rep
 *   steppers, Seed-as-PR toggle, Save, and Clear actions via `activeSessionStore`.
 * - Strictly adheres to HAKI native portal, worklet, and tactile primitive invariants.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronLeft, ChevronRight, Search, Trash2, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  computeE1RM,
  formatE1RM,
  formatLoadWithUnit,
  formatMuscleLabel,
  getAllExercises,
  getExerciseById,
  kgToUnit,
  unitToKg,
} from '../../domain';
import type { ExerciseDefinition } from '../../domain/types';
import {
  ChoiceChip,
  EmptySearchState,
  FlywheelStepper,
  RecessedWell,
  TactileButton,
  TactilePressable,
  TactileSwitch,
} from '../../kit';
import { tactile } from '../../native/tactile';
import { usePhase5Overlay } from '../../navigation/Phase5OverlayHost';
import { useActiveSessionStore } from '../../state/activeSessionStore';
import { usePreferencesStore } from '../../state/preferencesStore';
import {
  NATIVE_FONT_FAMILY,
  RADII,
  SPACING,
  TABULAR_NUMS_STYLE,
  useTheme,
} from '../../theme';
import {
  BASELINE_MUSCLE_FILTERS,
  filterBaselineExercises,
  type BaselineMuscleFilter,
} from './baselineHelpers';

export {
  BASELINE_MUSCLE_FILTERS,
  filterBaselineExercises,
  type BaselineMuscleFilter,
};

function formatEquipmentLabel(equipment: ExerciseDefinition['equipment']): string {
  switch (equipment) {
    case 'barbell':
      return 'Barbell';
    case 'dumbbell':
      return 'Dumbbell';
    case 'cable':
      return 'Cable';
    case 'machine':
      return 'Machine';
    case 'bodyweight':
      return 'Bodyweight';
    default:
      return 'Free Weight';
  }
}

export interface ExerciseBaselinesScreenProps {
  readonly onBack: () => void;
}

export function ExerciseBaselinesScreen({
  onBack,
}: ExerciseBaselinesScreenProps): React.ReactElement {
  const { palette, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { openPhase5Sheet } = usePhase5Overlay();

  const profile = useActiveSessionStore((s) => s.profile);
  const exerciseBaselines = useActiveSessionStore((s) => s.exerciseBaselines);
  const unit = usePreferencesStore((s) => s.unit);

  const [query, setQuery] = useState<string>('');
  const [muscleFilter, setMuscleFilter] = useState<BaselineMuscleFilter>('all');
  const listRef = useRef<React.ComponentRef<typeof FlatList<ExerciseDefinition>> | null>(null);

  const allExercises = useMemo(
    () => getAllExercises(profile?.customExercises ?? []),
    [profile?.customExercises]
  );

  const filteredExercises = useMemo(() => {
    const matched = filterBaselineExercises(allExercises, query, muscleFilter);
    if (query.trim().length > 0) return matched;
    return [...matched].sort((a, b) => {
      const aHas = Boolean(exerciseBaselines[a.id]?.workingWeightKg);
      const bHas = Boolean(exerciseBaselines[b.id]?.workingWeightKg);
      if (aHas !== bHas) return aHas ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }, [allExercises, exerciseBaselines, muscleFilter, query]);

  const configuredCount = useMemo(
    () =>
      Object.values(exerciseBaselines).filter(
        (b) => b && b.workingWeightKg !== null && b.workingWeightKg > 0
      ).length,
    [exerciseBaselines]
  );

  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [muscleFilter, query]);

  const renderItem = useCallback(
    ({ item }: { readonly item: ExerciseDefinition }) => {
      const base = exerciseBaselines[item.id];
      const hasBaseline = Boolean(base && base.workingWeightKg !== null && base.workingWeightKg > 0);
      const baselineDisplay =
        hasBaseline && base && base.workingWeightKg !== null
          ? `${formatLoadWithUnit(base.workingWeightKg, unit)} × ${base.workingReps}`
          : 'Not set';

      return (
        <TactilePressable
          onPress={() => {
            tactile.navTap();
            openPhase5Sheet({ id: 'exercise_baseline_edit', exerciseId: item.id });
          }}
          pressedScale={0.985}
          accessibilityRole="button"
          accessibilityLabel={`${item.name}, baseline ${baselineDisplay}`}
          accessibilityHint="Double tap to edit working weight and reps"
          contentStyle={styles.listRow}
        >
          <View style={styles.rowTextCol}>
            <Text
              style={[styles.rowTitle, { color: palette.textPrimary }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.35}
            >
              {item.name}
            </Text>
            <Text
              style={[styles.rowMeta, { color: palette.textMuted }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.35}
            >
              {formatMuscleLabel(item.primaryMuscle)} · {formatEquipmentLabel(item.equipment)}
              {base?.seedPR ? ' · PR seeded' : ''}
            </Text>
          </View>

          <View style={styles.rowValueCluster}>
            <Text
              style={[
                hasBaseline ? styles.rowValueSet : styles.rowValueUnset,
                TABULAR_NUMS_STYLE,
                {
                  color: hasBaseline ? palette.textPrimary : palette.textMuted,
                },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
            >
              {baselineDisplay}
            </Text>
            <ChevronRight size={16} strokeWidth={2} color={palette.textMuted} />
          </View>
        </TactilePressable>
      );
    },
    [exerciseBaselines, openPhase5Sheet, palette.textMuted, palette.textPrimary, unit]
  );

  const renderSeparator = useCallback(
    () => <View style={[styles.hairline, { backgroundColor: palette.hairline }]} />,
    [palette.hairline]
  );

  const fadeStart = isDark ? 'rgba(11,12,15,0)' : 'rgba(244,242,236,0)';

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top + 8, 18),
            backgroundColor: palette.bg,
            borderBottomColor: palette.hairline,
          },
        ]}
      >
        <TactilePressable
          onPress={() => {
            tactile.navTap();
            onBack();
          }}
          hitSlop={8}
          pressedScale={0.92}
          accessibilityRole="button"
          accessibilityLabel="Back"
          contentStyle={[
            styles.backBtn,
            { backgroundColor: palette.elevated, borderColor: palette.hairline },
          ]}
        >
          <ChevronLeft size={20} color={palette.textPrimary} strokeWidth={2.2} />
        </TactilePressable>

        <View style={styles.headerTitleCol}>
          <Text
            style={[styles.headerTitle, { color: palette.textPrimary }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
          >
            Starting Weights
          </Text>
          <Text
            style={[styles.headerSubtitle, TABULAR_NUMS_STYLE, { color: palette.textMuted }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
          >
            {configuredCount} configured · {allExercises.length} exercises
          </Text>
        </View>
      </View>

      <View style={styles.controlsBlock}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: palette.well, borderColor: palette.border },
          ]}
        >
          <Search size={16} strokeWidth={2} color={palette.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search exercises or equipment..."
            placeholderTextColor={palette.textMuted}
            accessibilityLabel="Search exercises for baseline"
            returnKeyType="search"
            style={[styles.searchInput, { color: palette.textPrimary }]}
          />
          {query.length > 0 ? (
            <TactilePressable
              onPress={() => {
                tactile.navTap();
                setQuery('');
              }}
              hitSlop={8}
              pressedScale={0.9}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              contentStyle={styles.clearSearchBtn}
            >
              <X size={15} strokeWidth={2.2} color={palette.textMuted} />
            </TactilePressable>
          ) : null}
        </View>

        <View style={styles.filterStripWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipsRow}
          >
            {BASELINE_MUSCLE_FILTERS.map((f) => (
              <ChoiceChip
                key={f.id}
                label={f.label}
                selected={muscleFilter === f.id}
                onPress={() => {
                  setMuscleFilter(f.id);
                }}
              />
            ))}
          </ScrollView>
          <LinearGradient
            colors={[fadeStart, palette.bg]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            pointerEvents="none"
            style={styles.filterRightFade}
          />
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={filteredExercises}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ItemSeparatorComponent={renderSeparator}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={16}
        maxToRenderPerBatch={14}
        windowSize={6}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Math.max(insets.bottom + 24, 32) },
        ]}
        ListEmptyComponent={
          <EmptySearchState
            query={
              query ||
              (muscleFilter !== 'all'
                ? BASELINE_MUSCLE_FILTERS.find((m) => m.id === muscleFilter)?.label ?? ''
                : '')
            }
            onClear={() => {
              setQuery('');
              setMuscleFilter('all');
            }}
          />
        }
      />
    </View>
  );
}

export interface ExerciseBaselineEditSheetBodyProps {
  readonly exerciseId: string;
  readonly onClose: () => void;
}

export function ExerciseBaselineEditSheetBody({
  exerciseId,
  onClose,
}: ExerciseBaselineEditSheetBodyProps): React.ReactElement {
  const { palette } = useTheme();
  const profile = useActiveSessionStore((s) => s.profile);
  const exerciseBaselines = useActiveSessionStore((s) => s.exerciseBaselines);
  const setManualExerciseBaseline = useActiveSessionStore((s) => s.setManualExerciseBaseline);
  const clearExerciseBaseline = useActiveSessionStore((s) => s.clearExerciseBaseline);
  const unit = usePreferencesStore((s) => s.unit);

  const exercise = useMemo(
    () => getExerciseById(exerciseId, profile?.customExercises ?? []),
    [exerciseId, profile?.customExercises]
  );

  const existing = exerciseBaselines[exerciseId] ?? null;
  const hasExisting = Boolean(
    existing && existing.workingWeightKg !== null && existing.workingWeightKg > 0
  );

  const stepDisplay =
    unit === 'lb'
      ? profile?.weightIncrementLb && profile.weightIncrementLb > 0
        ? profile.weightIncrementLb
        : 5
      : profile?.weightIncrementKg && profile.weightIncrementKg > 0
        ? profile.weightIncrementKg
        : 2.5;

  const initialDisplayWeight = useMemo(() => {
    if (existing && existing.workingWeightKg !== null && existing.workingWeightKg > 0) {
      const converted = kgToUnit(existing.workingWeightKg, unit);
      return unit === 'lb' ? Math.round(converted) : Math.round(converted * 2) / 2;
    }
    return unit === 'lb' ? 135 : 60;
  }, [existing, unit]);

  const [displayWeight, setDisplayWeight] = useState<number>(initialDisplayWeight);
  const [reps, setReps] = useState<number>(existing?.workingReps ?? 8);
  const [seedPR, setSeedPR] = useState<boolean>(Boolean(existing?.seedPR));
  const [saving, setSaving] = useState<boolean>(false);

  const baselineSyncKey = `${exerciseId}|${existing?.seedPR ?? ''}|${existing?.workingReps ?? ''}|${initialDisplayWeight}`;
  const [prevBaselineSyncKey, setPrevBaselineSyncKey] = useState<string>(baselineSyncKey);
  if (prevBaselineSyncKey !== baselineSyncKey) {
    setPrevBaselineSyncKey(baselineSyncKey);
    setDisplayWeight(initialDisplayWeight);
    setReps(existing?.workingReps ?? 8);
    setSeedPR(Boolean(existing?.seedPR));
  }

  const weightKg = useMemo(() => unitToKg(displayWeight, unit), [displayWeight, unit]);
  const est1RmKg = useMemo(() => computeE1RM(weightKg, reps), [reps, weightKg]);

  const handleSave = useCallback(async () => {
    if (saving || weightKg <= 0) return;
    setSaving(true);
    try {
      await setManualExerciseBaseline({
        exerciseId,
        weightKg,
        reps,
        seedPR,
      });
      tactile.setLatch(1.0, false);
      onClose();
    } finally {
      setSaving(false);
    }
  }, [exerciseId, onClose, reps, saving, seedPR, setManualExerciseBaseline, weightKg]);

  const handleClear = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    try {
      await clearExerciseBaseline(exerciseId);
      tactile.hydraulicRelease();
      onClose();
    } finally {
      setSaving(false);
    }
  }, [clearExerciseBaseline, exerciseId, onClose, saving]);

  return (
    <View style={styles.sheetStack}>
      <View style={styles.sheetMetaRow}>
        <Text
          style={[styles.sheetMetaText, { color: palette.textMuted }]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
        >
          {exercise
            ? `${formatMuscleLabel(exercise.primaryMuscle)} · ${formatEquipmentLabel(exercise.equipment)}`
            : 'Working weight & rep target'}
        </Text>
        {est1RmKg !== null ? (
          <Text
            style={[styles.sheetE1rmText, TABULAR_NUMS_STYLE, { color: palette.copperText }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
          >
            Est. 1RM {formatE1RM(est1RmKg, unit)}
          </Text>
        ) : null}
      </View>

      <FlywheelStepper
        label={`Working Weight (${unit})`}
        value={displayWeight}
        onChange={setDisplayWeight}
        step={stepDisplay}
        min={stepDisplay}
        max={unit === 'lb' ? 1100 : 500}
        decimals={unit === 'lb' ? 0 : 1}
        unit={unit}
        massReference={unit === 'lb' ? 495 : 220}
      />

      <FlywheelStepper
        label="Working Reps"
        value={reps}
        onChange={setReps}
        step={1}
        min={1}
        max={50}
        decimals={0}
        unit="reps"
        massReference={20}
      />

      <RecessedWell radius={14} padding={12}>
        <View style={styles.seedRow}>
          <View style={styles.seedTextCol}>
            <Text style={[styles.seedTitle, { color: palette.textPrimary }]}>
              Count toward History Bests
            </Text>
            <Text style={[styles.seedSub, { color: palette.textMuted }]}>
              Include this starting load as a seeded PR until beaten in a session
            </Text>
          </View>
          <TactileSwitch
            value={seedPR}
            onValueChange={(next) => {
              setSeedPR(next);
              if (next) tactile.magneticSnap();
              else tactile.navTap();
            }}
            accessibilityLabel="Seed baseline as personal record"
          />
        </View>
      </RecessedWell>

      <View style={styles.sheetActions}>
        <TactileButton
          label={saving ? 'Saving…' : 'Save Baseline'}
          variant="primary"
          fullWidth
          disabled={saving || weightKg <= 0}
          onPress={() => void handleSave()}
        />
        {hasExisting ? (
          <TactileButton
            label="Clear Baseline"
            variant="ghost"
            fullWidth
            disabled={saving}
            leftIcon={<Trash2 size={15} strokeWidth={2} color={palette.dangerText} />}
            onPress={() => void handleClear()}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.screenHorizontal,
    paddingBottom: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: RADII.chip,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  headerTitle: {
    fontFamily: NATIVE_FONT_FAMILY.displaySemiBold,
    fontSize: 20,
    lineHeight: 24,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontFamily: NATIVE_FONT_FAMILY.sansRegular,
    fontSize: 12,
    lineHeight: 16,
  },
  controlsBlock: {
    paddingTop: SPACING.md,
    gap: SPACING.sm,
  },
  searchBox: {
    marginHorizontal: SPACING.screenHorizontal,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    minHeight: 44,
    borderRadius: RADII.chip,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontFamily: NATIVE_FONT_FAMILY.sansRegular,
    fontSize: 14,
    paddingVertical: 10,
  },
  clearSearchBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterStripWrap: {
    position: 'relative',
  },
  filterChipsRow: {
    paddingHorizontal: SPACING.screenHorizontal,
    paddingRight: 36,
    paddingVertical: SPACING.xs,
    gap: SPACING.sm,
    alignItems: 'center',
  },
  filterRightFade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: 28,
  },
  listContent: {
    paddingHorizontal: SPACING.screenHorizontal,
    paddingTop: SPACING.xs,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    minHeight: 58,
    paddingVertical: SPACING.md,
  },
  rowTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitle: {
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 14.5,
    lineHeight: 19,
  },
  rowMeta: {
    fontFamily: NATIVE_FONT_FAMILY.sansRegular,
    fontSize: 12,
    lineHeight: 16,
  },
  rowValueCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  rowValueSet: {
    fontFamily: NATIVE_FONT_FAMILY.monoSemiBold,
    fontSize: 13.5,
    lineHeight: 18,
  },
  rowValueUnset: {
    fontFamily: NATIVE_FONT_FAMILY.sansMedium,
    fontSize: 12.5,
    lineHeight: 18,
  },
  hairline: {
    height: StyleSheet.hairlineWidth,
  },
  sheetStack: {
    gap: SPACING.lg,
    paddingBottom: SPACING.sm,
  },
  sheetMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  sheetMetaText: {
    flex: 1,
    minWidth: 0,
    fontFamily: NATIVE_FONT_FAMILY.sansMedium,
    fontSize: 12.5,
  },
  sheetE1rmText: {
    fontFamily: NATIVE_FONT_FAMILY.monoSemiBold,
    fontSize: 12.5,
    flexShrink: 0,
  },
  seedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  seedTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  seedTitle: {
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 13.5,
    lineHeight: 18,
  },
  seedSub: {
    fontFamily: NATIVE_FONT_FAMILY.sansRegular,
    fontSize: 11.5,
    lineHeight: 16,
  },
  sheetActions: {
    gap: SPACING.sm,
    paddingTop: SPACING.xs,
  },
});
