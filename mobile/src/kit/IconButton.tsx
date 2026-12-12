/**
 * HAKI IconButton — Accessible >= 48dp Effective Touch-Target Icon Control with GPU Spring Physics
 *
 * Guarantees:
 * - Required `accessibilityLabel` + `accessibilityRole="button"`.
 * - Auto-computes `hitSlop` so effective touch area is always >= 48×48dp even for
 *   36×36dp compact visual buttons.
 * - GPU-only spring compression (`scale: 0.92`, `translateY: 1`) with immediate
 *   `cancelAnimation` on rapid re-taps (honors ReduceMotion).
 * - Routes feedback strictly through `tactile`.
 */

import React, { useCallback } from 'react';
import {
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SPRING_PRESETS } from '../motion/tokens';
import { tactile } from '../native/tactile';
import { useTheme } from '../theme';

export interface IconButtonProps {
  readonly icon: React.ReactNode;
  readonly accessibilityLabel: string;
  readonly accessibilityHint?: string;
  readonly onPress?: () => void;
  readonly size?: number;
  readonly radius?: number;
  readonly variant?: 'surface' | 'well' | 'ghost' | 'accent' | 'danger';
  readonly selected?: boolean;
  readonly disabled?: boolean;
  readonly silent?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

const MIN_TOUCH_TARGET_DP = 48;

export function IconButton({
  icon,
  accessibilityLabel,
  accessibilityHint,
  onPress,
  size = 38,
  radius,
  variant = 'surface',
  selected = false,
  disabled = false,
  silent = false,
  style,
  testID,
}: IconButtonProps): React.ReactElement {
  const { palette } = useTheme();
  const pressSV = useSharedValue(0);
  const pad = Math.max(0, Math.ceil((MIN_TOUCH_TARGET_DP - size) / 2));
  const resolvedRadius = radius ?? Math.round(size / 2);

  let backgroundColor: string = palette.surface;
  let borderColor: string = palette.border;
  let borderWidth = 1;

  if (variant === 'well') {
    backgroundColor = palette.well;
    borderColor = palette.border;
  } else if (variant === 'ghost') {
    backgroundColor = 'transparent';
    borderColor = 'transparent';
    borderWidth = 0;
  } else if (variant === 'accent' || selected) {
    backgroundColor = palette.accentSoft;
    borderColor = palette.accentBorder;
  } else if (variant === 'danger') {
    backgroundColor = palette.dangerSoft;
    borderColor = palette.danger;
  }

  const handlePressIn = useCallback(() => {
    if (disabled) return;
    cancelAnimation(pressSV);
    pressSV.value = withSpring(1, SPRING_PRESETS.pressDown);
  }, [disabled, pressSV]);

  const handlePressOut = useCallback(() => {
    if (disabled) return;
    cancelAnimation(pressSV);
    pressSV.value = withSpring(0, SPRING_PRESETS.pressReleaseQuick);
  }, [disabled, pressSV]);

  const handlePress = useCallback(() => {
    if (disabled) return;
    if (!silent) {
      tactile.navTap();
    }
    onPress?.();
  }, [disabled, onPress, silent]);

  const animatedStyle = useAnimatedStyle(() => {
    const p = pressSV.value;
    return {
      transform: [{ scale: 1 - p * 0.08 }, { translateY: p * 1 }],
    };
  });

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      disabled={disabled}
      hitSlop={pad > 0 ? pad : undefined}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled, selected }}
      testID={testID}
      style={style}
    >
      <Animated.View
        style={[
          styles.base,
          {
            width: size,
            height: size,
            borderRadius: resolvedRadius,
            backgroundColor,
            borderColor,
            borderWidth,
            opacity: disabled ? 0.38 : 1,
          },
          animatedStyle,
        ]}
      >
        {icon}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
