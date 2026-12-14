/**
 * HAKI Native Settings, Profile, Preferences & Signed Backup Screen (Item 12 Executive Redesign)
 *
 * Guarantees:
 * - Compact Profile Header opens a dedicated `PhysicsSheet` (`settings_profile_edit`) for avatar,
 *   display name (safe flush on close/back), and training focus.
 * - Clean hairline-divided sections: Appearance & Feedback (3-segment Theme & Sound `ScrubbableRail`,
 *   animated `TactileSwitch` for Haptics), Training Setup (Unit + 1-line plate summary, Gym Setup,
 *   Default Rest, Weekly Volume, Exercise Baselines entry), Vault & Data, and restrained 2-step Danger Zone.
 * - Theme changes route through `useTheme().setThemePreference(id)` for Wavefront reveal + SQLite persist.
 * - Sound changes route through `tactile.previewSoundLevel()`.
 * - Denied avatar permission shows an inline `Open Settings` action (`Linking.openSettings()`).
 * - `"Re-run Guided Setup"` guards active sessions and opens a cancellable overlay without clearing
 *   `onboardingCompleted`.
 * - Strictly adheres to HAKI native portal, worklet, and tactile primitive invariants.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertTriangle,
  Camera,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react-native';
import type { RestorePlan } from '../../domain/backup/importer';
import type { VolumeLandmarkPreset } from '../../domain/fatigue';
import type {
  BackupDryRunSummary,
  GymSetup,
  ProfileGoal,
  RestoreMode,
  ThemePreference,
  WeightUnit,
} from '../../domain/types';
import {
  ChoiceChip,
  MachinedCard,
  RecessedWell,
  ScrubbableRail,
  TactileButton,
  TactilePressable,
  TactileSwitch,
  type ScrubbableRailOption,
} from '../../kit';
import { pickAvatarImage, pickImportDocument, shareTextFile } from '../../native/files';
import { tactile } from '../../native/tactile';
import {
  capturePreDestructiveVaultSnapshot,
  formatSnapshotRelativeTime,
  readPreDestructiveRollbackSnapshot,
  type PreDestructiveRollbackSnapshot,
} from '../../native/vaultBackupService';
import { usePhase5Overlay } from '../../navigation/Phase5OverlayHost';
import { useActiveSessionStore } from '../../state/activeSessionStore';
import { usePreferencesStore, type SoundLevel } from '../../state/preferencesStore';
import {
  NATIVE_FONT_FAMILY,
  RADII,
  SPACING,
  TABULAR_NUMS_STYLE,
  useTheme,
} from '../../theme';
import { getAuthenticPlateDisplayLabels } from '../shared/phase6Helpers';

export interface SettingsVaultScreenProps {
  readonly onBack: () => void;
  readonly onOpenSmartImport: () => void;
}

const THEME_RAIL_OPTIONS: readonly ScrubbableRailOption<ThemePreference>[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const SOUND_OPTIONS: readonly ScrubbableRailOption<SoundLevel>[] = [
  { value: 'off', label: 'Off' },
  { value: 'subtle', label: 'Subtle' },
  { value: 'crisp', label: 'Crisp' },
];

const UNIT_OPTIONS: readonly ScrubbableRailOption<WeightUnit>[] = [
  { value: 'kg', label: 'Kilograms (kg)' },
  { value: 'lb', label: 'Pounds (lb)' },
];

const GOAL_OPTIONS: readonly ProfileGoal[] = ['Hypertrophy', 'Strength', 'Recomp', 'General'];

const GYM_SETUP_OPTIONS: readonly { readonly id: GymSetup; readonly label: string }[] = [
  { id: 'full_gym', label: 'Full Gym' },
  { id: 'barbell_db', label: 'Barbell & DB' },
  { id: 'home_db', label: 'Home DB' },
];

const REST_PRESETS: readonly { readonly sec: number; readonly label: string }[] = [
  { sec: 60, label: '1:00' },
  { sec: 90, label: '1:30' },
  { sec: 120, label: '2:00' },
  { sec: 150, label: '2:30' },
  { sec: 180, label: '3:00' },
];

const VOLUME_PRESETS: readonly { readonly id: VolumeLandmarkPreset; readonly label: string }[] = [
  { id: 'beginner', label: 'Starter' },
  { id: 'intermediate', label: 'Balanced' },
  { id: 'advanced', label: 'High Volume' },
];

function computeInitials(name: string): string {
  const clean = (name || 'H').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function SettingsVaultScreen({
  onBack,
  onOpenSmartImport,
}: SettingsVaultScreenProps): React.ReactElement {
  const { palette, setThemePreference: applyThemeWavefront } = useTheme();
  const insets = useSafeAreaInsets();
  const { openFullscreenOverlay, openPhase5Sheet } = usePhase5Overlay();

  const profile = useActiveSessionStore((s) => s.profile);
  const activeSession = useActiveSessionStore((s) => s.activeSession);
  const exerciseBaselines = useActiveSessionStore((s) => s.exerciseBaselines);
  const getRepository = useActiveSessionStore((s) => s.getRepository);
  const hydrate = useActiveSessionStore((s) => s.hydrate);
  const updateProfile = useActiveSessionStore((s) => s.updateProfile);
  const setSoundLevel = useActiveSessionStore((s) => s.setSoundLevel);
  const setGymSetup = useActiveSessionStore((s) => s.setGymSetup);
  const setVolumeLandmarkPreset = useActiveSessionStore((s) => s.setVolumeLandmarkPreset);
  const setStaticBackground = useActiveSessionStore((s) => s.setStaticBackground);
  const resetAllData = useActiveSessionStore((s) => s.resetAllData);

  const themePreference = usePreferencesStore((s) => s.themePreference);
  const soundLevel = usePreferencesStore((s) => s.soundLevel);
  const hapticsEnabled = usePreferencesStore((s) => s.hapticsEnabled);
  const staticBackground = usePreferencesStore((s) => s.staticBackground);
  const unit = usePreferencesStore((s) => s.unit);
  const defaultRestSeconds = usePreferencesStore((s) => s.defaultRestSeconds);
  const profileDisplayName = usePreferencesStore((s) => s.profileDisplayName);
  const profileAvatarUri = usePreferencesStore((s) => s.profileAvatarUri);
  const profileGoal = usePreferencesStore((s) => s.profileGoal);
  const gymSetup = usePreferencesStore((s) => s.gymSetup);
  const volumePreset = usePreferencesStore((s) => s.volumeLandmarkPreset);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  const [notice, setNotice] = useState<{
    readonly tone: 'ok' | 'err';
    readonly text: string;
    readonly showOpenSettings?: boolean;
  } | null>(null);
  const [busyExport, setBusyExport] = useState<boolean>(false);
  const [pendingRestore, setPendingRestore] = useState<{
    readonly rawText: string;
    readonly fileName: string;
    readonly mode: RestoreMode;
    readonly plan: RestorePlan;
    readonly summary: BackupDryRunSummary;
  } | null>(null);
  const [committingRestore, setCommittingRestore] = useState<boolean>(false);
  const [safetySnapshot, setSafetySnapshot] =
    useState<PreDestructiveRollbackSnapshot | null>(null);
  const [confirmingRollback, setConfirmingRollback] = useState<boolean>(false);
  const [restoringRollback, setRestoringRollback] = useState<boolean>(false);
  const [confirmRerunSetup, setConfirmRerunSetup] = useState<boolean>(false);
  const [wipeStage, setWipeStage] = useState<'idle' | 'confirm1' | 'confirm2'>('idle');
  const [wiping, setWiping] = useState<boolean>(false);

  const displayName = profileDisplayName || profile?.name || 'Athlete';
  const initials = useMemo(() => computeInitials(displayName), [displayName]);

  const configuredBaselinesCount = useMemo(
    () =>
      Object.values(exerciseBaselines).filter(
        (b) => b && b.workingWeightKg !== null && b.workingWeightKg > 0
      ).length,
    [exerciseBaselines]
  );

  const plateSummaryLine = useMemo(() => {
    const labels = getAuthenticPlateDisplayLabels(unit);
    return `Plates: ${labels.map((l) => l.replace(/ (kg|lb)$/i, '')).join(' · ')} ${unit}`;
  }, [unit]);

  const refreshSafetySnapshot = useCallback(async () => {
    const snap = await readPreDestructiveRollbackSnapshot();
    setSafetySnapshot(snap);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    let cancelled = false;
    void readPreDestructiveRollbackSnapshot().then((snap) => {
      if (!cancelled) setSafetySnapshot(snap);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleBackPress = useCallback(() => {
    tactile.navTap();
    onBack();
  }, [onBack]);

  const handleSoundChange = useCallback(
    async (next: SoundLevel) => {
      await setSoundLevel(next);
      if (next !== 'off') {
        await tactile.previewSoundLevel(next);
      }
    },
    [setSoundLevel]
  );

  const handleUnitChange = useCallback(
    async (nextUnit: WeightUnit) => {
      if (nextUnit === unit) return;
      await updateProfile({ unit: nextUnit });
      tactile.navTap();
    },
    [unit, updateProfile]
  );

  const workoutCount = profile?.workouts.length ?? 0;

  const handleExportBackup = useCallback(async () => {
    if (busyExport) return;
    const repo = getRepository();
    if (!repo) {
      tactile.validationReject();
      setNotice({ tone: 'err', text: 'Storage is still initializing. Try again in a moment.' });
      return;
    }
    setBusyExport(true);
    setNotice(null);
    try {
      const nowIso = new Date().toISOString();
      const bundle = await repo.exportVaultBundle(nowIso);
      const dateSlug = nowIso.slice(0, 10);
      const res = await shareTextFile({
        fileName: `haki-backup-${dateSlug}.haki`,
        content: JSON.stringify(bundle, null, 2),
        mimeType: 'application/json',
        dialogTitle: 'Save HAKI Backup',
      });
      if (res.status === 'shared') {
        await updateProfile({ lastBackupAt: nowIso });
        tactile.setLatch(1.0, false);
        setNotice({
          tone: 'ok',
          text: `Backup saved (${workoutCount} sessions).`,
        });
      } else {
        tactile.validationReject();
        setNotice({ tone: 'err', text: res.message });
      }
    } catch (err) {
      tactile.validationReject();
      setNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Unable to export backup.',
      });
    } finally {
      setBusyExport(false);
    }
  }, [busyExport, getRepository, updateProfile, workoutCount]);

  const handlePickRestoreFile = useCallback(async () => {
    const repo = getRepository();
    if (!repo) return;
    setNotice(null);
    const picked = await pickImportDocument();
    if (picked.status !== 'picked' || !picked.text) {
      if (picked.status === 'unsupported_format' || picked.status === 'failed') {
        tactile.validationReject();
        setNotice({ tone: 'err', text: picked.message ?? 'Could not read backup file.' });
      }
      return;
    }
    try {
      const { plan, summary } = await repo.previewRestore({
        rawInput: picked.text,
        mode: 'merge',
      });
      setPendingRestore({
        rawText: picked.text,
        fileName: picked.name ?? 'backup.haki',
        mode: 'merge',
        plan,
        summary,
      });
      tactile.navTap();
    } catch (err) {
      tactile.validationReject();
      setNotice({
        tone: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'This backup file could not be read or appears damaged.',
      });
    }
  }, [getRepository]);

  const handleSwitchRestoreMode = useCallback(
    async (nextMode: RestoreMode) => {
      if (!pendingRestore || pendingRestore.mode === nextMode) return;
      const repo = getRepository();
      if (!repo) return;
      try {
        const { plan, summary } = await repo.previewRestore({
          rawInput: pendingRestore.rawText,
          mode: nextMode,
        });
        setPendingRestore({
          ...pendingRestore,
          mode: nextMode,
          plan,
          summary,
        });
        tactile.navTap();
      } catch (err) {
        tactile.validationReject();
        setNotice({
          tone: 'err',
          text: err instanceof Error ? err.message : 'Could not prepare restore preview.',
        });
      }
    },
    [getRepository, pendingRestore]
  );

  const handleCommitRestore = useCallback(async () => {
    if (!pendingRestore || committingRestore) return;
    const repo = getRepository();
    if (!repo) return;
    setCommittingRestore(true);
    setNotice(null);
    try {
      await capturePreDestructiveVaultSnapshot(repo);
      await repo.commitRestore(pendingRestore.plan);
      await hydrate({ forcePreferences: true });
      await refreshSafetySnapshot();
      tactile.setLatch(1.0, false);
      setPendingRestore(null);
      setNotice({
        tone: 'ok',
        text: 'Backup restored cleanly.',
      });
    } catch (err) {
      tactile.validationReject();
      setNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Restore failed without altering your data.',
      });
    } finally {
      setCommittingRestore(false);
    }
  }, [committingRestore, getRepository, hydrate, pendingRestore, refreshSafetySnapshot]);

  const handleConfirmRollbackRestore = useCallback(async () => {
    if (!safetySnapshot || restoringRollback) return;
    const repo = getRepository();
    if (!repo) return;
    setRestoringRollback(true);
    setNotice(null);
    try {
      const { plan } = await repo.previewRestore({
        rawInput: safetySnapshot.rawJson,
        mode: 'replace',
      });
      await repo.commitRestore(plan);
      await hydrate({ forcePreferences: true });
      tactile.setLatch(1.0, false);
      setConfirmingRollback(false);
      setNotice({
        tone: 'ok',
        text: 'Automatic backup restored cleanly.',
      });
    } catch (err) {
      tactile.validationReject();
      setNotice({
        tone: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Could not restore the automatic backup. Your current data is unchanged.',
      });
    } finally {
      setRestoringRollback(false);
    }
  }, [getRepository, hydrate, restoringRollback, safetySnapshot]);

  const handleRequestRerunSetup = useCallback(() => {
    if (activeSession) {
      tactile.validationReject();
      setNotice({
        tone: 'err',
        text: 'Finish or discard your active workout before re-running Guided Setup.',
      });
      return;
    }
    tactile.navTap();
    setConfirmRerunSetup((v) => !v);
  }, [activeSession]);

  const handleConfirmRerunSetup = useCallback(() => {
    tactile.navTap();
    setConfirmRerunSetup(false);
    openFullscreenOverlay({ id: 'onboarding', allowDismiss: true });
  }, [openFullscreenOverlay]);

  const handleExecuteWipe = useCallback(async () => {
    if (wiping) return;
    setWiping(true);
    try {
      await resetAllData();
      tactile.validationReject();
      setWipeStage('idle');
      onBack();
    } catch (err) {
      tactile.validationReject();
      setNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Unable to erase device data.',
      });
    } finally {
      setWiping(false);
    }
  }, [onBack, resetAllData, wiping]);

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      {/* Opaque Safe Header */}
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
          onPress={handleBackPress}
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
            Settings
          </Text>
          <Text
            style={[styles.headerSubtitle, { color: palette.textMuted }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
          >
            Preferences, starting weights & backups
          </Text>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 36, 44) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {notice ? (
          <View
            style={[
              styles.noticeBanner,
              {
                backgroundColor:
                  notice.tone === 'ok' ? palette.accentSoft : palette.dangerSoft,
                borderColor: notice.tone === 'ok' ? palette.accent : palette.danger,
              },
            ]}
          >
            <Text
              style={[
                styles.noticeText,
                {
                  color: notice.tone === 'ok' ? palette.accentBright : palette.dangerText,
                },
              ]}
            >
              {notice.text}
            </Text>
            {notice.showOpenSettings ? (
              <View style={styles.noticeActionWrap}>
                <TactileButton
                  label="Open Settings"
                  variant="secondary"
                  size="sm"
                  onPress={() => {
                    void Linking.openSettings();
                  }}
                />
              </View>
            ) : null}
          </View>
        ) : null}

        {/* 1. Compact Profile Header -> Dedicated Profile PhysicsSheet */}
        <MachinedCard radius={18} padding={0}>
          <TactilePressable
            onPress={() => {
              tactile.navTap();
              openPhase5Sheet({ id: 'settings_profile_edit' });
            }}
            pressedScale={0.985}
            accessibilityRole="button"
            accessibilityLabel={`Edit profile for ${displayName}, focus ${profileGoal}`}
            contentStyle={styles.profileHeaderRow}
          >
            <View
              style={[
                styles.avatarCircle,
                {
                  backgroundColor: palette.accentSoft,
                  borderColor: palette.borderStrong,
                },
              ]}
            >
              {profileAvatarUri ? (
                <Image source={{ uri: profileAvatarUri }} style={styles.avatarImage} />
              ) : (
                <Text style={[styles.avatarInitials, { color: palette.accentBright }]}>
                  {initials}
                </Text>
              )}
            </View>

            <View style={styles.profileHeaderText}>
              <Text
                style={[styles.profileName, { color: palette.textPrimary }]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
              >
                {displayName}
              </Text>
              <Text
                style={[styles.profileSub, { color: palette.textMuted }]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
              >
                {profileGoal} · Tap to edit profile & photo
              </Text>
            </View>

            <ChevronRight size={18} strokeWidth={2} color={palette.textMuted} />
          </TactilePressable>
        </MachinedCard>

        {/* 2. Appearance & Feedback (Hairline-Divided Section) */}
        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionEyebrow, { color: palette.textMuted }]}>
            APPEARANCE & FEEDBACK
          </Text>

          <View style={styles.sectionControlRow}>
            <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>Theme</Text>
            <ScrubbableRail
              options={THEME_RAIL_OPTIONS}
              value={themePreference}
              onChange={(next) => {
                applyThemeWavefront(next);
              }}
              accessibilityLabel="Theme appearance"
            />
          </View>

          <View style={[styles.hairline, { backgroundColor: palette.hairline }]} />

          <View style={styles.sectionControlRow}>
            <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>Sound Cues</Text>
            <ScrubbableRail
              options={SOUND_OPTIONS}
              value={soundLevel}
              onChange={(lvl) => {
                void handleSoundChange(lvl);
              }}
              accessibilityLabel="Sound feedback level"
            />
          </View>

          <View style={[styles.hairline, { backgroundColor: palette.hairline }]} />

          <View style={styles.switchRow}>
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>
                Tactile Haptics
              </Text>
              <Text
                style={[styles.rowDesc, { color: palette.textMuted }]}
                maxFontSizeMultiplier={1.3}
              >
                Subtle mechanical ticks on dials, sets, and rest finish
              </Text>
            </View>
            <TactileSwitch
              value={hapticsEnabled}
              onValueChange={(nextVal) => {
                void updateProfile({ hapticsEnabled: nextVal });
                if (nextVal) tactile.magneticSnap();
              }}
              accessibilityLabel="Tactile haptics"
            />
          </View>

          <View style={[styles.switchRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.hairline }]}>
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>
                Static Background (Low Power)
              </Text>
              <Text
                style={[styles.rowDesc, { color: palette.textMuted }]}
                maxFontSizeMultiplier={1.3}
              >
                Disables animated background grid to save battery on older devices
              </Text>
            </View>
            <TactileSwitch
              value={staticBackground}
              onValueChange={(nextVal) => {
                void setStaticBackground(nextVal);
                tactile.magneticSnap();
              }}
              accessibilityLabel="Static background low power mode"
            />
          </View>
        </View>

        {/* 3. Training Setup */}
        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionEyebrow, { color: palette.textMuted }]}>
            TRAINING SETUP
          </Text>

          {/* Exercise Baselines Entry */}
          <TactilePressable
            onPress={() => {
              tactile.navTap();
              openFullscreenOverlay({ id: 'exercise_baselines' });
            }}
            pressedScale={0.985}
            accessibilityRole="button"
            accessibilityLabel="Starting Weights"
            contentStyle={styles.navRow}
          >
            <View style={styles.navIconWrap}>
              <SlidersHorizontal size={17} strokeWidth={2} color={palette.accentBright} />
            </View>
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>
                Starting Weights
              </Text>
              <Text
                style={[styles.rowDesc, TABULAR_NUMS_STYLE, { color: palette.textMuted }]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
              >
                {configuredBaselinesCount > 0
                  ? `${configuredBaselinesCount} working loads configured`
                  : 'Set starting weights & optional PR seeds'}
              </Text>
            </View>
            <ChevronRight size={17} strokeWidth={2} color={palette.textMuted} />
          </TactilePressable>

          <View style={[styles.hairline, { backgroundColor: palette.hairline }]} />

          {/* Weight Unit + 1-Line Plate Summary */}
          <View style={styles.sectionControlRow}>
            <View style={styles.labelWithMeta}>
              <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>Weight Unit</Text>
              <Text
                style={[styles.plateSummaryText, TABULAR_NUMS_STYLE, { color: palette.textMuted }]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.25}
              >
                {plateSummaryLine}
              </Text>
            </View>
            <ScrubbableRail
              options={UNIT_OPTIONS}
              value={unit}
              onChange={(nextUnit) => {
                void handleUnitChange(nextUnit);
              }}
              accessibilityLabel="Weight unit"
            />
          </View>

          <View style={[styles.hairline, { backgroundColor: palette.hairline }]} />

          {/* Gym Equipment */}
          <View style={styles.sectionControlRow}>
            <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>Gym Equipment</Text>
            <View style={styles.chipWrap}>
              {GYM_SETUP_OPTIONS.map((opt) => (
                <ChoiceChip
                  key={opt.id}
                  label={opt.label}
                  selected={gymSetup === opt.id}
                  onPress={() => {
                    void setGymSetup(opt.id);
                  }}
                />
              ))}
            </View>
          </View>

          <View style={[styles.hairline, { backgroundColor: palette.hairline }]} />

          {/* Default Rest Timer */}
          <View style={styles.sectionControlRow}>
            <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>
              Default Rest Timer
            </Text>
            <View style={styles.chipWrap}>
              {REST_PRESETS.map((preset) => (
                <ChoiceChip
                  key={preset.sec}
                  label={preset.label}
                  selected={defaultRestSeconds === preset.sec}
                  onPress={() => {
                    void updateProfile({ defaultRestSeconds: preset.sec });
                  }}
                />
              ))}
            </View>
          </View>

          <View style={[styles.hairline, { backgroundColor: palette.hairline }]} />

          {/* Weekly Volume Target */}
          <View style={styles.sectionControlRow}>
            <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>
              Weekly Volume Target
            </Text>
            <View style={styles.chipWrap}>
              {VOLUME_PRESETS.map((preset) => (
                <ChoiceChip
                  key={preset.id}
                  label={preset.label}
                  selected={volumePreset === preset.id}
                  onPress={() => {
                    void setVolumeLandmarkPreset(preset.id);
                  }}
                />
              ))}
            </View>
          </View>
        </View>

        {/* 4. Backups & Data */}
        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionEyebrow, { color: palette.textMuted }]}>BACKUPS & DATA</Text>

          <TactilePressable
            onPress={() => {
              tactile.navTap();
              onOpenSmartImport();
            }}
            pressedScale={0.985}
            accessibilityRole="button"
            accessibilityLabel="Import Workouts"
            contentStyle={styles.navRow}
          >
            <View style={styles.navIconWrap}>
              <FileText size={17} strokeWidth={2} color={palette.textSecondary} />
            </View>
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>
                Import Workouts
              </Text>
              <Text style={[styles.rowDesc, { color: palette.textMuted }]} numberOfLines={1}>
                Bring in past gym notes or CSV workout logs
              </Text>
            </View>
            <ChevronRight size={17} strokeWidth={2} color={palette.textMuted} />
          </TactilePressable>

          <View style={[styles.hairline, { backgroundColor: palette.hairline }]} />

          <TactilePressable
            testID="settings-export-btn"
            disabled={busyExport}
            onPress={() => void handleExportBackup()}
            pressedScale={0.985}
            accessibilityRole="button"
            accessibilityLabel="Save Backup File"
            contentStyle={styles.navRow}
          >
            <View style={styles.navIconWrap}>
              <Download size={17} strokeWidth={2} color={palette.textSecondary} />
            </View>
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>
                {busyExport ? 'Saving Backup…' : 'Save Backup File'}
              </Text>
              <Text
                style={[styles.rowDesc, TABULAR_NUMS_STYLE, { color: palette.textMuted }]}
                numberOfLines={1}
              >
                {profile?.lastBackupAt
                  ? `Last saved ${profile.lastBackupAt.slice(0, 10)}`
                  : 'Save a full offline copy of your workouts'}
              </Text>
            </View>
            <ChevronRight size={17} strokeWidth={2} color={palette.textMuted} />
          </TactilePressable>

          <View style={[styles.hairline, { backgroundColor: palette.hairline }]} />

          <TactilePressable
            testID="settings-restore-btn"
            onPress={() => void handlePickRestoreFile()}
            pressedScale={0.985}
            accessibilityRole="button"
            accessibilityLabel="Restore from Backup"
            contentStyle={styles.navRow}
          >
            <View style={styles.navIconWrap}>
              <Upload size={17} strokeWidth={2} color={palette.textSecondary} />
            </View>
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>
                Restore from Backup
              </Text>
              <Text style={[styles.rowDesc, { color: palette.textMuted }]} numberOfLines={1}>
                Preview changes before merging or replacing
              </Text>
            </View>
            <ChevronRight size={17} strokeWidth={2} color={palette.textMuted} />
          </TactilePressable>

          {pendingRestore ? (
            <RecessedWell radius={14} padding={14}>
              <View style={styles.restoreBox}>
                <Text style={[styles.restoreTitle, { color: palette.textPrimary }]}>
                  {pendingRestore.fileName}
                </Text>
                <Text
                  style={[styles.rowDesc, TABULAR_NUMS_STYLE, { color: palette.textSecondary }]}
                >
                  {pendingRestore.summary.workoutsAdded} new sessions ·{' '}
                  {pendingRestore.summary.workoutsUpdated} updated ·{' '}
                  {pendingRestore.summary.weighInsAdded} weigh-ins
                </Text>
                <View style={styles.chipWrap}>
                  <ChoiceChip
                    label="Merge Safely"
                    selected={pendingRestore.mode === 'merge'}
                    onPress={() => void handleSwitchRestoreMode('merge')}
                  />
                  <ChoiceChip
                    label="Replace All"
                    selected={pendingRestore.mode === 'replace'}
                    onPress={() => void handleSwitchRestoreMode('replace')}
                  />
                </View>
                <View style={styles.inlineBtns}>
                  <TactileButton
                    label={committingRestore ? 'Restoring…' : 'Confirm Restore'}
                    variant="primary"
                    size="sm"
                    disabled={committingRestore}
                    onPress={() => void handleCommitRestore()}
                  />
                  <TactileButton
                    label="Cancel"
                    variant="ghost"
                    size="sm"
                    onPress={() => setPendingRestore(null)}
                  />
                </View>
              </View>
            </RecessedWell>
          ) : null}

          {safetySnapshot ? (
            <>
              <View style={[styles.hairline, { backgroundColor: palette.hairline }]} />
              <TactilePressable
                onPress={() => {
                  tactile.navTap();
                  setConfirmingRollback((v) => !v);
                }}
                pressedScale={0.985}
                accessibilityRole="button"
                accessibilityLabel="Restore Automatic Backup"
                contentStyle={styles.navRow}
              >
                <View style={styles.navIconWrap}>
                  <ShieldCheck size={17} strokeWidth={2} color={palette.accentBright} />
                </View>
                <View style={styles.rowTextCol}>
                  <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>
                    Restore Automatic Backup
                  </Text>
                  <Text
                    style={[styles.rowDesc, TABULAR_NUMS_STYLE, { color: palette.textMuted }]}
                    numberOfLines={1}
                  >
                    {formatSnapshotRelativeTime(safetySnapshot.savedAtMs)} · Saved before last major change
                  </Text>
                </View>
                <ChevronRight size={17} strokeWidth={2} color={palette.textMuted} />
              </TactilePressable>

              {confirmingRollback ? (
                <RecessedWell radius={14} padding={12}>
                  <View style={styles.restoreBox}>
                    <Text style={[styles.rowDesc, { color: palette.textSecondary }]}>
                      Restore the automatic backup saved before your last major change?
                    </Text>
                    <View style={styles.inlineBtns}>
                      <TactileButton
                        label={restoringRollback ? 'Restoring…' : 'Restore Backup'}
                        variant="primary"
                        size="sm"
                        disabled={restoringRollback}
                        onPress={() => void handleConfirmRollbackRestore()}
                      />
                      <TactileButton
                        label="Cancel"
                        variant="ghost"
                        size="sm"
                        onPress={() => setConfirmingRollback(false)}
                      />
                    </View>
                  </View>
                </RecessedWell>
              ) : null}
            </>
          ) : null}

          <View style={[styles.hairline, { backgroundColor: palette.hairline }]} />

          <TactilePressable
            onPress={handleRequestRerunSetup}
            pressedScale={0.985}
            accessibilityRole="button"
            accessibilityLabel="Re-run Guided Setup"
            contentStyle={styles.navRow}
          >
            <View style={styles.navIconWrap}>
              <RotateCcw size={17} strokeWidth={2} color={palette.textSecondary} />
            </View>
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>
                Re-run Guided Setup
              </Text>
              <Text style={[styles.rowDesc, { color: palette.textMuted }]} numberOfLines={1}>
                Rebuild your weekly split without deleting history
              </Text>
            </View>
            <ChevronRight size={17} strokeWidth={2} color={palette.textMuted} />
          </TactilePressable>

          {confirmRerunSetup ? (
            <RecessedWell radius={14} padding={12}>
              <View style={styles.restoreBox}>
                <Text style={[styles.rowDesc, { color: palette.textSecondary }]}>
                  Your workout history and baselines stay untouched. You can cancel setup anytime.
                </Text>
                <View style={styles.inlineBtns}>
                  <TactileButton
                    label="Open Guided Setup"
                    variant="secondary"
                    size="sm"
                    onPress={handleConfirmRerunSetup}
                  />
                  <TactileButton
                    label="Cancel"
                    variant="ghost"
                    size="sm"
                    onPress={() => setConfirmRerunSetup(false)}
                  />
                </View>
              </View>
            </RecessedWell>
          ) : null}
        </View>

        {/* 5. Restrained Bottom Danger Zone (Inline 2-Step Confirm, No Giant Red Box) */}
        <View style={styles.dangerSection}>
          <View style={[styles.hairline, { backgroundColor: palette.hairline }]} />

          {wipeStage === 'idle' ? (
            <TactilePressable
              onPress={() => {
                tactile.navTap();
                setWipeStage('confirm1');
              }}
              pressedScale={0.985}
              accessibilityRole="button"
              accessibilityLabel="Reset All Data"
              contentStyle={styles.dangerRow}
            >
              <Trash2 size={16} strokeWidth={2} color={palette.dangerText} />
              <Text style={[styles.dangerRowLabel, { color: palette.dangerText }]}>
                Reset All Data
              </Text>
            </TactilePressable>
          ) : wipeStage === 'confirm1' ? (
            <View style={styles.dangerConfirmBlock}>
              <View style={styles.dangerHeaderRow}>
                <AlertTriangle size={15} strokeWidth={2} color={palette.dangerText} />
                <Text style={[styles.dangerConfirmTitle, { color: palette.dangerText }]}>
                  Erase all workouts, baselines, and preferences?
                </Text>
              </View>
              <Text style={[styles.rowDesc, { color: palette.textMuted }]}>
                Save a backup file first if you want to keep a copy of your history.
              </Text>
              <View style={styles.inlineBtns}>
                <TactileButton
                  label="Continue to Reset"
                  variant="danger"
                  size="sm"
                  onPress={() => {
                    tactile.validationReject();
                    setWipeStage('confirm2');
                  }}
                />
                <TactileButton
                  label="Cancel"
                  variant="ghost"
                  size="sm"
                  onPress={() => setWipeStage('idle')}
                />
              </View>
            </View>
          ) : (
            <View style={styles.dangerConfirmBlock}>
              <Text style={[styles.dangerConfirmTitle, { color: palette.dangerText }]}>
                Final confirmation — erase all data on this phone?
              </Text>
              <View style={styles.inlineBtns}>
                <TactileButton
                  label={wiping ? 'Erasing…' : 'Erase Everything'}
                  variant="danger"
                  size="sm"
                  disabled={wiping}
                  onPress={() => void handleExecuteWipe()}
                />
                <TactileButton
                  label="Keep My Data"
                  variant="secondary"
                  size="sm"
                  disabled={wiping}
                  onPress={() => setWipeStage('idle')}
                />
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

export interface SettingsProfileEditSheetBodyProps {
  readonly onClose: () => void;
}

export function SettingsProfileEditSheetBody({
  onClose,
}: SettingsProfileEditSheetBodyProps): React.ReactElement {
  const { palette } = useTheme();
  const profile = useActiveSessionStore((s) => s.profile);
  const setProfileDisplayName = useActiveSessionStore((s) => s.setProfileDisplayName);
  const setProfileAvatarUri = useActiveSessionStore((s) => s.setProfileAvatarUri);
  const setProfileGoal = useActiveSessionStore((s) => s.setProfileGoal);

  const profileDisplayName = usePreferencesStore((s) => s.profileDisplayName);
  const profileAvatarUri = usePreferencesStore((s) => s.profileAvatarUri);
  const profileGoal = usePreferencesStore((s) => s.profileGoal);

  const [nameDraft, setNameDraft] = useState<string>(
    profileDisplayName || profile?.name || 'Athlete'
  );
  const [goalDraft, setGoalDraft] = useState<ProfileGoal>(profileGoal);
  const [avatarNotice, setAvatarNotice] = useState<{
    readonly text: string;
    readonly showOpenSettings?: boolean;
  } | null>(null);
  const [saving, setSaving] = useState<boolean>(false);

  const nameRef = useRef(nameDraft);
  const savedName = profileDisplayName || profile?.name || 'Athlete';
  const savedNameRef = useRef(savedName);

  useEffect(() => {
    nameRef.current = nameDraft;
    savedNameRef.current = savedName;
  }, [nameDraft, savedName]);

  // Safely flush unsaved name edits if user dismisses sheet by drag/backdrop/back
  useEffect(() => {
    return () => {
      const cleaned = nameRef.current.trim() || 'Athlete';
      if (cleaned !== savedNameRef.current) {
        void setProfileDisplayName(cleaned);
      }
    };
  }, [setProfileDisplayName]);

  const initials = useMemo(() => computeInitials(nameDraft), [nameDraft]);

  const handlePickAvatar = useCallback(async () => {
    setAvatarNotice(null);
    const res = await pickAvatarImage({ previousAvatarUri: profileAvatarUri });
    if (res.status === 'picked' && res.uri) {
      await setProfileAvatarUri(res.uri);
      tactile.navTap();
    } else if (res.status === 'permission_denied') {
      tactile.validationReject();
      setAvatarNotice({
        text: res.message ?? 'Photo library permission is required to choose an avatar.',
        showOpenSettings: true,
      });
    } else if (res.status === 'failed') {
      tactile.validationReject();
      setAvatarNotice({ text: res.message ?? 'Unable to open photo library.' });
    }
  }, [profileAvatarUri, setProfileAvatarUri]);

  const handleRemoveAvatar = useCallback(async () => {
    await setProfileAvatarUri(null);
    tactile.hydraulicRelease();
  }, [setProfileAvatarUri]);

  const handleSave = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    try {
      const cleaned = nameDraft.trim() || 'Athlete';
      nameRef.current = cleaned;
      savedNameRef.current = cleaned;
      await setProfileDisplayName(cleaned);
      if (goalDraft !== profileGoal) {
        await setProfileGoal(goalDraft);
      }
      tactile.setLatch(1.0, false);
      onClose();
    } finally {
      setSaving(false);
    }
  }, [goalDraft, nameDraft, onClose, profileGoal, saving, setProfileDisplayName, setProfileGoal]);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.profileSheetStack}>
        <View style={styles.sheetAvatarRow}>
          <TactilePressable
            onPress={() => void handlePickAvatar()}
            pressedScale={0.94}
            accessibilityRole="button"
            accessibilityLabel="Choose profile photo"
            contentStyle={[
              styles.avatarCircleLarge,
              {
                backgroundColor: palette.accentSoft,
                borderColor: palette.borderStrong,
              },
            ]}
          >
            {profileAvatarUri ? (
              <Image source={{ uri: profileAvatarUri }} style={styles.avatarImage} />
            ) : (
              <Text style={[styles.avatarInitialsLarge, { color: palette.accentBright }]}>
                {initials}
              </Text>
            )}
          </TactilePressable>

          <View style={styles.sheetAvatarBtns}>
            <TactileButton
              label={profileAvatarUri ? 'Change Photo' : 'Add Photo'}
              variant="secondary"
              size="sm"
              leftIcon={<Camera size={14} strokeWidth={2} color={palette.textPrimary} />}
              onPress={() => void handlePickAvatar()}
            />
            {profileAvatarUri ? (
              <TactileButton
                label="Remove"
                variant="ghost"
                size="sm"
                onPress={() => void handleRemoveAvatar()}
              />
            ) : null}
          </View>
        </View>

        {avatarNotice ? (
          <View
            style={[
              styles.noticeBanner,
              { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
            ]}
          >
            <Text style={[styles.noticeText, { color: palette.dangerText }]}>
              {avatarNotice.text}
            </Text>
            {avatarNotice.showOpenSettings ? (
              <View style={styles.noticeActionWrap}>
                <TactileButton
                  label="Open Settings"
                  variant="secondary"
                  size="sm"
                  onPress={() => void Linking.openSettings()}
                />
              </View>
            ) : null}
          </View>
        ) : null}

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: palette.textMuted }]}>DISPLAY NAME</Text>
          <TextInput
            value={nameDraft}
            onChangeText={setNameDraft}
            placeholder="Your name"
            placeholderTextColor={palette.textDisabled}
            accessibilityLabel="Display name"
            returnKeyType="done"
            style={[
              styles.nameInput,
              {
                color: palette.textPrimary,
                backgroundColor: palette.well,
                borderColor: palette.border,
              },
            ]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: palette.textMuted }]}>TRAINING FOCUS</Text>
          <View style={styles.chipWrap}>
            {GOAL_OPTIONS.map((goal) => (
              <ChoiceChip
                key={goal}
                label={goal}
                selected={goalDraft === goal}
                onPress={() => setGoalDraft(goal)}
              />
            ))}
          </View>
        </View>

        <TactileButton
          label={saving ? 'Saving…' : 'Save Profile'}
          variant="primary"
          fullWidth
          disabled={saving}
          onPress={() => void handleSave()}
        />
      </View>
    </KeyboardAvoidingView>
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
  scroll: {
    flex: 1,
    minWidth: 0,
  },
  scrollContent: {
    paddingHorizontal: SPACING.screenHorizontal,
    paddingTop: SPACING.lg,
    gap: SPACING.xl,
  },
  noticeBanner: {
    borderRadius: 14,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  noticeText: {
    fontFamily: NATIVE_FONT_FAMILY.sansMedium,
    fontSize: 13,
    lineHeight: 18,
  },
  noticeActionWrap: {
    alignSelf: 'flex-start',
  },
  profileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.lg,
    minHeight: 74,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarCircleLarge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  avatarInitials: {
    fontFamily: NATIVE_FONT_FAMILY.displaySemiBold,
    fontSize: 18,
  },
  avatarInitialsLarge: {
    fontFamily: NATIVE_FONT_FAMILY.displaySemiBold,
    fontSize: 22,
  },
  profileHeaderText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  profileName: {
    fontFamily: NATIVE_FONT_FAMILY.displaySemiBold,
    fontSize: 17,
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  profileSub: {
    fontFamily: NATIVE_FONT_FAMILY.sansRegular,
    fontSize: 12.5,
    lineHeight: 17,
  },
  sectionBlock: {
    gap: SPACING.md,
  },
  sectionEyebrow: {
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.1,
  },
  sectionControlRow: {
    gap: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  labelWithMeta: {
    gap: 2,
  },
  plateSummaryText: {
    fontFamily: NATIVE_FONT_FAMILY.monoRegular,
    fontSize: 11.5,
    lineHeight: 16,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    minHeight: 52,
    paddingVertical: SPACING.xs,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 54,
    paddingVertical: SPACING.sm,
  },
  navIconWrap: {
    width: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowLabel: {
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 14.5,
    lineHeight: 19,
  },
  rowDesc: {
    fontFamily: NATIVE_FONT_FAMILY.sansRegular,
    fontSize: 12,
    lineHeight: 17,
  },
  hairline: {
    height: StyleSheet.hairlineWidth,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  restoreBox: {
    gap: SPACING.sm,
  },
  restoreTitle: {
    fontFamily: NATIVE_FONT_FAMILY.monoSemiBold,
    fontSize: 13,
  },
  inlineBtns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    paddingTop: SPACING.xs,
  },
  dangerSection: {
    gap: SPACING.md,
    paddingTop: SPACING.sm,
  },
  dangerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    minHeight: 48,
    paddingVertical: SPACING.sm,
  },
  dangerRowLabel: {
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 14,
  },
  dangerConfirmBlock: {
    gap: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  dangerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  dangerConfirmTitle: {
    flex: 1,
    minWidth: 0,
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 13.5,
    lineHeight: 19,
  },
  profileSheetStack: {
    gap: SPACING.lg,
    paddingBottom: SPACING.sm,
  },
  sheetAvatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
  },
  sheetAvatarBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    flex: 1,
  },
  fieldGroup: {
    gap: SPACING.sm,
  },
  fieldLabel: {
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1,
  },
  nameInput: {
    minHeight: 46,
    borderRadius: RADII.chip,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    fontFamily: NATIVE_FONT_FAMILY.sansMedium,
    fontSize: 15,
  },
});
