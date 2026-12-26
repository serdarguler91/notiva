import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { NATIVE_DRIVER, useTheme } from '../theme/theme';
import { Icon } from './Icon';

interface Props {
  checked: boolean;
  onPress: () => void;
  /** Geciken işlerde halka vurgu renginde olur */
  emphasized?: boolean;
  label: string;
}

const SIZE = 26;

export function Checkbox({ checked, onPress, emphasized, label }: Props) {
  const t = useTheme();
  const fill = useRef(new Animated.Value(checked ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(fill, {
      toValue: checked ? 1 : 0,
      useNativeDriver: NATIVE_DRIVER,
      speed: 22,
      bounciness: checked ? 12 : 0,
    }).start();
  }, [checked, fill]);

  return (
    <Pressable
      onPress={onPress}
      hitSlop={12}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      style={styles.hit}
    >
      <View
        style={[
          styles.ring,
          {
            borderColor: emphasized ? t.accent : t.textTertiary,
            opacity: emphasized ? 1 : 0.75,
          },
        ]}
      />
      <Animated.View
        style={[
          styles.fill,
          {
            backgroundColor: t.accent,
            opacity: fill,
            transform: [
              {
                scale: fill.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.4, 1],
                }),
              },
            ],
          },
        ]}
      >
        <Icon name="check" size={16} color={t.onAccent} strokeWidth={2.6} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 1.75,
  },
  fill: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
