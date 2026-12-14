/**
 * HAKI Calibrated Loader Kit — Unified Light & Dark Swiss-Machined Loading Primitives
 *
 * - `CalibratedProgressRail`: 3dp recessed vernier sweep rail (Anodized Copper on Dark Carbon,
 *   Burnished Copper on Daylight Paper), UI-thread `transform` only, `ReduceMotion.System`.
 * - `HakiBootReveal`: Lightweight 280ms precision curtain fade + subtle scale settle (`0.985 -> 1.0`)
 *   when cold-boot hydration finishes, with a themed calm canvas while `bootReady` is false.
 * - `MachinedSkeletonWell`: Calm recessed pulsing placeholder for async image/data decode.
 */

import React, { useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../theme';
import { HakiBrandMark } from './HakiBrandMark';

export interface CalibratedProgressRailProps {
  /** Optional width override (defaults to 100% of parent). */
  readonly width?: number;
  /** Rail height in dp (default `3`). */
  readonly height?: number;
  /** Optional container style. */
  readonly style?: StyleProp<ViewStyle>;
  /** Accessibility label for screen readers. */
  readonly accessibilityLabel?: string;
}

export const CalibratedProgressRail = React.memo(function CalibratedProgressRail({
  width,
  height = 3,
  style,
  accessibilityLabel = 'Loading',
}: CalibratedProgressRailProps): React.ReactElement {
  const { palette } = useTheme();
  const [measuredWidth, setMeasuredWidth] = useState<number>(width ?? 160);
  const progress = useSharedValue(0);

  const trackWidth = width ?? measuredWidth;
  const thumbWidth = Math.max(36, Math.round(trackWidth * 0.34));

  useEffect(() => {
    progress.value = 0;
    progress.value = withRepeat(
      withSequence(
        withTiming(1, {
          duration: 780,
          easing: Easing.inOut(Easing.cubic),
          reduceMotion: ReduceMotion.System,
        }),
        withTiming(0, {
          duration: 780,
          easing: Easing.inOut(Easing.cubic),
          reduceMotion: ReduceMotion.System,
        })
      ),
      -1,
      false
    );
    return () => {
      cancelAnimation(progress);
    };
  }, [progress]);

  const handleLayout = (e: LayoutChangeEvent) => {
    if (width !== undefined) return;
    const nextW = Math.round(e.nativeEvent.layout.width);
    if (nextW > 0 && nextW !== measuredWidth) {
      setMeasuredWidth(nextW);
    }
  };

  const travel = Math.max(0, trackWidth - thumbWidth);
  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.value * travel }],
  }));

  return (
    <View
      onLayout={handleLayout}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.railTrack,
        {
          height,
          borderRadius: height,
          backgroundColor: palette.well,
          borderColor: palette.hairline,
        },
        width !== undefined ? { width } : styles.fullWidth,
        style,
      ]}
    >
      <Animated.View
        style={[
          styles.railThumb,
          {
            width: thumbWidth,
            height,
            borderRadius: height,
            backgroundColor: palette.copper,
          },
          thumbStyle,
        ]}
      />
    </View>
  );
});

export interface MachinedSkeletonWellProps {
  readonly height?: number;
  readonly radius?: number;
  readonly style?: StyleProp<ViewStyle>;
  readonly children?: React.ReactNode;
}

export const MachinedSkeletonWell = React.memo(function MachinedSkeletonWell({
  height = 120,
  radius = 16,
  style,
  children,
}: MachinedSkeletonWellProps): React.ReactElement {
  const { palette } = useTheme();
  const pulse = useSharedValue(0.55);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(0.92, {
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          reduceMotion: ReduceMotion.System,
        }),
        withTiming(0.55, {
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          reduceMotion: ReduceMotion.System,
        })
      ),
      -1,
      false
    );
    return () => {
      cancelAnimation(pulse);
    };
  }, [pulse]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
  }));

  return (
    <Animated.View
      style={[
        styles.skeletonWell,
        {
          height,
          borderRadius: radius,
          backgroundColor: palette.well,
          borderColor: palette.border,
        },
        animStyle,
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
});

export interface HakiBootRevealProps {
  readonly ready: boolean;
  readonly children: React.ReactNode;
}

export function HakiBootReveal({
  ready,
  children,
}: HakiBootRevealProps): React.ReactElement {
  const { palette } = useTheme();
  const opacity = useSharedValue(ready ? 1 : 0);
  const scale = useSharedValue(ready ? 1 : 0.985);

  useEffect(() => {
    if (!ready) return;
    opacity.value = withTiming(1, {
      duration: 280,
      easing: Easing.out(Easing.cubic),
      reduceMotion: ReduceMotion.System,
    });
    scale.value = withTiming(1, {
      duration: 280,
      easing: Easing.out(Easing.cubic),
      reduceMotion: ReduceMotion.System,
    });
  }, [opacity, ready, scale]);

  const revealStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  if (!ready) {
    return (
      <View style={[styles.bootCanvas, { backgroundColor: palette.bg }]}>
        <HakiBrandMark size={52} />
        <View style={styles.bootSpacer} />
        <CalibratedProgressRail width={128} height={3} accessibilityLabel="Starting HAKI" />
      </View>
    );
  }

  return <Animated.View style={[styles.flexOne, revealStyle]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  fullWidth: {
    width: '100%',
  },
  railTrack: {
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    position: 'relative',
  },
  railThumb: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  skeletonWell: {
    width: '100%',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  bootCanvas: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bootSpacer: {
    height: 16,
  },
});
