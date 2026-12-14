/**
 * HAKI Muscle Breakdown Fullscreen Screen — Recovery, Weekly Volume & All-Time Dual Records
 *
 * Displays all 10 canonical muscle groups in a calm, Swiss-editorial layout:
 * - Recovery freshness %, status pill (Fresh / Recovering / Fatigued), and recovery horizon
 * - Weekly weighted sets vs. target range (MEV–MAV) with restrained progress track
 * - Dual All-Time Records per muscle:
 *   1. Best Estimated 1RM (exercise name, weight × reps, exact date achieved)
 *   2. Heaviest Single Lift (exercise name, weight × reps, exact date achieved)
 */

import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, Award, Dumbbell } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  computeAnatomy14Recovery,
  computeMuscleBreakdown,
  formatDateShort,
  formatLoadWithUnit,
  type CanonicalMuscleId,
  type MuscleBreakdownEntry,
  type WeightUnit,
} from '../../domain';
import { ChoiceChip, DepthCard, IconButton, SafeScreen } from '../../kit';
import { tactile } from '../../native/tactile';
import { useActiveSessionStore } from '../../state/activeSessionStore';
import { usePreferencesStore } from '../../state/preferencesStore';
import { useForegroundClock } from '../../state/useForegroundClock';
import {
  NATIVE_FONT_FAMILY,
  SPACING,
  TABULAR_NUMS_STYLE,
  useTheme,
} from '../../theme';

type FilterTab = 'all' | 'active' | 'fresh';

export interface MuscleBreakdownScreenProps {
  readonly initialMuscle?: CanonicalMuscleId | null;
  readonly onBack: () => void;
}

function formatRecordWeight(weightKg: number, unit: WeightUnit): string {
  return formatLoadWithUnit(weightKg, unit, { allowZero: true });
}

function getVolumeCopy(entry: MuscleBreakdownEntry): string {
  switch (entry.volumeStatus) {
    case 'under_mev':
      return entry.weeklySets > 0 ? 'Below target' : 'No sets this wk';
    case 'optimal':
      return 'In target zone';
    case 'near_mrv':
      return 'High volume';
    case 'over_mrv':
      return 'Very high volume';
  }
}

export function MuscleBreakdownScreen({
  initialMuscle = null,
  onBack,
}: MuscleBreakdownScreenProps): React.ReactElement {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { todayKey } = useForegroundClock();

  const profile = useActiveSessionStore((s) => s.profile);
  const unit = usePreferencesStore((s) => s.unit);
  const landmarkPreset = usePreferencesStore((s) => s.volumeLandmarkPreset);
  const workouts = useMemo(() => profile?.workouts ?? [], [profile?.workouts]);
  const customExercises = useMemo(
    () => profile?.customExercises ?? [],
    [profile?.customExercises]
  );

  const [filter, setFilter] = useState<FilterTab>('all');
  const [nowMs] = useState<number>(() => Date.now());

  const recoveryMap = useMemo(
    () =>
      computeAnatomy14Recovery({
        workouts,
        nowMs,
        customExercises,
      }),
    [workouts, nowMs, customExercises]
  );

  const summary = useMemo(
    () =>
      computeMuscleBreakdown({
        workouts,
        recoveryMap,
        anchorDateKey: todayKey,
        customExercises,
        landmarkPreset,
      }),
    [workouts, recoveryMap, todayKey, customExercises, landmarkPreset]
  );

  const visibleEntries = useMemo(() => {
    const base =
      filter === 'active'
        ? summary.entries.filter((e) => e.recoveryStatus !== 'fresh')
        : filter === 'fresh'
          ? summary.entries.filter((e) => e.recoveryStatus === 'fresh')
          : [...summary.entries];

    if (!initialMuscle) return base;
    return [...base].sort((a, b) => {
      if (a.muscle === initialMuscle) return -1;
      if (b.muscle === initialMuscle) return 1;
      return 0;
    });
  }, [filter, initialMuscle, summary.entries]);

  const recoveringColor = palette.copper;
  const fatiguedColor = palette.dangerText;
  const freshColor = palette.accentBright;

  return (
    <SafeScreen>
      <View style={[styles.header, { borderBottomColor: palette.hairline }]}>
        <IconButton
          icon={<ArrowLeft size={18} strokeWidth={2.1} color={palette.textPrimary} />}
          accessibilityLabel="Back to Train"
          variant="well"
          size={40}
          radius={12}
          onPress={() => {
            tactile.navTap();
            onBack();
          }}
        />
        <View style={styles.headerTextCol}>
          <Text style={[styles.headerTitle, { color: palette.textPrimary }]} numberOfLines={1}>
            Muscle Breakdown
          </Text>
          <Text style={[styles.headerSub, { color: palette.textMuted }]} numberOfLines={1}>
            Weekly volume, recovery & all-time strength records
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 28, 40) },
        ]}
      >
        {/* Summary Telemetry Strip */}
        <DepthCard depthMultiplier={0.55} radius={18} padding={14}>
          <View style={styles.summaryStrip}>
            <View style={styles.summaryCell}>
              <Text style={[styles.summaryLabel, { color: palette.textMuted }]}>WEEKLY SETS</Text>
              <Text
                style={[styles.summaryValue, TABULAR_NUMS_STYLE, { color: palette.textPrimary }]}
              >
                {summary.totalWeeklySets}
              </Text>
            </View>
            <View style={[styles.summaryDivider, { backgroundColor: palette.hairline }]} />
            <View style={styles.summaryCell}>
              <Text style={[styles.summaryLabel, { color: palette.textMuted }]}>FRESH</Text>
              <Text
                style={[styles.summaryValue, TABULAR_NUMS_STYLE, { color: freshColor }]}
              >
                {summary.freshCount}/10
              </Text>
            </View>
            <View style={[styles.summaryDivider, { backgroundColor: palette.hairline }]} />
            <View style={styles.summaryCell}>
              <Text style={[styles.summaryLabel, { color: palette.textMuted }]}>RECORDS</Text>
              <Text
                style={[styles.summaryValue, TABULAR_NUMS_STYLE, { color: palette.textPrimary }]}
              >
                {summary.musclesWithRecords}/10
              </Text>
            </View>
          </View>
        </DepthCard>

        {/* Calm Filter Row */}
        <View style={styles.filterRow}>
          <ChoiceChip
            label={`All (${summary.entries.length})`}
            selected={filter === 'all'}
            onPress={() => setFilter('all')}
          />
          <ChoiceChip
            label={`Recovering (${summary.recoveringCount + summary.fatiguedCount})`}
            selected={filter === 'active'}
            onPress={() => setFilter('active')}
          />
          <ChoiceChip
            label={`Fresh (${summary.freshCount})`}
            selected={filter === 'fresh'}
            onPress={() => setFilter('fresh')}
          />
        </View>

        {/* Muscle Cards */}
        {visibleEntries.length === 0 ? (
          <View
            style={[
              styles.emptyStateBox,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.emptyStateTitle, { color: palette.textPrimary }]}>
              All muscles are fresh
            </Text>
            <Text style={[styles.emptyStateSub, { color: palette.textMuted }]}>
              No muscle groups are currently recovering or fatigued.
            </Text>
          </View>
        ) : (
          visibleEntries.map((entry) => {
            const statusColor =
              entry.recoveryStatus === 'fresh'
                ? freshColor
                : entry.recoveryStatus === 'recovering'
                  ? recoveringColor
                  : fatiguedColor;
            const statusLabel =
              entry.recoveryStatus === 'fresh'
                ? 'Fresh'
                : entry.recoveryStatus === 'recovering'
                  ? 'Recovering'
                  : 'Fatigued';
            const fillPct = Math.min(100, Math.round((entry.weeklySets / Math.max(1, entry.mav)) * 100));

            return (
              <DepthCard
                key={entry.muscle}
                depthMultiplier={0.5}
                radius={18}
                padding={16}
              >
                <View style={styles.muscleCard}>
                  {/* Top Header Row: Name + Recovery Badge */}
                  <View style={styles.muscleTopRow}>
                    <View style={styles.muscleNameCol}>
                      <Text style={[styles.muscleName, { color: palette.textPrimary }]}>
                        {entry.label}
                      </Text>
                      <Text style={[styles.muscleMeta, TABULAR_NUMS_STYLE, { color: palette.textMuted }]}>
                        {entry.weeklySets} / {entry.mav} sets · {getVolumeCopy(entry)}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor: palette.well,
                          borderColor: palette.border,
                        },
                      ]}
                    >
                      <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                      <Text
                        style={[
                          styles.statusText,
                          TABULAR_NUMS_STYLE,
                          { color: palette.textPrimary },
                        ]}
                      >
                        {statusLabel} {entry.freshnessPct}%
                      </Text>
                    </View>
                  </View>

                  {/* Restrained 3dp Weekly Volume Hairline Progress */}
                  <View style={[styles.volumeTrack, { backgroundColor: palette.well }]}>
                    <View
                      style={[
                        styles.volumeFill,
                        {
                          width: `${Math.max(entry.weeklySets > 0 ? 4 : 0, fillPct)}%`,
                          backgroundColor:
                            entry.volumeStatus === 'over_mrv'
                              ? fatiguedColor
                              : entry.volumeStatus === 'near_mrv'
                                ? recoveringColor
                                : palette.accentBright,
                        },
                      ]}
                    />
                  </View>

                  {/* Dual All-Time Strength Records (Est. 1RM + Heaviest Single Lift) */}
                  {entry.bestE1rm || entry.heaviestLift ? (
                    <View style={styles.recordsGrid}>
                      {/* Best Estimated 1RM */}
                      <View
                        style={[
                          styles.recordWell,
                          {
                            backgroundColor: palette.well,
                            borderColor: palette.hairline,
                          },
                        ]}
                      >
                        <View style={styles.recordHeader}>
                          <Award size={12} strokeWidth={2.1} color={palette.accentBright} />
                          <Text style={[styles.recordLabel, { color: palette.textMuted }]}>
                            EST. 1RM
                          </Text>
                        </View>
                        {entry.bestE1rm ? (
                          <>
                            <Text
                              style={[
                                styles.recordPrimaryValue,
                                TABULAR_NUMS_STYLE,
                                { color: palette.textPrimary },
                              ]}
                              numberOfLines={1}
                            >
                              {formatRecordWeight(entry.bestE1rm.e1rmKg, unit)}
                            </Text>
                            <Text
                              style={[styles.recordLiftName, { color: palette.textSecondary }]}
                              numberOfLines={1}
                            >
                              {entry.bestE1rm.exerciseName}
                            </Text>
                            <Text
                              style={[
                                styles.recordSubline,
                                TABULAR_NUMS_STYLE,
                                { color: palette.textMuted },
                              ]}
                              numberOfLines={1}
                            >
                              {formatRecordWeight(entry.bestE1rm.weightKg, unit)} × {entry.bestE1rm.reps} ·{' '}
                              {formatDateShort(entry.bestE1rm.dateKey)}
                            </Text>
                          </>
                        ) : (
                          <Text style={[styles.recordSubline, { color: palette.textMuted }]}>—</Text>
                        )}
                      </View>

                      {/* Heaviest Single Weight Lifted */}
                      <View
                        style={[
                          styles.recordWell,
                          {
                            backgroundColor: palette.well,
                            borderColor: palette.hairline,
                          },
                        ]}
                      >
                        <View style={styles.recordHeader}>
                          <Dumbbell size={12} strokeWidth={2.1} color={palette.copperText} />
                          <Text style={[styles.recordLabel, { color: palette.textMuted }]}>
                            HEAVIEST LIFT
                          </Text>
                        </View>
                        {entry.heaviestLift ? (
                          <>
                            <Text
                              style={[
                                styles.recordPrimaryValue,
                                TABULAR_NUMS_STYLE,
                                { color: palette.textPrimary },
                              ]}
                              numberOfLines={1}
                            >
                              {formatRecordWeight(entry.heaviestLift.weightKg, unit)}
                            </Text>
                            <Text
                              style={[styles.recordLiftName, { color: palette.textSecondary }]}
                              numberOfLines={1}
                            >
                              {entry.heaviestLift.exerciseName}
                            </Text>
                            <Text
                              style={[
                                styles.recordSubline,
                                TABULAR_NUMS_STYLE,
                                { color: palette.textMuted },
                              ]}
                              numberOfLines={1}
                            >
                              {entry.heaviestLift.reps}{' '}
                              {entry.heaviestLift.reps === 1 ? 'rep' : 'reps'} ·{' '}
                              {formatDateShort(entry.heaviestLift.dateKey)}
                            </Text>
                          </>
                        ) : (
                          <Text style={[styles.recordSubline, { color: palette.textMuted }]}>—</Text>
                        )}
                      </View>
                    </View>
                  ) : (
                    <View
                      style={[
                        styles.noRecordBar,
                        {
                          backgroundColor: palette.well,
                          borderColor: palette.hairline,
                        },
                      ]}
                    >
                      <Text style={[styles.noRecordText, { color: palette.textMuted }]}>
                        No weighted working sets logged yet
                      </Text>
                    </View>
                  )}

                  {/* Footer Recovery Horizon / Last Trained */}
                  {entry.hoursRemaining > 0 || entry.lastTrainedDateKey ? (
                    <View style={styles.muscleFooterRow}>
                      <Text style={[styles.muscleFooterText, TABULAR_NUMS_STYLE, { color: palette.textMuted }]}>
                        {entry.lastTrainedDateKey
                          ? `Last trained ${formatDateShort(entry.lastTrainedDateKey)}`
                          : 'Not trained recently'}
                      </Text>
                      {entry.hoursRemaining > 0 ? (
                        <Text
                          style={[
                            styles.muscleFooterText,
                            TABULAR_NUMS_STYLE,
                            { color: statusColor },
                          ]}
                        >
                          ~{entry.hoursRemaining}h to fresh
                        </Text>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              </DepthCard>
            );
          })
        )}
      </ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: SPACING.screenHorizontal,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  headerTitle: {
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 17,
    letterSpacing: -0.2,
  },
  headerSub: {
    fontFamily: NATIVE_FONT_FAMILY.sansRegular,
    fontSize: 12,
  },
  scrollContent: {
    paddingHorizontal: SPACING.screenHorizontal,
    paddingTop: 14,
    gap: 12,
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryCell: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  summaryDivider: {
    width: StyleSheet.hairlineWidth,
    height: 30,
  },
  summaryLabel: {
    fontFamily: NATIVE_FONT_FAMILY.monoMedium,
    fontSize: 9.5,
    letterSpacing: 0.85,
  },
  summaryValue: {
    fontFamily: NATIVE_FONT_FAMILY.monoSemiBold,
    fontSize: 17,
    letterSpacing: -0.3,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  muscleCard: {
    gap: 12,
  },
  muscleTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  muscleNameCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  muscleName: {
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  muscleMeta: {
    fontFamily: NATIVE_FONT_FAMILY.sansRegular,
    fontSize: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 0,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusText: {
    fontFamily: NATIVE_FONT_FAMILY.monoMedium,
    fontSize: 11,
  },
  volumeTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  volumeFill: {
    height: 4,
    borderRadius: 2,
  },
  recordsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  recordWell: {
    flex: 1,
    minWidth: 0,
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 3,
  },
  recordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  recordLabel: {
    fontFamily: NATIVE_FONT_FAMILY.monoMedium,
    fontSize: 9.5,
    letterSpacing: 0.75,
  },
  recordPrimaryValue: {
    fontFamily: NATIVE_FONT_FAMILY.monoSemiBold,
    fontSize: 16,
    letterSpacing: -0.3,
    marginTop: 1,
  },
  recordLiftName: {
    fontFamily: NATIVE_FONT_FAMILY.sansMedium,
    fontSize: 12,
  },
  recordSubline: {
    fontFamily: NATIVE_FONT_FAMILY.sansRegular,
    fontSize: 10.5,
  },
  noRecordBar: {
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  noRecordText: {
    fontFamily: NATIVE_FONT_FAMILY.sansRegular,
    fontSize: 12,
  },
  muscleFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  muscleFooterText: {
    fontFamily: NATIVE_FONT_FAMILY.sansRegular,
    fontSize: 11,
  },
  emptyStateBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    gap: 4,
  },
  emptyStateTitle: {
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 15,
  },
  emptyStateSub: {
    fontFamily: NATIVE_FONT_FAMILY.sansRegular,
    fontSize: 12.5,
    textAlign: 'center',
  },
});
