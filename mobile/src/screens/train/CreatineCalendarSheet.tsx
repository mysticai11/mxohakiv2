/**
 * HAKI Creatine Monohydrate Calendar & Kinetics Sheet — Swiss Minimalist UI
 *
 * Architectural Blueprint:
 * - Strictly Creatine Monohydrate only — zero supplement bloat, zero nested cards.
 * - Top 3-metric hairline strip (`DOSE`, `SATURATION` + 2px Mineral Sage hairline, `TIMELINE`).
 * - Mon–Sun monthly dot calendar grid: solid Mineral Sage = full dose, half-ring = partial,
 *   hairline ring = missed; tap any past/today cell to adjust grams (`0g | 3g | 5g | 7g | 20g`)
 *   and recalculate saturation live.
 * - Compact footer: `3g | 5g | 7g` ScrubbableRail (badged with bodyweight recommendation),
 *   optional `Loading (20g)` TactileSwitch, optional `Tub Supply (300g / 500g)` scoop countdown
 *   turning warm anodized copper (`palette.copperText`) under 7 days, and quiet 1-line kinetics caption.
 * - Exported as both reusable `CreatineCalendarContent` (for History → Calendar) and
 *   `CreatineCalendarSheetBody` (for bottom PhysicsSheet from TrainScreen).
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import {
  classifyCreatineDayFill,
  computeCreatineSaturationSummary,
  CREATINE_DAY_GRAM_OPTIONS,
  CREATINE_DOSE_OPTIONS,
  formatDateShort,
  formatMonthYear,
  resolveBodyweightKgAt,
  type CreatineDoseGrams,
} from '../../domain';
import {
  IconButton,
  ScrubbableRail,
  TactilePressable,
  TactileSwitch,
} from '../../kit';
import { tactile } from '../../native/tactile';
import { useActiveSessionStore } from '../../state/activeSessionStore';
import { useForegroundClock } from '../../state/useForegroundClock';
import {
  NATIVE_FONT_FAMILY,
  SPACING,
  TABULAR_NUMS_STYLE,
  useTheme,
} from '../../theme';
import { buildMonthCalendarCells } from '../shared/phase6Helpers';

const WEEKDAY_HEADERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;

const TUB_PRESET_OPTIONS = [
  { value: 'off', label: 'Off' },
  { value: '300', label: '300g' },
  { value: '500', label: '500g' },
] as const;

export interface CreatineCalendarContentProps {
  readonly calYear?: number;
  readonly calMonth0?: number;
  readonly onShiftMonth?: (delta: number) => void;
}

export function CreatineCalendarContent({
  calYear: controlledYear,
  calMonth0: controlledMonth0,
  onShiftMonth,
}: CreatineCalendarContentProps): React.ReactElement {
  const { palette } = useTheme();
  const { todayKey } = useForegroundClock();

  const profile = useActiveSessionStore((s) => s.profile);
  const creatineLogs = useActiveSessionStore((s) => s.creatineLogs);
  const creatinePrefs = useActiveSessionStore((s) => s.creatinePrefs);
  const logCreatineDay = useActiveSessionStore((s) => s.logCreatineDay);
  const updateCreatinePrefs = useActiveSessionStore((s) => s.updateCreatinePrefs);
  const startCreatineTub = useActiveSessionStore((s) => s.startCreatineTub);

  const initialDate = useMemo(() => new Date(), []);
  const [internalYear, setInternalYear] = useState<number>(initialDate.getFullYear());
  const [internalMonth0, setInternalMonth0] = useState<number>(initialDate.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);

  const calYear = controlledYear ?? internalYear;
  const calMonth0 = controlledMonth0 ?? internalMonth0;

  const shiftMonth = (delta: number) => {
    if (onShiftMonth) {
      onShiftMonth(delta);
      return;
    }
    tactile.navTap();
    const d = new Date(calYear, calMonth0 + delta, 1, 12, 0, 0);
    setInternalYear(d.getFullYear());
    setInternalMonth0(d.getMonth());
  };

  const latestWeightKg = useMemo(
    () => resolveBodyweightKgAt(profile?.weights, todayKey),
    [profile?.weights, todayKey]
  );

  const summary = useMemo(
    () =>
      computeCreatineSaturationSummary({
        logs: creatineLogs,
        prefs: creatinePrefs,
        todayKey,
        latestWeightKg,
      }),
    [creatineLogs, creatinePrefs, todayKey, latestWeightKg]
  );

  const calendarCells = useMemo(
    () => buildMonthCalendarCells(calYear, calMonth0),
    [calYear, calMonth0]
  );

  const monthPrefix = `${calYear}-${String(calMonth0 + 1).padStart(2, '0')}`;
  const selectedDayGrams = creatineLogs[selectedDateKey]?.grams ?? 0;

  const doseOptions = useMemo(
    () =>
      CREATINE_DOSE_OPTIONS.map((g) => ({
        value: String(g),
        label: g === summary.recommendedDoseGrams ? `${g}g · Rec` : `${g}g`,
      })),
    [summary.recommendedDoseGrams]
  );

  const activeTubPreset: 'off' | '300' | '500' =
    creatinePrefs.tubTotalGrams === 300
      ? '300'
      : creatinePrefs.tubTotalGrams === 500
        ? '500'
        : creatinePrefs.tubTotalGrams !== null
          ? '300'
          : 'off';

  const isTubLow = summary.tubDaysRemaining !== null && summary.tubDaysRemaining < 7;

  const handleSelectDose = (raw: string) => {
    const parsed = Number(raw) as CreatineDoseGrams;
    if (parsed !== 3 && parsed !== 5 && parsed !== 7) return;
    void updateCreatinePrefs({
      doseGrams: parsed,
      doseOverridden: parsed !== summary.recommendedDoseGrams,
    });
  };

  const handleSelectDayGrams = (grams: number) => {
    if (grams > 0) {
      tactile.magneticSnap();
    } else {
      tactile.hydraulicRelease();
    }
    void logCreatineDay(selectedDateKey, grams);
  };

  const handleToggleLoading = (next: boolean) => {
    tactile.navTap();
    void updateCreatinePrefs({ loadingMode: next });
  };

  const handleTubPresetChange = (val: string) => {
    if (val === 'off') {
      void startCreatineTub(null);
      return;
    }
    const grams = Number(val);
    if (Number.isFinite(grams) && grams > 0) {
      void startCreatineTub(grams);
    }
  };

  const timelineValue =
    summary.status === 'saturated'
      ? `${summary.currentStreakDays}d streak`
      : `~${summary.daysToFullSaturation}d left`;

  const timelineSub =
    summary.status === 'saturated'
      ? `${summary.adherence30dPct}% · 30d`
      : summary.status === 'tapering'
        ? 'Tapering'
        : summary.estimatedSaturationDateKey
          ? `Est. ${formatDateShort(summary.estimatedSaturationDateKey)}`
          : 'Building';

  const doseSub = creatinePrefs.loadingMode
    ? 'Loading phase'
    : summary.hasLoggedWeight
      ? `Rec. ${summary.recommendedDoseGrams}g (${Math.round(summary.weightKgUsed)} kg)`
      : 'Standard 5g';

  return (
    <View style={styles.root}>
      {/* Top 3-Metric Hairline Strip */}
      <View
        style={[
          styles.metricStrip,
          {
            borderTopColor: palette.hairline,
            borderBottomColor: palette.hairline,
          },
        ]}
      >
        <View style={styles.metricCell}>
          <Text style={[styles.metricLabel, { color: palette.textMuted }]}>DOSE</Text>
          <Text
            numberOfLines={1}
            style={[styles.metricValue, TABULAR_NUMS_STYLE, { color: palette.textPrimary }]}
          >
            {summary.effectiveDailyDoseGrams}g/d
          </Text>
          <Text numberOfLines={1} style={[styles.metricSub, TABULAR_NUMS_STYLE, { color: palette.textMuted }]}>
            {doseSub}
          </Text>
        </View>

        <View style={[styles.metricDivider, { backgroundColor: palette.hairline }]} />

        <View style={styles.metricCell}>
          <Text style={[styles.metricLabel, { color: palette.textMuted }]}>SATURATION</Text>
          <Text
            numberOfLines={1}
            style={[
              styles.metricValue,
              TABULAR_NUMS_STYLE,
              {
                color:
                  summary.status === 'saturated'
                    ? palette.accentBright
                    : palette.textPrimary,
              },
            ]}
          >
            {summary.status === 'saturated' ? 'Saturated' : `${summary.saturationPct}%`}
          </Text>
          <View style={[styles.hairlineTrack, { backgroundColor: palette.hairline }]}>
            <View
              style={[
                styles.hairlineFill,
                {
                  width: `${Math.max(2, summary.saturationPct)}%`,
                  backgroundColor: palette.accentBright,
                },
              ]}
            />
          </View>
        </View>

        <View style={[styles.metricDivider, { backgroundColor: palette.hairline }]} />

        <View style={styles.metricCell}>
          <Text style={[styles.metricLabel, { color: palette.textMuted }]}>TIMELINE</Text>
          <Text
            numberOfLines={1}
            style={[styles.metricValue, TABULAR_NUMS_STYLE, { color: palette.textPrimary }]}
          >
            {timelineValue}
          </Text>
          <Text numberOfLines={1} style={[styles.metricSub, TABULAR_NUMS_STYLE, { color: palette.textMuted }]}>
            {timelineSub}
          </Text>
        </View>
      </View>

      {/* Month Navigation + Swiss Dot Calendar Grid */}
      <View style={styles.calendarSection}>
        <View style={styles.monthHeader}>
          <IconButton
            icon={<ChevronLeft size={16} strokeWidth={2} color={palette.textPrimary} />}
            accessibilityLabel="Previous month"
            variant="well"
            size={38}
            radius={11}
            silent
            onPress={() => shiftMonth(-1)}
          />
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.25}
            style={[styles.monthTitle, { color: palette.textPrimary }]}
          >
            {formatMonthYear(monthPrefix)}
          </Text>
          <IconButton
            icon={<ChevronRight size={16} strokeWidth={2} color={palette.textPrimary} />}
            accessibilityLabel="Next month"
            variant="well"
            size={38}
            radius={11}
            silent
            onPress={() => shiftMonth(1)}
          />
        </View>

        <View style={styles.weekdayRow}>
          {WEEKDAY_HEADERS.map((letter, idx) => (
            <Text
              key={`${letter}-${idx}`}
              style={[styles.weekdayLabel, { color: palette.textMuted }]}
            >
              {letter}
            </Text>
          ))}
        </View>

        <View style={styles.gridWrap}>
          {calendarCells.map((cell) => {
            if (cell.isBlank || !cell.dateKey) {
              return <View key={cell.key} style={styles.daySlot} />;
            }

            const dateKey = cell.dateKey;
            const isFuture = dateKey > todayKey;
            const isToday = dateKey === todayKey;
            const isSelected = dateKey === selectedDateKey;
            const grams = creatineLogs[dateKey]?.grams ?? 0;
            const fillState = classifyCreatineDayFill(grams, summary.maintenanceDoseGrams);

            return (
              <Pressable
                key={cell.key}
                disabled={isFuture}
                onPress={() => {
                  tactile.navTap();
                  setSelectedDateKey(dateKey);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected, disabled: isFuture }}
                accessibilityLabel={`${formatDateShort(dateKey)}, ${
                  isFuture ? 'future' : grams > 0 ? `${grams} grams logged` : 'not logged'
                }`}
                style={[
                  styles.daySlot,
                  styles.dayButton,
                  {
                    backgroundColor: isSelected ? palette.well : 'transparent',
                    borderColor: isSelected
                      ? palette.accentBorder
                      : isToday
                        ? palette.borderStrong
                        : 'transparent',
                    opacity: isFuture ? 0.32 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.dayNumber,
                    TABULAR_NUMS_STYLE,
                    {
                      color:
                        isSelected || fillState === 'full'
                          ? palette.textPrimary
                          : palette.textSecondary,
                    },
                  ]}
                >
                  {cell.dayNumber}
                </Text>

                {!isFuture ? (
                  fillState === 'full' ? (
                    <View
                      style={[
                        styles.dotSolid,
                        { backgroundColor: palette.accentBright },
                      ]}
                    />
                  ) : fillState === 'partial' ? (
                    <View
                      style={[
                        styles.dotHalfOuter,
                        { borderColor: palette.accentBright },
                      ]}
                    >
                      <View
                        style={[
                          styles.dotHalfInner,
                          { backgroundColor: palette.accentBright },
                        ]}
                      />
                    </View>
                  ) : (
                    <View
                      style={[
                        styles.dotMissedRing,
                        { borderColor: palette.borderStrong },
                      ]}
                    />
                  )
                ) : (
                  <View style={styles.dotPlaceholder} />
                )}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Selected Day Live Dose Editor (Backfill / Adjust) */}
      <View
        style={[
          styles.dayEditorSection,
          { borderTopColor: palette.hairline },
        ]}
      >
        <View style={styles.dayEditorHeader}>
          <Text style={[styles.dayEditorTitle, { color: palette.textPrimary }]}>
            {selectedDateKey === todayKey ? 'Today' : formatDateShort(selectedDateKey)}
          </Text>
          <Text
            style={[
              styles.dayEditorReadout,
              TABULAR_NUMS_STYLE,
              {
                color:
                  selectedDayGrams > 0 ? palette.accentBright : palette.textMuted,
              },
            ]}
          >
            {selectedDayGrams > 0 ? `${selectedDayGrams}g logged` : 'Missed'}
          </Text>
        </View>

        <View style={styles.gramChipRow}>
          {CREATINE_DAY_GRAM_OPTIONS.map((g) => {
            const active = selectedDayGrams === g;
            return (
              <TactilePressable
                key={g}
                onPress={() => handleSelectDayGrams(g)}
                pressedScale={0.95}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Log ${g} grams on ${selectedDateKey}`}
                style={styles.gramChipFlex}
                contentStyle={[
                  styles.gramChip,
                  {
                    backgroundColor: active ? palette.accentSoft : palette.well,
                    borderColor: active ? palette.accentBorder : palette.hairline,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.gramChipText,
                    TABULAR_NUMS_STYLE,
                    { color: active ? palette.accentBright : palette.textSecondary },
                  ]}
                >
                  {g === 0 ? '0g' : `${g}g`}
                </Text>
              </TactilePressable>
            );
          })}
        </View>
      </View>

      {/* Compact Footer Controls */}
      <View style={[styles.footerSection, { borderTopColor: palette.hairline }]}>
        {/* Maintenance Dose Tier */}
        <View style={styles.controlBlock}>
          <View style={styles.controlLabelRow}>
            <Text style={[styles.controlTitle, { color: palette.textPrimary }]}>
              Daily Target
            </Text>
            <Text style={[styles.controlMeta, TABULAR_NUMS_STYLE, { color: palette.textMuted }]}>
              {summary.hasLoggedWeight
                ? `${Math.round(summary.weightKgUsed)} kg → ${summary.recommendedDoseGrams}g`
                : 'Default 5g'}
            </Text>
          </View>
          <ScrubbableRail
            options={doseOptions}
            value={String(summary.maintenanceDoseGrams)}
            onChange={handleSelectDose}
            accessibilityLabel="Daily creatine target grams"
          />
        </View>

        {/* Optional Loading Phase Toggle */}
        <View
          style={[
            styles.toggleRow,
            { borderTopColor: palette.hairline },
          ]}
        >
          <View style={styles.toggleTextCol}>
            <Text style={[styles.controlTitle, { color: palette.textPrimary }]}>
              Loading (20g)
            </Text>
            <Text style={[styles.controlMeta, { color: palette.textMuted }]}>
              Optional 6–7 day saturation ramp
            </Text>
          </View>
          <TactileSwitch
            value={creatinePrefs.loadingMode}
            onValueChange={handleToggleLoading}
            accessibilityLabel="Toggle 20 gram loading phase"
          />
        </View>

        {/* Optional Tub Supply Countdown */}
        <View
          style={[
            styles.tubBlock,
            { borderTopColor: palette.hairline },
          ]}
        >
          <View style={styles.controlLabelRow}>
            <Text style={[styles.controlTitle, { color: palette.textPrimary }]}>
              Tub Supply
            </Text>
            <Text
              style={[
                styles.controlMeta,
                TABULAR_NUMS_STYLE,
                {
                  color: isTubLow ? palette.copperText : palette.textMuted,
                },
              ]}
            >
              {creatinePrefs.tubRemainingGrams !== null && summary.tubDaysRemaining !== null
                ? `${Math.round(creatinePrefs.tubRemainingGrams)}g · ~${summary.tubDaysRemaining}d left`
                : 'Off'}
            </Text>
          </View>
          <ScrubbableRail
            options={TUB_PRESET_OPTIONS}
            value={activeTubPreset}
            onChange={handleTubPresetChange}
            height={44}
            accessibilityLabel="Creatine tub supply tracker"
          />
        </View>

        {/* Quiet 1-Line Kinetics Caption */}
        <Text style={[styles.kineticsCaption, { color: palette.textMuted }]}>
          Estimated from standard creatine kinetics
        </Text>
      </View>
    </View>
  );
}

export function CreatineCalendarSheetBody(): React.ReactElement {
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, []);

  return (
    <ScrollView
      ref={scrollRef}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.sheetScrollContent}
    >
      <CreatineCalendarContent />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sheetScrollContent: {
    paddingHorizontal: SPACING.screenHorizontal,
    paddingTop: 12,
    paddingBottom: 28,
  },
  root: {
    gap: 16,
  },
  metricStrip: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 12,
  },
  metricCell: {
    flex: 1,
    minWidth: 0,
    gap: 4,
    paddingHorizontal: 6,
  },
  metricDivider: {
    width: StyleSheet.hairlineWidth,
    marginVertical: 2,
  },
  metricLabel: {
    fontFamily: NATIVE_FONT_FAMILY.monoMedium,
    fontSize: 10,
    letterSpacing: 0.9,
  },
  metricValue: {
    fontFamily: NATIVE_FONT_FAMILY.monoSemiBold,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  metricSub: {
    fontFamily: NATIVE_FONT_FAMILY.sansRegular,
    fontSize: 11,
  },
  hairlineTrack: {
    height: 2,
    width: '100%',
    borderRadius: 1,
    overflow: 'hidden',
    marginTop: 4,
  },
  hairlineFill: {
    height: 2,
    borderRadius: 1,
  },
  calendarSection: {
    gap: 10,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  monthTitle: {
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 15,
    letterSpacing: -0.1,
  },
  weekdayRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  weekdayLabel: {
    flex: 1,
    textAlign: 'center',
    fontFamily: NATIVE_FONT_FAMILY.monoMedium,
    fontSize: 11,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  daySlot: {
    width: '14.2857%',
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  dayButton: {
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 4,
  },
  dayNumber: {
    fontFamily: NATIVE_FONT_FAMILY.monoMedium,
    fontSize: 12.5,
  },
  dotSolid: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  dotHalfOuter: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.2,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  dotHalfInner: {
    width: 4,
    height: 8,
  },
  dotMissedRing: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    borderWidth: 1.1,
    backgroundColor: 'transparent',
  },
  dotPlaceholder: {
    width: 7,
    height: 7,
  },
  dayEditorSection: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    gap: 10,
  },
  dayEditorHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  dayEditorTitle: {
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 13.5,
  },
  dayEditorReadout: {
    fontFamily: NATIVE_FONT_FAMILY.monoMedium,
    fontSize: 12,
  },
  gramChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gramChipFlex: {
    flex: 1,
    minWidth: 0,
  },
  gramChip: {
    minHeight: 44,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  gramChipText: {
    fontFamily: NATIVE_FONT_FAMILY.monoSemiBold,
    fontSize: 12.5,
  },
  footerSection: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 14,
    gap: 14,
  },
  controlBlock: {
    gap: 8,
  },
  controlLabelRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  controlTitle: {
    fontFamily: NATIVE_FONT_FAMILY.sansMedium,
    fontSize: 13.5,
  },
  controlMeta: {
    fontFamily: NATIVE_FONT_FAMILY.monoMedium,
    fontSize: 11.5,
  },
  toggleRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 48,
  },
  toggleTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  tubBlock: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    gap: 8,
  },
  kineticsCaption: {
    fontFamily: NATIVE_FONT_FAMILY.sansRegular,
    fontSize: 11.5,
    textAlign: 'center',
    paddingTop: 2,
  },
});
