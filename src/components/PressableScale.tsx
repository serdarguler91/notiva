import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { haptics } from '../services/haptics';
import { NATIVE_DRIVER } from '../theme/theme';

interface Props extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /** Basılıyken ölçek (varsayılan 0.96) */
  pressedScale?: number;
  haptic?: keyof typeof haptics | false;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Basınca yaylanarak hafifçe küçülen dokunma yüzeyi. */
export function PressableScale({
  style,
  pressedScale = 0.96,
  haptic = 'light',
  onPressIn,
  onPressOut,
  onPress,
  children,
  ...rest
}: Props) {
  const scale = useRef(new Animated.Value(1)).current;

  const to = (value: number) =>
    Animated.spring(scale, {
      toValue: value,
      useNativeDriver: NATIVE_DRIVER,
      speed: 40,
      bounciness: value === 1 ? 8 : 0,
    }).start();

  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      style={[style, { transform: [{ scale }] }]}
      onPressIn={e => {
        to(pressedScale);
        onPressIn?.(e);
      }}
      onPressOut={e => {
        to(1);
        onPressOut?.(e);
      }}
      onPress={(e: GestureResponderEvent) => {
        if (haptic) {
          haptics[haptic]();
        }
        onPress?.(e);
      }}
    >
      {children as React.ReactNode}
    </AnimatedPressable>
  );
}
