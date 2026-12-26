import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { NATIVE_DRIVER, useTheme } from '../theme/theme';
import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

interface Props {
  icon: IconName;
  title: string;
  subtitle: string;
}

/** Boş liste: iç içe halkalar içinde bir ikon ve iki satır metin. */
export function EmptyState({ icon, title, subtitle }: Props) {
  const t = useTheme();
  const enter = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [enter]);

  return (
    <Animated.View
      style={[
        styles.root,
        {
          opacity: enter,
          transform: [
            {
              translateY: enter.interpolate({
                inputRange: [0, 1],
                outputRange: [10, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View style={[styles.outer, { borderColor: t.hairline }]}>
        <View style={[styles.middle, { borderColor: t.hairline }]}>
          <View style={[styles.inner, { backgroundColor: t.accentSoft }]}>
            <Icon name={icon} size={26} color={t.accent} />
          </View>
        </View>
      </View>
      <Txt variant="title" style={styles.title}>
        {title}
      </Txt>
      <Txt variant="body" tone="secondary" style={styles.subtitle}>
        {subtitle}
      </Txt>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', paddingHorizontal: 40, paddingTop: 44 },
  outer: {
    width: 148,
    height: 148,
    borderRadius: 74,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  middle: {
    width: 108,
    height: 108,
    borderRadius: 54,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { marginTop: 26, textAlign: 'center' },
  subtitle: { marginTop: 8, textAlign: 'center', maxWidth: 280 },
});
