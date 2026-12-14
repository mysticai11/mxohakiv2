/**
 * HAKI SlideToLogBar — Flagship One-Thumb Tap-or-Slide Commit Bar
 *
 * Guarantees:
 * - Instant, 100% reliable tap OR right-thumb slide (`72%` magnetic snap) on unlogged sets.
 * - Uses `Gesture.Exclusive(pan, tap)` with forgiving tap thresholds (`maxDuration(500)`,
 *   `maxDistance(20)`) so Android ScrollView / Pan gestures never swallow normal thumb taps.
 * - Immediate press-down hardware compression (`pressSV` -> `scale: 0.978`, `translateY: 1.5`)
 *   and crisp spring release so every tap feels physically alive.
 * - `500 ms` double-log lock (`commitLockUntilRef`) preventing accidental double commits.
 * - High-contrast slide fill in both Daylight Paper and Dark Carbon (never washes out text).
 * - In Update mode (`isCompleted === true`), sliding is disabled and the bar behaves as a
 *   clean 1-tap primary action with honest `"TAP TO SAVE CHANGES"` sublabel & check icon.
 * - Full VoiceOver & TalkBack support; zero `runOnJS`, zero `StyleSheet.absoluteFill*`.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
} from 'react-native';
import { Check, ChevronRight } from 'lucide-react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { SPRING_PRESETS } from '../../motion/tokens';
import { tactile } from '../../native/tactile';
import { NATIVE_FONT_FAMILY, RADII, useTheme } from '../../theme';

export interface SlideToLogBarProps {
  readonly label: string;
  readonly sublabel?: string;
  readonly isPR?: boolean;
  readonly isCompleted?: boolean;
  readonly disabled?: boolean;
  readonly onCommit: () => void;
  readonly testID?: string;
}

const TRACK_PADDING = 4;
const THUMB_SIZE = 46;
const SNAP_THRESHOLD = 0.72;
const COMMIT_LOCK_MS = 500;

export function SlideToLogBar({
  label,
  sublabel,
  isPR = false,
  isCompleted = false,
  disabled = false,
  onCommit,
  testID,
}: SlideToLogBarProps): React.ReactElement {
  const { palette, isDark } = useTheme();
  const [trackWidth, setTrackWidth] = useState<number>(300);

  const trackWidthSV = useSharedValue<number>(300);
  const dragXSV = useSharedValue<number>(0);
  const pressSV = useSharedValue<number>(0);
  const crossedSnapSV = useSharedValue<number>(0);
  const thumbSmearSV = useSharedValue<number>(0);
  const recoilSV = useSharedValue<number>(0);
  const commitSweepSV = useSharedValue<number>(0);
  const commitSweepOpacitySV = useSharedValue<number>(0);
  const impactXSV = useSharedValue<number>(150);
  const impactScaleSV = useSharedValue<number>(0.3);
  const impactOpacitySV = useSharedValue<number>(0);
  const commitLockUntilRef = useRef<number>(0);

  const maxTravel = Math.max(1, trackWidth - TRACK_PADDING * 2 - THUMB_SIZE);
  const resolvedSublabel =
    sublabel ?? (isCompleted ? 'TAP TO SAVE CHANGES' : 'TAP OR SLIDE RIGHT');

  // Always snap thumb cleanly back to resting origin if mode changes to Update / disabled
  useEffect(() => {
    if (isCompleted || disabled) {
      dragXSV.value = withTiming(0, { duration: 150, reduceMotion: ReduceMotion.System });
      pressSV.value = withTiming(0, { duration: 120, reduceMotion: ReduceMotion.System });
      recoilSV.value = withTiming(0, { duration: 120, reduceMotion: ReduceMotion.System });
      crossedSnapSV.value = 0;
    }
  }, [crossedSnapSV, disabled, dragXSV, isCompleted, pressSV, recoilSV]);

  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const w = Math.round(e.nativeEvent.layout.width);
      if (w > 0) {
        setTrackWidth(w);
        trackWidthSV.value = w;
      }
    },
    [trackWidthSV]
  );

  const fireMagneticSnap = useCallback(() => {
    tactile.magneticSnap();
  }, []);

  const fireCommit = useCallback(() => {
    if (disabled) return;
    const now = Date.now();
    if (now < commitLockUntilRef.current) return;
    commitLockUntilRef.current = now + COMMIT_LOCK_MS;
    onCommit();
  }, [disabled, onCommit]);

  const handleAccessibilityAction = useCallback(
    (event: AccessibilityActionEvent) => {
      if (event.nativeEvent.actionName === 'activate') {
        fireCommit();
      }
    },
    [fireCommit]
  );

  const gesture = useMemo(() => {
    const pan = Gesture.Pan()
      .enabled(!disabled && !isCompleted)
      .activeOffsetX([-6, 6])
      .failOffsetY([-18, 18])
      .shouldCancelWhenOutside(false)
      .onBegin(() => {
        'worklet';
        cancelAnimation(dragXSV);
        cancelAnimation(recoilSV);
        crossedSnapSV.value = 0;
        pressSV.value = withSpring(1, SPRING_PRESETS.pressDown);
      })
      .onUpdate((e) => {
        'worklet';
        const maxX = Math.max(1, trackWidthSV.value - TRACK_PADDING * 2 - THUMB_SIZE);
        const clamped = Math.max(0, Math.min(maxX, e.translationX));
        dragXSV.value = clamped;
        thumbSmearSV.value = Math.min(1, Math.abs(e.velocityX) / 1100);
        const progress = clamped / maxX;
        if (progress >= SNAP_THRESHOLD && crossedSnapSV.value === 0) {
          crossedSnapSV.value = 1;
          impactXSV.value = TRACK_PADDING + clamped + THUMB_SIZE * 0.5;
          impactScaleSV.value = 0.35;
          impactScaleSV.value = withTiming(1.85, {
            duration: 210,
            easing: Easing.out(Easing.cubic),
            reduceMotion: ReduceMotion.System,
          });
          impactOpacitySV.value = withSequence(
            withTiming(1, { duration: 30, reduceMotion: ReduceMotion.System }),
            withTiming(0, {
              duration: 185,
              easing: Easing.out(Easing.cubic),
              reduceMotion: ReduceMotion.System,
            })
          );
          recoilSV.value = withSequence(
            withTiming(0.55, {
              duration: 45,
              easing: Easing.out(Easing.quad),
              reduceMotion: ReduceMotion.System,
            }),
            withSpring(0, SPRING_PRESETS.pressReleaseQuick)
          );
          scheduleOnRN(fireMagneticSnap);
        } else if (progress < SNAP_THRESHOLD - 0.06 && crossedSnapSV.value === 1) {
          crossedSnapSV.value = 0;
        }
      })
      .onEnd((e) => {
        'worklet';
        const maxX = Math.max(1, trackWidthSV.value - TRACK_PADDING * 2 - THUMB_SIZE);
        const progress = dragXSV.value / maxX;
        const fastFlick = e.velocityX > 600 && progress > 0.32;
        if (progress >= SNAP_THRESHOLD || fastFlick) {
          recoilSV.value = withSequence(
            withTiming(1, {
              duration: 55,
              easing: Easing.out(Easing.quad),
              reduceMotion: ReduceMotion.System,
            }),
            withSpring(0, SPRING_PRESETS.pressReleaseHeavy)
          );
          commitSweepSV.value = 0;
          commitSweepSV.value = withTiming(1, {
            duration: 220,
            easing: Easing.out(Easing.cubic),
            reduceMotion: ReduceMotion.System,
          });
          commitSweepOpacitySV.value = withSequence(
            withTiming(1, { duration: 40, reduceMotion: ReduceMotion.System }),
            withTiming(0, {
              duration: 180,
              easing: Easing.out(Easing.cubic),
              reduceMotion: ReduceMotion.System,
            })
          );
          scheduleOnRN(fireCommit);
        }
      })
      .onFinalize(() => {
        'worklet';
        crossedSnapSV.value = 0;
        dragXSV.value = withTiming(0, { duration: 165, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System });
        thumbSmearSV.value = withSpring(0, SPRING_PRESETS.pressReleaseQuick);
        pressSV.value = withSpring(0, SPRING_PRESETS.pressReleaseHeavy);
      });

    const tap = Gesture.Tap()
      .enabled(!disabled)
      .maxDuration(500)
      .maxDistance(20)
      .onBegin((e) => {
        'worklet';
        cancelAnimation(recoilSV);
        pressSV.value = withSpring(1, SPRING_PRESETS.pressDown);
        impactXSV.value = Math.max(24, Math.min(trackWidthSV.value - 24, e.x));
        impactScaleSV.value = 0.3;
        impactScaleSV.value = withTiming(1.95, {
          duration: 220,
          easing: Easing.out(Easing.cubic),
          reduceMotion: ReduceMotion.System,
        });
        impactOpacitySV.value = withSequence(
          withTiming(1, { duration: 32, reduceMotion: ReduceMotion.System }),
          withTiming(0, {
            duration: 195,
            easing: Easing.out(Easing.cubic),
            reduceMotion: ReduceMotion.System,
          })
        );
      })
      .onEnd((_e, success) => {
        'worklet';
        if (success) {
          thumbSmearSV.value = withSequence(
            withTiming(0.85, {
              duration: 60,
              easing: Easing.out(Easing.quad),
              reduceMotion: ReduceMotion.System,
            }),
            withSpring(0, SPRING_PRESETS.pressReleaseQuick)
          );
          recoilSV.value = withSequence(
            withTiming(1, {
              duration: 55,
              easing: Easing.out(Easing.quad),
              reduceMotion: ReduceMotion.System,
            }),
            withSpring(0, SPRING_PRESETS.pressReleaseHeavy)
          );
          commitSweepSV.value = 0;
          commitSweepSV.value = withTiming(1, {
            duration: 220,
            easing: Easing.out(Easing.cubic),
            reduceMotion: ReduceMotion.System,
          });
          commitSweepOpacitySV.value = withSequence(
            withTiming(1, { duration: 38, reduceMotion: ReduceMotion.System }),
            withTiming(0, {
              duration: 185,
              easing: Easing.out(Easing.cubic),
              reduceMotion: ReduceMotion.System,
            })
          );
          scheduleOnRN(fireCommit);
        }
      })
      .onFinalize(() => {
        'worklet';
        pressSV.value = withSpring(0, SPRING_PRESETS.pressReleaseHeavy);
      });

    // Gesture.Exclusive(pan, tap): horizontal thumb drag >=6dp activates smooth 1:1 slide;
    // quick tap wins cleanly on Android without competing gesture drops.
    return isCompleted ? tap : Gesture.Exclusive(pan, tap);
  }, [
    commitSweepOpacitySV,
    commitSweepSV,
    crossedSnapSV,
    disabled,
    dragXSV,
    fireCommit,
    fireMagneticSnap,
    impactOpacitySV,
    impactScaleSV,
    impactXSV,
    isCompleted,
    pressSV,
    recoilSV,
    thumbSmearSV,
    trackWidthSV,
  ]);

  const trackPressStyle = useAnimatedStyle(() => {
    const p = pressSV.value;
    const r = recoilSV.value;
    return {
      transform: [
        { translateY: p * 1.5 - r * 0.7 },
        { scaleX: 1 - p * 0.014 + r * 0.016 },
        { scaleY: 1 - p * 0.028 - r * 0.014 },
      ],
    };
  });

  const thumbAnimatedStyle = useAnimatedStyle(() => {
    const smear = thumbSmearSV.value;
    const snapBoost = crossedSnapSV.value === 1 ? 0.055 : 0;
    const recoilKick = recoilSV.value * 0.04;
    return {
      transform: [
        { translateX: dragXSV.value },
        { scaleX: 1 + smear * 0.14 + snapBoost + recoilKick },
        { scaleY: 1 - smear * 0.09 + snapBoost - recoilKick * 0.5 },
      ],
    };
  });

  const tapImpactStyle = useAnimatedStyle(() => ({
    opacity: impactOpacitySV.value,
    transform: [
      { translateX: impactXSV.value - 26 },
      { scale: impactScaleSV.value },
    ],
  }));

  const fillAnimatedStyle = useAnimatedStyle(() => {
    const totalW = Math.max(1, trackWidthSV.value);
    const maxX = Math.max(1, totalW - TRACK_PADDING * 2 - THUMB_SIZE);
    const pct = Math.min(1, dragXSV.value / maxX);
    const fillW = Math.min(totalW, TRACK_PADDING + THUMB_SIZE + dragXSV.value);
    const scaleX = fillW / totalW;
    return {
      transform: [
        { translateX: -totalW * 0.5 + fillW * 0.5 },
        { scaleX },
      ],
      opacity: interpolate(pct, [0, 0.08, 0.72, 1], [0, 0.28, 0.44, 0.52], 'clamp'),
    };
  });

  const chargeEdgeStyle = useAnimatedStyle(() => {
    const maxX = Math.max(1, trackWidthSV.value - TRACK_PADDING * 2 - THUMB_SIZE);
    const pct = Math.min(1, dragXSV.value / maxX);
    const edgeX = TRACK_PADDING + THUMB_SIZE + dragXSV.value - 12;
    const snapBoost = crossedSnapSV.value === 1 ? 0.24 : 0;
    return {
      opacity: interpolate(pct, [0, 0.06, 0.72, 1], [0, 0.34, 0.66, 0.78], 'clamp') + snapBoost,
      transform: [
        { translateX: edgeX },
        { scaleX: 1 + thumbSmearSV.value * 0.45 },
      ],
    };
  });

  const topRimChargeStyle = useAnimatedStyle(() => {
    const maxX = Math.max(1, trackWidthSV.value - TRACK_PADDING * 2 - THUMB_SIZE);
    const pct = Math.min(1, dragXSV.value / maxX);
    const dragGlow = interpolate(pct, [0, 0.12, 0.72, 1], [0, 0.22, 0.62, 0.78], 'clamp');
    const latchFlash = commitSweepOpacitySV.value * 0.65;
    return {
      opacity: Math.min(0.85, Math.max(dragGlow, latchFlash)),
    };
  });

  const commitSweepStyle = useAnimatedStyle(() => {
    const totalW = Math.max(1, trackWidthSV.value);
    const x = interpolate(commitSweepSV.value, [0, 1], [-88, totalW + 24], 'clamp');
    return {
      opacity: commitSweepOpacitySV.value * 0.28,
      transform: [{ translateX: x }, { skewX: '-18deg' }],
    };
  });

  const labelAnimatedStyle = useAnimatedStyle(() => {
    const maxX = Math.max(1, trackWidthSV.value - TRACK_PADDING * 2 - THUMB_SIZE);
    const pct = Math.min(1, dragXSV.value / maxX);
    return {
      opacity: interpolate(pct, [0, 0.65, 1], [1, 0.55, 0.25], 'clamp'),
    };
  });

  const borderColor = isPR
    ? palette.copper
    : isCompleted
      ? palette.accentBorder
      : palette.ctaBg;

  const trackBg = isPR
    ? palette.copperSoft
    : isCompleted
      ? palette.accentSoft
      : palette.ctaBg;

  const primaryTextColor = isPR
    ? palette.copperText
    : isCompleted
      ? palette.accentBright
      : palette.ctaText;

  const thumbBg = isPR
    ? palette.copper
    : isCompleted
      ? palette.accentBright
      : palette.bg;

  const thumbIconColor = isPR
    ? (isDark ? palette.textPrimary : palette.ctaText)
    : isCompleted
      ? palette.accentInk
      : palette.textPrimary;

  // High-contrast Mineral Sage / Anodized Copper slide fill so CTA text stays razor-sharp mid-drag
  const slideFillColor = isPR
    ? palette.copper
    : palette.accent;

  const chargeRimColor = isPR
    ? palette.copper
    : palette.accentBright;

  // Theme-calibrated low-luminance Sakuga tap & magnetic-snap impact ring
  const impactBorderColor = isPR
    ? palette.copper
    : isCompleted
      ? palette.accentBorder
      : isDark
        ? 'rgba(47,109,79,0.34)'
        : 'rgba(107,191,148,0.34)';

  const impactFillColor = isPR
    ? palette.copperSoft
    : isCompleted
      ? palette.accentSoft
      : isDark
        ? 'rgba(94,148,116,0.14)'
        : 'rgba(107,191,148,0.14)';

  const commitSweepColor = isPR
    ? palette.copper
    : isCompleted
      ? palette.accentBright
      : isDark
        ? palette.accent
        : palette.ctaText;

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[styles.trackShell, trackPressStyle]}>
        <View
          accessible
          onLayout={handleLayout}
          accessibilityRole="button"
          accessibilityLabel={resolvedSublabel ? `${label}, ${resolvedSublabel}` : label}
          accessibilityHint={
            isCompleted ? 'Tap to save changes to this set' : 'Tap or slide right to log set'
          }
          accessibilityState={{ disabled }}
          accessibilityActions={[{ name: 'activate', label }]}
          onAccessibilityAction={handleAccessibilityAction}
          onAccessibilityTap={fireCommit}
          testID={testID}
          style={[
            styles.track,
            {
              backgroundColor: trackBg,
              borderColor,
              opacity: disabled ? 0.45 : 1,
            },
          ]}
        >
        {/* Sliding magnetic fill rail (unlogged sets only) */}
        {!isCompleted ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.slideFill,
              {
                backgroundColor: slideFillColor,
              },
              fillAnimatedStyle,
            ]}
          />
        ) : null}

        {/* Leading-edge low-luminance Sakuga charge filament tracking the sliding thumb */}
        {!isCompleted ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.chargeEdge,
              {
                backgroundColor: chargeRimColor,
              },
              chargeEdgeStyle,
            ]}
          />
        ) : null}

        {/* Hairline top specular charge lip — illuminates as slide charges or set latches */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.topRimCharge,
            {
              backgroundColor: chargeRimColor,
            },
            topRimChargeStyle,
          ]}
        />

        {/* Swift low-luminance specular commit sweep across the bar on latch */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.commitSweep,
            {
              backgroundColor: commitSweepColor,
            },
            commitSweepStyle,
          ]}
        />

        {/* Low-luminance Sakuga tap / magnetic latch impact mark */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.tapImpactMark,
            {
              borderColor: impactBorderColor,
              backgroundColor: impactFillColor,
            },
            tapImpactStyle,
          ]}
        />

        {/* Center text prompt */}
        <Animated.View pointerEvents="none" style={[styles.centerLabelWrap, labelAnimatedStyle]}>
          <View style={styles.labelLine}>
            {isPR ? (
              <View style={[styles.prDot, { backgroundColor: palette.copper }]} />
            ) : null}
            <Text
              numberOfLines={1}
              style={[styles.labelText, { color: primaryTextColor }]}
            >
              {label}
            </Text>
          </View>
          {resolvedSublabel ? (
            <Text
              numberOfLines={1}
              style={[
                styles.sublabelText,
                {
                  color: isPR
                    ? palette.copperText
                    : isCompleted
                      ? palette.textSecondary
                      : palette.ctaText,
                },
              ]}
            >
              {resolvedSublabel}
            </Text>
          ) : null}
        </Animated.View>

        {/* Left thumb puck (stationary check badge in Update mode, slides on unlogged sets) */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              width: THUMB_SIZE,
              height: THUMB_SIZE,
              backgroundColor: thumbBg,
            },
            thumbAnimatedStyle,
          ]}
        >
          {isCompleted ? (
            <Check size={18} strokeWidth={2.5} color={thumbIconColor} />
          ) : (
            <ChevronRight size={20} strokeWidth={2.4} color={thumbIconColor} />
          )}
        </Animated.View>

        {/* Subtle right chevron cue ONLY when sliding is enabled */}
        {!isCompleted && maxTravel > 80 ? (
          <View pointerEvents="none" style={styles.rightHint}>
            <ChevronRight
              size={15}
              strokeWidth={2}
              color={primaryTextColor}
              style={{ opacity: 0.48 }}
            />
          </View>
        ) : null}
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  trackShell: {
    width: '100%',
  },
  track: {
    width: '100%',
    minHeight: 56,
    borderRadius: RADII.button,
    borderWidth: 1,
    padding: TRACK_PADDING,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  slideFill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: RADII.button - 1,
  },
  chargeEdge: {
    position: 'absolute',
    top: 2,
    bottom: 2,
    left: 0,
    width: 14,
    borderRadius: 7,
  },
  topRimCharge: {
    position: 'absolute',
    top: 0,
    left: 12,
    right: 12,
    height: 1.5,
    borderRadius: 1,
  },
  commitSweep: {
    position: 'absolute',
    top: -6,
    bottom: -6,
    left: 0,
    width: 72,
  },
  tapImpactMark: {
    position: 'absolute',
    left: 0,
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
  },
  thumb: {
    borderRadius: RADII.button - 3,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  centerLabelWrap: {
    position: 'absolute',
    top: 0,
    right: 34,
    bottom: 0,
    left: THUMB_SIZE + 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  prDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  labelText: {
    fontFamily: NATIVE_FONT_FAMILY.sansSemiBold,
    fontSize: 15.5,
    letterSpacing: -0.1,
  },
  sublabelText: {
    fontFamily: NATIVE_FONT_FAMILY.monoMedium,
    fontSize: 10.5,
    opacity: 0.78,
    marginTop: 1,
  },
  rightHint: {
    position: 'absolute',
    right: 14,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
});
