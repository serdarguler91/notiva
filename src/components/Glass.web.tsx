import React from 'react';
import { View } from 'react-native';

import { useTheme } from '../theme/theme';
import type { GlassProps } from './glassTypes';

/**
 * Tarayıcıda Liquid Glass taklidi: arka planı bulanıklaştıran yarı saydam
 * yüzey, ince ışık kenarı ve yumuşak gölge.
 */
export function Glass({ style, tint, children }: GlassProps) {
  const t = useTheme();
  const shadow = t.dark
    ? '0px 12px 32px rgba(0,0,0,0.55)'
    : '0px 12px 32px rgba(42,32,16,0.16)';
  const highlight = `inset 0px 1px 0px rgba(255,255,255,${
    tint ? 0.35 : t.dark ? 0.14 : 0.9
  })`;
  const web = {
    backgroundColor: tint ?? t.glass,
    backdropFilter: 'blur(24px) saturate(180%)',
    WebkitBackdropFilter: 'blur(24px) saturate(180%)',
    borderWidth: 1,
    borderColor: tint ? 'rgba(255,255,255,0.22)' : t.glassBorder,
    boxShadow: `${shadow}, ${highlight}`,
  } as object;
  return <View style={[style, web]}>{children}</View>;
}
