import React from 'react';
import { StyleSheet, View } from 'react-native';

import type { SnoozeOption } from '../domain/types';
import { useStrings } from '../i18n/useStrings';
import { radius, useTheme } from '../theme/theme';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { Txt } from './Txt';

const OPTIONS: Array<{ option: SnoozeOption; icon: IconName }> = [
  { option: '10m', icon: 'clock' },
  { option: '1h', icon: 'clock' },
  { option: 'tomorrow', icon: 'sunrise' },
];

/** Ertele kutucukları: 10 dk, 1 saat, yarın. */
export function SnoozeTiles({
  onPick,
}: {
  onPick: (option: SnoozeOption) => void;
}) {
  const t = useTheme();
  const s = useStrings().snooze;
  return (
    <View style={styles.tiles}>
      {OPTIONS.map(({ option, icon }) => (
        <PressableScale
          key={option}
          onPress={() => onPick(option)}
          accessibilityLabel={s.a11y(s[option])}
          style={[styles.tile, { backgroundColor: t.surface }]}
        >
          <Icon name={icon} size={20} color={t.accent} />
          <Txt variant="bodyStrong" style={styles.label}>
            {s[option]}
          </Txt>
          <Txt variant="footnote" tone="tertiary">
            {option === 'tomorrow' ? '09:00' : s.later}
          </Txt>
        </PressableScale>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', gap: 10 },
  tile: {
    flex: 1,
    borderRadius: radius.lg,
    paddingVertical: 16,
    paddingHorizontal: 14,
    alignItems: 'flex-start',
  },
  label: { marginTop: 12 },
});
