import React from 'react';
import { Text, type TextProps } from 'react-native';

import { type, useTheme, type TypeVariant } from '../theme/theme';

type Tone = 'primary' | 'secondary' | 'tertiary' | 'accent' | 'onAccent';

interface Props extends TextProps {
  variant?: TypeVariant;
  tone?: Tone;
  /** Saat gibi hizalı rakamlar için */
  tabular?: boolean;
}

export function Txt({
  variant = 'body',
  tone = 'primary',
  tabular,
  style,
  ...rest
}: Props) {
  const t = useTheme();
  const color = {
    primary: t.text,
    secondary: t.textSecondary,
    tertiary: t.textTertiary,
    accent: t.accent,
    onAccent: t.onAccent,
  }[tone];
  return (
    <Text
      allowFontScaling
      maxFontSizeMultiplier={1.3}
      {...rest}
      style={[
        type[variant],
        { color },
        tabular && { fontVariant: ['tabular-nums'] },
        variant === 'caption' && { textTransform: 'uppercase' },
        style,
      ]}
    />
  );
}
