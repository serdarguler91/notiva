import React, { useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatDayAndTime } from '../domain/dates';
import { effectiveAt, isCompleted } from '../domain/reminders';
import {
  SNOOZE_LABELS,
  type Reminder,
  type SnoozeOption,
} from '../domain/types';
import { radius, useTheme } from '../theme/theme';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { Sheet } from './Sheet';
import { Txt } from './Txt';

interface Props {
  reminder: Reminder | null;
  now: number;
  onClose: () => void;
  onComplete: (r: Reminder) => void;
  onSnooze: (r: Reminder, option: SnoozeOption) => void;
  onEdit: (r: Reminder) => void;
  onDelete: (r: Reminder) => void;
}

export const SNOOZE_OPTIONS: Array<{
  option: SnoozeOption;
  icon: IconName;
  hint: string;
}> = [
  { option: '10m', icon: 'clock', hint: 'sonra' },
  { option: '1h', icon: 'clock', hint: 'sonra' },
  { option: 'tomorrow', icon: 'sunrise', hint: '09:00' },
];

/** Ertele kutucukları; düzenleyicide de kullanılır. */
export function SnoozeTiles({
  onPick,
}: {
  onPick: (option: SnoozeOption) => void;
}) {
  const t = useTheme();
  return (
    <View style={styles.tiles}>
      {SNOOZE_OPTIONS.map(({ option, icon, hint }) => (
        <PressableScale
          key={option}
          onPress={() => onPick(option)}
          accessibilityLabel={`${SNOOZE_LABELS[option]} ertele`}
          style={[styles.tile, { backgroundColor: t.surface }]}
        >
          <Icon name={icon} size={20} color={t.accent} />
          <Txt variant="bodyStrong" style={styles.tileLabel}>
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

/** Satıra uzun basınca ya da ertele düğmesiyle açılan hızlı işlemler. */
export function ActionsSheet({
  reminder,
  now,
  onClose,
  onComplete,
  onSnooze,
  onEdit,
  onDelete,
}: Props) {
  const t = useTheme();
  // Kapanış animasyonu sırasında içerik kaybolmasın.
  const last = useRef<Reminder | null>(reminder);
  if (reminder) {
    last.current = reminder;
  }
  const r = last.current;

  const row = (icon: IconName, label: string, onPress: () => void) => (
    <PressableScale onPress={onPress} pressedScale={0.98} style={styles.action}>
      <Icon name={icon} size={21} color={t.text} />
      <Txt variant="body" style={styles.actionLabel}>
        {label}
      </Txt>
    </PressableScale>
  );

  return (
    <Sheet visible={!!reminder} onClose={onClose}>
      {r && (
        <View style={styles.content}>
          <Txt variant="title" numberOfLines={2}>
            {r.title}
          </Txt>
          <Txt variant="footnote" tone="secondary" tabular style={styles.when}>
            {isCompleted(r)
              ? 'Tamamlandı'
              : formatDayAndTime(effectiveAt(r), now)}
          </Txt>

          {!isCompleted(r) && (
            <>
              <Txt variant="caption" tone="tertiary" style={styles.caption}>
                Ertele
              </Txt>
              <SnoozeTiles onPick={option => onSnooze(r, option)} />
            </>
          )}

          <View style={[styles.card, { backgroundColor: t.surface }]}>
            {!isCompleted(r) && (
              <>
                {row('check', 'Tamamlandı', () => onComplete(r))}
                <View
                  style={[styles.divider, { backgroundColor: t.hairline }]}
                />
              </>
            )}
            {row('note', 'Düzenle', () => onEdit(r))}
            <View style={[styles.divider, { backgroundColor: t.hairline }]} />
            {row('trash', 'Sil', () => onDelete(r))}
          </View>
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 18, paddingTop: 4, paddingBottom: 18 },
  when: { marginTop: 4 },
  caption: { marginTop: 22, marginBottom: 10, marginLeft: 4 },
  tiles: { flexDirection: 'row', gap: 10 },
  tile: {
    flex: 1,
    borderRadius: radius.lg,
    paddingVertical: 16,
    paddingHorizontal: 14,
    alignItems: 'flex-start',
  },
  tileLabel: { marginTop: 12 },
  card: { borderRadius: radius.lg, marginTop: 16, overflow: 'hidden' },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 54,
  },
  actionLabel: { marginLeft: 14 },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 51 },
});
