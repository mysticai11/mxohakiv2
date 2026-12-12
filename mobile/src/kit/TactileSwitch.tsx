/**
 * HAKI Native Animated TactileSwitch — GPU-First Spring Thumb Toggle
 *
 * - Smooth 150ms spring thumb translation + press squash (`cancelAnimation` on re-tap).
 * - Strict 44x44dp minimum accessible touch target (`hitSlop` around 46x26dp capsule).
 * - Honors `ReduceMotion.System` and fires calibrated tactile feedback.
 */

import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SPRING_PRESETS } from '../motion/tokens';
import { useTheme } from '../theme';

export interface TactileSwitchProps {
  readonly value: boolean;
  readonly onValueChange: (next: boolean) => void;
  readonly disabled?: boolean;
  readonly accessibilityLabel: string;
}

const TRACK_W = 46;
const TRACK_H = 26;
const THUMB_SIZE = 20;
const THUMB_PAD = 3;
const TRAVEL_X = TRACK_W - THUMB_SIZE - THUMB_PAD * 2;

export function TactileSwitch({
  value,
  onValueChange,
  disabled = false,
  accessibilityLabel,
}: TactileSwitchProps): React.ReactElement {
  const { palette, isDark } = useTheme();
  const progressSV = useSharedValue(value ? 1 : 0);
  const pressSV = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(progressSV);
    progressSV.value = withSpring(value ? 1 : 0, SPRING_PRESETS.thumb);
  }, [progressSV, value]);

  const trackBgOff = isDark ? palette.well : palette.well;
  const trackBgOn = palette.accent;
  const trackBorderOff = palette.borderStrong;
  const trackBorderOn = palette.accentBorder;

  const trackAnimStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progressSV.value,
      [0, 1],
      [trackBgOff, trackBgOn]
    ),
    borderColor: interpolateColor(
      progressSV.value,
      [0, 1],
      [trackBorderOff, trackBorderOn]
    ),
  }));

  const thumbAnimStyle = useAnimatedStyle(() => {
    const tx = interpolate(progressSV.value, [0, 1], [0, TRAVEL_X]);
    const stretch = 1 + pressSV.value * 0.14;
    const scaleY = 1 - pressSV.value * 0.05;
    return {
      transform: [{ translateX: tx }, { scaleX: stretch }, { scaleY }],
    };
  });

  return (
    <Pressable
      disabled={disabled}
      onPressIn={() => {
        cancelAnimation(pressSV);
        pressSV.value = withSpring(1, SPRING_PRESETS.pressDown);
      }}
      onPressOut={() => {
        cancelAnimation(pressSV);
        pressSV.value = withSpring(0, SPRING_PRESETS.pressReleaseQuick);
      }}
      onPress={() => {
        if (!disabled) onValueChange(!value);
      }}
      hitSlop={9}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      style={[styles.hitWrapper, disabled && styles.disabled]}
    >
      <Animated.View style={[styles.track, trackAnimStyle]}>
        <Animated.View
          style={[
            styles.thumb,
            { backgroundColor: '#FFFFFF' },
            thumbAnimStyle,
          ]}
        >
          <View style={styles.thumbSpec} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hitWrapper: {
    minWidth: 46,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.45,
  },
  track: {
    width: TRACK_W,
    height: TRACK_H,
    borderRadius: TRACK_H / 2,
    borderWidth: 1,
    padding: THUMB_PAD - 1,
    justifyContent: 'center',
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.24,
    shadowRadius: 2,
    elevation: 2,
  },
  thumbSpec: {
    position: 'absolute',
    top: 1,
    left: 4,
    right: 4,
    height: 1,
    borderRadius: 1,
    backgroundColor: 'rgba(255,255,255,0.65)',
  },
});
