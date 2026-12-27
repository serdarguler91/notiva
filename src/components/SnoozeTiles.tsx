import React from 'react';
import { StyleSheet, View } from 'react-native';

import { SNOOZE_LABELS, type SnoozeOption } from '../domain/types';
import { radius, useTheme } from '../theme/theme';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { Txt } from './Txt';

const OPTIONS: Array<{ option: SnoozeOption; icon: IconName; hint: string }> = [
  { option: '10m', icon: 'clock', hint: 'sonra' },
  { option: '1h', icon: 'clock', hint: 'sonra' },
  { option: 'tomorrow', icon: 'sunrise', hint: '09:00' },
];

/** Ertele kutucukları: 10 dk, 1 saat, yarın. */
export function SnoozeTiles({
  onPick,
}: {
  onPick: (option: SnoozeOption) => void;
}) {
  const t = useTheme();
  return (
    <View style={styles.tiles}>
      {OPTIONS.map(({ option, icon, hint }) => (
        <PressableScale
          key={option}
          onPress={() => onPick(option)}
          accessibilityLabel={`${SNOOZE_LABELS[option]} ertele`}
          style={[styles.tile, { backgroundColor: t.surface }]}
        >
          <Icon name={icon} size={20} color={t.accent} />
          <Txt variant="bodyStrong" style={styles.label}>
            {SNOOZE_LABELS[option]}
          </Txt>
          <Txt variant="footnote" tone="tertiary">
            {hint}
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
