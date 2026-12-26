import {
  LiquidGlassView,
  isLiquidGlassSupported,
} from '@callstack/liquid-glass';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { elevation, useTheme } from '../theme/theme';
import type { GlassProps } from './glassTypes';

/**
 * Liquid Glass yüzeyi. iOS 26 ve sonrasında sistemin gerçek cam malzemesini
 * (UIGlassEffect) kullanır; daha eski sürümlerde yarı saydam bir yüzeye düşer.
 * Web karşılığı Glass.web.tsx'tedir.
 */
export function Glass({ style, tint, interactive, children }: GlassProps) {
  const t = useTheme();
  if (isLiquidGlassSupported) {
    return (
      <LiquidGlassView
        style={style}
        effect="regular"
        interactive={interactive}
        tintColor={tint}
        colorScheme={t.dark ? 'dark' : 'light'}
      >
        {children}
      </LiquidGlassView>
    );
  }
  return (
    <View
      style={[
        style,
        elevation(t, 2),
        styles.fallback,
        {
          backgroundColor: tint ?? (t.dark ? '#2B2926' : '#FFFFFF'),
          borderColor: t.hairline,
        },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { borderWidth: StyleSheet.hairlineWidth },
});
