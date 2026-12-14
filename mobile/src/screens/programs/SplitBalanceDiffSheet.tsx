/**
 * HAKI Native Split Balance Diff Sheet (Root-Portal Layer 9998)
 *
 * Driven by an explicit `CalibrationPhase` FSM (`idle -> calibrating ->
 * reviewing_diff -> committing -> idle`) so committing a balanced split NEVER
 * re-flashes the calibration loader.
 *
 * Guarantees:
 * - Plain human English throughout (zero MAV/MRV/HIT jargon, zero "lifts").
 * - Detected training style badge + 1-tap style override (`TRAINING_PHILOSOPHY_OPTIONS`)
 *   recomputing the diff instantaneously.
 * - Philosophy-synced coverage score (`computePhilosophySplitCoverage`) guaranteed
 *   never to regress (`8/10 -> 7/10`).
 * - Per-day toggle, per-exercise set +/-, swap, add, and remove controls with
 *   `keyboardShouldPersistTaps="handled"`.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ArrowLeftRight,
  Check,
  Minus,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  ReduceMotion,
  withTiming,
} from 'react-native-reanimated';
import {
  formatMuscleLabel,
  getExerciseById,
  searchExercises,
  splitBalancer,
} from '../../domain';
import type {
  SplitBalanceProposal,
  SplitDayDiff,
  TrainingPhilosophyId,
} from '../../domain/splitBalancer';
import type { TrainingProgram } from '../../domain/types';
import {
  ChoiceChip,
  EmptySearchState,
  RecessedWell,
  TactileButton,
  TactilePressable,
} from '../../kit';
import { tactile } from '../../native/tactile';
import { useActiveSessionStore } from '../../state/activeSessionStore';
import { usePreferencesStore } from '../../state/preferencesStore';
import { NATIVE_FONT_FAMILY, TABULAR_NUMS_STYLE, useTheme } from '../../theme';
import {
  transitionCalibrationPhase,
  type CalibrationPhase,
} from '../shared/phase6Helpers';

export interface SplitBalanceDiffSheetProps {
  readonly program: TrainingProgram;
  readonly onApprove: (
    updatedProgram: TrainingProgram,
    summaryLabel: string
  ) => Promise<void>;
  readonly onClose: () => void;
}

const CALIBRATION_TELEMETRY = [
  { label: 'Training style & effort cadence', pct: 34 },
  { label: 'Weekly sets across every muscle', pct: 70 },
  { label: 'Recovery spacing & session length', pct: 100 },
] as const;

export function SplitBalanceDiffSheet({
  program,
  onApprove,
  onClose,
}: SplitBalanceDiffSheetProps): React.ReactElement {
  const { palette } = useTheme();
  const gymSetup = usePreferencesStore((s) => s.gymSetup);
  const volumeLandmarkPreset = usePreferencesStore((s) => s.volumeLandmarkPreset);
  const profile = useActiveSessionStore((s) => s.profile);

  const workouts = useMemo(() => profile?.workouts ?? [], [profile?.workouts]);
  const customExercises = useMemo(
    () => profile?.customExercises ?? [],
    [profile?.customExercises]
  );

  const [phase, setPhase] = useState<CalibrationPhase>({ kind: 'calibrating', step: 0 });
  const phaseRef = useRef<CalibrationPhase>(phase);
  phaseRef.current = phase;
  const hasCompletedInitialCalibrationRef = useRef(false);

  const [overrideStyle, setOverrideStyle] = useState<TrainingPhilosophyId | null>(null);
  const [proposal, setProposal] = useState<SplitBalanceProposal | null>(null);
  const [dayDiffs, setDayDiffs] = useState<SplitDayDiff[]>([]);
  const [commitError, setCommitError] = useState<string | null>(null);

  // Inline swap/add sub-view inside the root-portal sheet (no nested modal!)
  const [pickerMode, setPickerMode] = useState<
    | { readonly kind: 'swap'; readonly dayId: string; readonly liftIdx: number }
    | { readonly kind: 'add'; readonly dayId: string }
    | null
  >(null);
  const [pickerQuery, setPickerQuery] = useState<string>('');
  const diffScrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const pickerScrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  // Fluid Reanimated progress beam & calm spark pulse during calibration
  const progressPctSV = useSharedValue<number>(18);
  const sparkScaleSV = useSharedValue<number>(1);

  useEffect(() => {
    if (phase.kind === 'calibrating') {
      const targetPct = CALIBRATION_TELEMETRY[phase.step]?.pct ?? 34;
      progressPctSV.value = withTiming(targetPct, {
        duration: 210,
        easing: Easing.out(Easing.cubic),
        reduceMotion: ReduceMotion.System,
      });
      sparkScaleSV.value = withRepeat(
        withSequence(
          withTiming(1.08, { duration: 420, easing: Easing.inOut(Easing.ease), reduceMotion: ReduceMotion.System }),
          withTiming(0.96, { duration: 420, easing: Easing.inOut(Easing.ease), reduceMotion: ReduceMotion.System })
        ),
        -1,
        true
      );
    } else {
      sparkScaleSV.value = withTiming(1, { duration: 160, reduceMotion: ReduceMotion.System });
    }
  }, [phase, progressPctSV, sparkScaleSV]);

  const progressFillAnimStyle = useAnimatedStyle(() => ({
    width: `${progressPctSV.value}%`,
  }));

  const sparkBadgeAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sparkScaleSV.value }],
  }));

  useEffect(() => {
    if (pickerMode) {
      pickerScrollRef.current?.scrollTo({ y: 0, animated: false });
    } else if (phase.kind === 'reviewing_diff') {
      diffScrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [phase.kind, pickerMode]);

  useEffect(() => {
    if (phaseRef.current.kind === 'committing') return;

    const computeNow = () => {
      if (phaseRef.current.kind === 'committing') return;
      const next = splitBalancer.balanceWeeklySplit({
        program,
        workouts,
        gymSetup,
        volumeLandmarkPreset,
        customExercises,
        overrideStyle,
      });
      setProposal(next);
      setDayDiffs(next ? [...next.dayDiffs] : []);
      hasCompletedInitialCalibrationRef.current = true;
      setPhase((cur) => transitionCalibrationPhase(cur, { type: 'READY_DIFF' }));
    };

    // Once initial calibration finishes, style override or background updates never re-flash the 540ms loader
    if (overrideStyle !== null) {
      const tPhase = setTimeout(() => {
        setPhase((cur) => transitionCalibrationPhase(cur, { type: 'OVERRIDE_STYLE' }));
      }, 0);
      const tOverride = setTimeout(() => {
        tactile.calibrationStep(2);
        computeNow();
      }, 180);
      return () => {
        clearTimeout(tPhase);
        clearTimeout(tOverride);
      };
    }

    if (hasCompletedInitialCalibrationRef.current) {
      const tImmediate = setTimeout(() => {
        computeNow();
      }, 0);
      return () => clearTimeout(tImmediate);
    }

    // Precision 540ms Warm Copper calibration cadence (150ms -> 340ms -> 540ms)
    const tStart = setTimeout(() => {
      setPhase((cur) =>
        transitionCalibrationPhase(cur, { type: 'OPEN_CALIBRATE', skipAnimation: false })
      );
      tactile.calibrationStep(0);
    }, 0);

    const t1 = setTimeout(() => {
      tactile.calibrationStep(1);
      setPhase((cur) =>
        transitionCalibrationPhase(cur, { type: 'ADVANCE_STEP', step: 1 })
      );
    }, 150);
    const t2 = setTimeout(() => {
      tactile.calibrationStep(2);
      setPhase((cur) =>
        transitionCalibrationPhase(cur, { type: 'ADVANCE_STEP', step: 2 })
      );
    }, 340);
    const t3 = setTimeout(() => {
      computeNow();
    }, 540);

    return () => {
      clearTimeout(tStart);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [program, workouts, gymSetup, volumeLandmarkPreset, customExercises, overrideStyle]);

  const materialized = useMemo(() => {
    if (!proposal || dayDiffs.length === 0) return null;
    return splitBalancer.materializeSplitBalanceProposal(
      program,
      dayDiffs,
      customExercises
    );
  }, [proposal, program, dayDiffs, customExercises]);

  const beforeCoverage = useMemo(
    () =>
      splitBalancer.computePhilosophySplitCoverage({
        program,
        workouts,
        volumeLandmarkPreset,
        customExercises,
        overrideStyle: proposal?.philosophy.style ?? overrideStyle,
      }),
    [program, workouts, volumeLandmarkPreset, customExercises, proposal?.philosophy.style, overrideStyle]
  );

  const afterCoverage = useMemo(() => {
    if (!materialized) return beforeCoverage;
    return splitBalancer.computePhilosophySplitCoverage({
      program: materialized.proposedProgram,
      workouts,
      volumeLandmarkPreset,
      customExercises,
      overrideStyle: proposal?.philosophy.style ?? overrideStyle,
    });
  }, [
    materialized,
    beforeCoverage,
    workouts,
    volumeLandmarkPreset,
    customExercises,
    proposal?.philosophy.style,
    overrideStyle,
  ]);

  const pickerResults = useMemo(() => {
    const results = searchExercises(pickerQuery, '', customExercises);
    return results.slice(0, pickerQuery.trim() ? 40 : 35);
  }, [pickerQuery, customExercises]);

  const handleToggleDay = (dayId: string) => {
    tactile.navTap();
    setCommitError(null);
    setDayDiffs((prev) =>
      prev.map((d) => (d.dayId === dayId ? { ...d, enabled: !d.enabled } : d))
    );
  };

  const handleAdjustSets = (dayId: string, liftIdx: number, delta: number) => {
    tactile.navTap();
    setCommitError(null);
    setDayDiffs((prev) =>
      prev.map((d) => {
        if (d.dayId !== dayId) return d;
        return {
          ...d,
          proposedLifts: d.proposedLifts.map((l, idx) =>
            idx === liftIdx
              ? { ...l, sets: Math.max(1, Math.min(8, l.sets + delta)) }
              : l
          ),
        };
      })
    );
  };

  const handleRemoveLift = (dayId: string, liftIdx: number) => {
    tactile.hydraulicRelease();
    setCommitError(null);
    setDayDiffs((prev) =>
      prev.map((d) => {
        if (d.dayId !== dayId) return d;
        if (d.proposedLifts.length <= 1) return d;
        return {
          ...d,
          proposedLifts: d.proposedLifts.filter((_, idx) => idx !== liftIdx),
        };
      })
    );
  };

  const handlePickExercise = (exerciseId: string) => {
    if (!pickerMode) return;
    tactile.magneticSnap();
    setCommitError(null);
    if (pickerMode.kind === 'swap') {
      const { dayId, liftIdx } = pickerMode;
      setDayDiffs((prev) =>
        prev.map((d) => {
          if (d.dayId !== dayId) return d;
          return {
            ...d,
            proposedLifts: d.proposedLifts.map((l, idx) =>
              idx === liftIdx ? { ...l, exerciseId } : l
            ),
          };
        })
      );
    } else {
      const { dayId } = pickerMode;
      setDayDiffs((prev) =>
        prev.map((d) => {
          if (d.dayId !== dayId) return d;
          return {
            ...d,
            proposedLifts: [
              ...d.proposedLifts,
              { exerciseId, sets: 3, repMin: 8, repMax: 12, restSec: 120 },
            ],
          };
        })
      );
    }
    setPickerMode(null);
    setPickerQuery('');
  };

  // R2.9: Await persistence BEFORE closing; surface inline error and stay open on failure
  const handleApprovePress = async () => {
    if (!materialized || !proposal || phaseRef.current.kind !== 'reviewing_diff') {
      return;
    }
    setCommitError(null);
    const nextPhase = transitionCalibrationPhase(phaseRef.current, {
      type: 'BEGIN_COMMIT',
    });
    phaseRef.current = nextPhase;
    setPhase(nextPhase);

    try {
      const targetProgram = materialized.proposedProgram;
      const summaryLabel = proposal.philosophy.shortLabel;
      await onApprove(targetProgram, summaryLabel);
      tactile.setLatch(0.7, false);
      onClose();
    } catch {
      tactile.validationReject();
      const recovered: CalibrationPhase = { kind: 'reviewing_diff' };
      phaseRef.current = recovered;
      setPhase(recovered);
      setCommitError('Could not save your balanced split. Your draft is still here—please try again.');
    }
  };

  // Inline exercise picker sub-view
  if (pickerMode) {
    return (
      <View style={styles.flexOne}>
        <View style={[styles.subBar, { borderBottomColor: palette.hairline }]}>
          <Text style={[styles.subBarTitle, { color: palette.textPrimary }]}>
            {pickerMode.kind === 'swap' ? 'Choose Replacement Exercise' : 'Add Exercise to Day'}
          </Text>
          <TactilePressable
            onPress={() => {
              tactile.navTap();
              setPickerMode(null);
              setPickerQuery('');
            }}
            hitSlop={10}
            pressedScale={0.94}
            accessibilityRole="button"
            accessibilityLabel="Back to split diff"
            contentStyle={[
              styles.smallBtn,
              { backgroundColor: palette.well, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.smallBtnText, { color: palette.textSecondary }]}>Back</Text>
          </TactilePressable>
        </View>

        <View style={styles.pickerSearchWrap}>
          <View
            style={[
              styles.searchField,
              { backgroundColor: palette.well, borderColor: palette.border },
            ]}
          >
            <Search size={15} strokeWidth={2} color={palette.textMuted} />
            <TextInput
              value={pickerQuery}
              onChangeText={setPickerQuery}
              placeholder="Search exercises or muscles..."
              placeholderTextColor={palette.textMuted}
              accessibilityLabel="Search exercises"
              style={[styles.searchInput, { color: palette.textPrimary }]}
            />
          </View>
        </View>

        <ScrollView
          ref={pickerScrollRef}
          style={styles.flexOne}
          contentContainerStyle={styles.pickerList}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {pickerResults.length === 0 ? (
            <EmptySearchState
              query={pickerQuery}
              subtitle="Try another muscle, equipment type, or clear your search."
              onClear={() => setPickerQuery('')}
            />
          ) : (
            pickerResults.map((ex, idx) => (
              <TactilePressable
                key={ex.id}
                onPress={() => handlePickExercise(ex.id)}
                pressedScale={0.985}
                accessibilityRole="button"
                accessibilityLabel={`Select ${ex.name}`}
                contentStyle={[
                  styles.pickerRow,
                  idx < pickerResults.length - 1 && styles.rowHairlineBottom,
                  { borderBottomColor: palette.hairline },
                ]}
              >
                <View style={styles.flexMin}>
                  <Text
                    numberOfLines={1}
                    maxFontSizeMultiplier={1.25}
                    style={[styles.pickerName, { color: palette.textPrimary }]}
                  >
                    {ex.name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    maxFontSizeMultiplier={1.25}
                    style={[styles.pickerMeta, { color: palette.textMuted }]}
                  >
                    {formatMuscleLabel(ex.primaryMuscle)} · {ex.equipment}
                  </Text>
                </View>
                <Plus size={16} strokeWidth={2} color={palette.textSecondary} />
              </TactilePressable>
            ))
          )}
        </ScrollView>
      </View>
    );
  }

  // Calibrating progress state — 540ms Warm Copper precision beam locking 3 telemetry rows
  if (phase.kind === 'calibrating') {
    const activeStage = CALIBRATION_TELEMETRY[phase.step] ?? CALIBRATION_TELEMETRY[0];
    return (
      <View style={styles.calibratingWrap}>
        <View style={styles.calibratingHeader}>
          <Animated.View
            style={[
              styles.sparkBadge,
              sparkBadgeAnimStyle,
              {
                backgroundColor: palette.copperSoft,
                borderColor: palette.copper,
              },
            ]}
          >
            <Sparkles size={18} strokeWidth={2} color={palette.copperText} />
          </Animated.View>
          <View style={styles.flexMin}>
            <Text style={[styles.calibratingTitle, { color: palette.textPrimary }]}>
              Calibrating Split Balance
            </Text>
            <Text style={[styles.calibratingSub, TABULAR_NUMS_STYLE, { color: palette.copperText }]}>
              PASS {phase.step + 1} / 3 · {activeStage.pct}%
            </Text>
          </View>
        </View>

        {/* Fluid Warm Copper progress beam */}
        <View style={[styles.progressTrack, { backgroundColor: palette.well }]}>
          <Animated.View
            style={[
              styles.progressFill,
              progressFillAnimStyle,
              {
                backgroundColor: palette.copper,
              },
            ]}
          />
        </View>

        {/* 3 locking telemetry rows */}
        <View style={styles.telemetryList}>
          {CALIBRATION_TELEMETRY.map((row, idx) => {
            const locked = idx <= phase.step;
            return (
              <View
                key={row.label}
                style={[
                  styles.telemetryRow,
                  {
                    backgroundColor: locked ? palette.surface : palette.well,
                    borderColor: locked ? palette.copper : palette.border,
                    opacity: locked ? 1 : 0.55,
                  },
                ]}
              >
                <View
                  style={[
                    styles.telemetryDot,
                    {
                      backgroundColor: locked ? palette.copper : palette.borderStrong,
                    },
                  ]}
                />
                <Text style={[styles.telemetryText, { color: palette.textPrimary }]}>
                  {row.label}
                </Text>
                <Text
                  style={[
                    styles.telemetryStatus,
                    TABULAR_NUMS_STYLE,
                    { color: locked ? palette.copperText : palette.textMuted },
                  ]}
                >
                  {locked ? 'LOCKED' : 'WAIT'}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  }

  if (!proposal || !materialized) {
    return (
      <View style={styles.calibratingWrap}>
        <Text style={[styles.calibratingSub, { color: palette.textMuted }]}>
          Your split already looks balanced.
        </Text>
        <TactileButton label="Close" variant="secondary" fullWidth onPress={onClose} />
      </View>
    );
  }

  const enabledDayCount = dayDiffs.filter((d) => d.enabled).length;

  return (
    <Animated.View entering={FadeInDown.duration(220)} style={styles.flexOne}>
      <ScrollView
        ref={diffScrollRef}
        style={styles.flexOne}
        contentContainerStyle={styles.diffScrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {commitError ? (
          <View
            accessibilityRole="alert"
            style={[
              styles.errorBanner,
              { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
            ]}
          >
            <Text style={[styles.errorBannerText, { color: palette.dangerText }]}>
              {commitError}
            </Text>
          </View>
        ) : null}

        {/* Detected Training Style + 1-Tap Philosophy Override */}
        <RecessedWell radius={16} padding={14}>
          <Text style={[styles.eyebrow, { color: palette.textMuted }]}>
            TRAINING STYLE
          </Text>
          <Text
            maxFontSizeMultiplier={1.25}
            style={[styles.styleTitle, { color: palette.textPrimary }]}
          >
            {proposal.philosophy.label}
          </Text>
          <Text style={[styles.styleSub, { color: palette.textSecondary }]}>
            {proposal.philosophy.usedZeroHistoryFallback
              ? 'Matched to your current split structure. Tap another style to adjust immediately.'
              : 'Matched to your recent set volume and effort. Tap any style to adjust immediately.'}
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.styleChipsRow}
          >
            {splitBalancer.TRAINING_PHILOSOPHY_OPTIONS.map((opt) => {
              const active = proposal.philosophy.style === opt.id;
              return (
                <ChoiceChip
                  key={opt.id}
                  label={opt.shortLabel}
                  selected={active}
                  onPress={() => {
                    setCommitError(null);
                    setOverrideStyle(opt.id);
                  }}
                />
              );
            })}
          </ScrollView>
        </RecessedWell>

        {/* Philosophy-Synced Coverage Before -> After */}
        <RecessedWell radius={16} padding={14}>
          <View style={styles.coverageHeader}>
            <View style={styles.flexMin}>
              <Text style={[styles.eyebrow, { color: palette.textMuted }]}>
                WEEKLY MUSCLE COVERAGE
              </Text>
              <Text
                maxFontSizeMultiplier={1.25}
                style={[
                  styles.coverageHeadline,
                  TABULAR_NUMS_STYLE,
                  { color: palette.textPrimary },
                ]}
              >
                {beforeCoverage.muscles.filter((m) => m.status === 'optimal').length}/
                {beforeCoverage.totalGroups}
                {'  →  '}
                {afterCoverage.muscles.filter((m) => m.status === 'optimal').length}/
                {afterCoverage.totalGroups} muscles on target
              </Text>
            </View>
          </View>
        </RecessedWell>

        {/* Per-Day Editable Diff Cards */}
        {dayDiffs.map((dayDiff) => (
          <View
            key={dayDiff.dayId}
            style={[
              styles.dayCard,
              {
                backgroundColor: palette.surface,
                borderColor: dayDiff.enabled ? palette.borderStrong : palette.border,
                opacity: dayDiff.enabled ? 1 : 0.62,
              },
            ]}
          >
            <View style={styles.dayHeaderRow}>
              <TactilePressable
                onPress={() => handleToggleDay(dayDiff.dayId)}
                pressedScale={0.985}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: dayDiff.enabled }}
                style={styles.flexMin}
                contentStyle={styles.dayToggleRow}
              >
                <View
                  style={[
                    styles.checkBox,
                    {
                      backgroundColor: dayDiff.enabled
                        ? palette.accentBright
                        : palette.well,
                      borderColor: dayDiff.enabled
                        ? palette.accentBright
                        : palette.borderStrong,
                    },
                  ]}
                >
                  {dayDiff.enabled ? (
                    <Check size={13} strokeWidth={2.5} color={palette.accentInk} />
                  ) : null}
                </View>
                <View style={styles.flexMin}>
                  <Text
                    maxFontSizeMultiplier={1.25}
                    style={[styles.dayTitle, { color: palette.textPrimary }]}
                    numberOfLines={2}
                  >
                    {dayDiff.dayTitle}
                  </Text>
                  <Text
                    style={[styles.dayMeta, TABULAR_NUMS_STYLE, { color: palette.textMuted }]}
                  >
                    {dayDiff.proposedLifts.length}{' '}
                    {dayDiff.proposedLifts.length === 1 ? 'exercise' : 'exercises'}
                  </Text>
                </View>
              </TactilePressable>

              <TactilePressable
                onPress={() => {
                  tactile.navTap();
                  setPickerMode({ kind: 'add', dayId: dayDiff.dayId });
                }}
                hitSlop={10}
                pressedScale={0.94}
                accessibilityRole="button"
                accessibilityLabel={`Add exercise to ${dayDiff.dayTitle}`}
                contentStyle={[
                  styles.smallBtn,
                  { backgroundColor: palette.well, borderColor: palette.border },
                ]}
              >
                <Plus size={14} strokeWidth={2.2} color={palette.textSecondary} />
                <Text style={[styles.smallBtnText, { color: palette.textSecondary }]}>Add</Text>
              </TactilePressable>
            </View>

            <View style={[styles.dayLiftList, { borderTopColor: palette.hairline }]}>
              {dayDiff.proposedLifts.map((lift, liftIdx) => {
                const def = getExerciseById(lift.exerciseId, customExercises);
                const exName = def?.name ?? lift.exerciseId;
                const isLast = liftIdx === dayDiff.proposedLifts.length - 1;
                return (
                  <View
                    key={`${dayDiff.dayId}-${lift.exerciseId}-${liftIdx}`}
                    style={[
                      styles.liftDiffRow,
                      !isLast && styles.rowHairlineBottom,
                      {
                        borderBottomColor: palette.hairline,
                      },
                    ]}
                  >
                    <View style={styles.flexMin}>
                      <Text
                        maxFontSizeMultiplier={1.25}
                        style={[styles.liftName, { color: palette.textPrimary }]}
                        numberOfLines={2}
                      >
                        {exName}
                      </Text>
                      <Text
                        style={[styles.liftSub, TABULAR_NUMS_STYLE, { color: palette.textMuted }]}
                      >
                        {lift.sets} {lift.sets === 1 ? 'set' : 'sets'} · {lift.repMin}–{lift.repMax} reps
                      </Text>
                    </View>

                    <View style={styles.liftControls}>
                      <TactilePressable
                        onPress={() => handleAdjustSets(dayDiff.dayId, liftIdx, -1)}
                        hitSlop={8}
                        pressedScale={0.9}
                        accessibilityRole="button"
                        accessibilityLabel={`Decrease sets for ${exName}`}
                        contentStyle={[
                          styles.iconCtrl,
                          { backgroundColor: palette.well, borderColor: palette.border },
                        ]}
                      >
                        <Minus size={13} strokeWidth={2.2} color={palette.textSecondary} />
                      </TactilePressable>
                      <Text
                        style={[styles.setsBadge, TABULAR_NUMS_STYLE, { color: palette.textPrimary }]}
                      >
                        {lift.sets}
                      </Text>
                      <TactilePressable
                        onPress={() => handleAdjustSets(dayDiff.dayId, liftIdx, 1)}
                        hitSlop={8}
                        pressedScale={0.9}
                        accessibilityRole="button"
                        accessibilityLabel={`Increase sets for ${exName}`}
                        contentStyle={[
                          styles.iconCtrl,
                          { backgroundColor: palette.well, borderColor: palette.border },
                        ]}
                      >
                        <Plus size={13} strokeWidth={2.2} color={palette.textSecondary} />
                      </TactilePressable>

                      <TactilePressable
                        onPress={() => {
                          tactile.navTap();
                          setPickerMode({
                            kind: 'swap',
                            dayId: dayDiff.dayId,
                            liftIdx,
                          });
                        }}
                        hitSlop={8}
                        pressedScale={0.9}
                        accessibilityRole="button"
                        accessibilityLabel={`Swap ${exName}`}
                        contentStyle={[
                          styles.iconCtrl,
                          { backgroundColor: palette.well, borderColor: palette.border },
                        ]}
                      >
                        <ArrowLeftRight size={13} strokeWidth={2} color={palette.textSecondary} />
                      </TactilePressable>

                      {dayDiff.proposedLifts.length > 1 ? (
                        <TactilePressable
                          onPress={() => handleRemoveLift(dayDiff.dayId, liftIdx)}
                          hitSlop={8}
                          pressedScale={0.9}
                          accessibilityRole="button"
                          accessibilityLabel={`Remove ${exName}`}
                          contentStyle={[
                            styles.iconCtrl,
                            { backgroundColor: palette.well, borderColor: palette.border },
                          ]}
                        >
                          <Trash2 size={13} strokeWidth={2} color={palette.dangerText} />
                        </TactilePressable>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Sticky Opaque Footer CTA */}
      <View
        style={[
          styles.stickyFooter,
          {
            backgroundColor: palette.elevated,
            borderTopColor: palette.hairline,
          },
        ]}
      >
        <TactileButton
          label={
            phase.kind === 'committing'
              ? 'Applying Split…'
              : enabledDayCount === 0
                ? 'Select at least 1 day'
                : `Apply Balanced Split (${enabledDayCount} ${enabledDayCount === 1 ? 'day' : 'days'})`
          }
          variant="primary"
          size="lg"
          fullWidth
          disabled={enabledDayCount === 0 || phase.kind === 'committing'}
          onPress={() => void handleApprovePress()}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  flexMin: {
    flex: 1,
    minWidth: 0,
  },
  calibratingWrap: {
    paddingHorizontal: 18,
    paddingVertical: 28,
    gap: 18,
  },
  calibratingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sparkBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calibratingTitle: {
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 14.5,
  },
  calibratingSub: {
    fontFamily: NATIVE_FONT_FAMILY.sansRegular,
    fontSize: 12.5,
    marginTop: 2,
  },
  progressTrack: {
    height: 3,
    borderRadius: 1.5,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 1.5,
  },
  telemetryList: {
    gap: 8,
  },
  telemetryRow: {
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  telemetryDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  telemetryText: {
    flex: 1,
    minWidth: 0,
    fontFamily: NATIVE_FONT_FAMILY.sansMedium,
    fontSize: 12.5,
  },
  telemetryStatus: {
    fontFamily: NATIVE_FONT_FAMILY.monoSemiBold,
    fontSize: 10,
    letterSpacing: 0.7,
  },
  errorBanner: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  errorBannerText: {
    fontFamily: NATIVE_FONT_FAMILY.sansMedium,
    fontSize: 13,
    lineHeight: 18,
  },
  diffScrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 12,
  },
  eyebrow: {
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 0.9,
  },
  styleTitle: {
    fontFamily: NATIVE_FONT_FAMILY.displaySemiBold,
    fontSize: 18,
    marginTop: 3,
  },
  styleSub: {
    fontFamily: NATIVE_FONT_FAMILY.sansRegular,
    fontSize: 12.5,
    lineHeight: 17.5,
    marginTop: 4,
  },
  styleChipsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 12,
  },
  coverageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  coverageHeadline: {
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 14.5,
    marginTop: 4,
  },
  dayCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    gap: 10,
  },
  dayHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  dayToggleRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayTitle: {
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 14.5,
  },
  dayMeta: {
    fontFamily: NATIVE_FONT_FAMILY.monoMedium,
    fontSize: 11.5,
    marginTop: 1,
  },
  dayLiftList: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  liftDiffRow: {
    paddingHorizontal: 2,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowHairlineBottom: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  liftName: {
    fontFamily: NATIVE_FONT_FAMILY.sansMedium,
    fontSize: 13,
  },
  liftSub: {
    fontFamily: NATIVE_FONT_FAMILY.monoRegular,
    fontSize: 11,
    marginTop: 2,
  },
  liftControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 0,
  },
  iconCtrl: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setsBadge: {
    fontFamily: NATIVE_FONT_FAMILY.monoSemiBold,
    fontSize: 12.5,
    minWidth: 16,
    textAlign: 'center',
  },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
  },
  smallBtnText: {
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 12,
  },
  stickyFooter: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  subBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  subBarTitle: {
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 14,
  },
  pickerSearchWrap: {
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: NATIVE_FONT_FAMILY.sansRegular,
    fontSize: 14,
    paddingVertical: 0,
  },
  pickerList: {
    paddingHorizontal: 18,
    paddingBottom: 24,
  },
  pickerRow: {
    paddingHorizontal: 2,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  pickerName: {
    fontFamily: NATIVE_FONT_FAMILY.sansMedium,
    fontSize: 14,
  },
  pickerMeta: {
    fontFamily: NATIVE_FONT_FAMILY.sansRegular,
    fontSize: 12,
    marginTop: 2,
  },
});
