import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';

import { formatDayAndTime, formatTime, isSameDay } from '../domain/dates';
import { effectiveAt, isCompleted, isOverdue } from '../domain/reminders';
import type { Reminder, SnoozeOption } from '../domain/types';
import { useStrings } from '../i18n/useStrings';
import { useAttachmentUri } from '../services/attachments';
import { haptics } from '../services/haptics';
import { NATIVE_DRIVER, useTheme } from '../theme/theme';
import { Checkbox } from './Checkbox';
import { Icon } from './Icon';
import { Select } from './Select';
import type { SelectOption } from './selectTypes';
import { Txt } from './Txt';

interface Props {
  reminder: Reminder;
  now: number;
  /** Grup başlığı günü zaten söylüyorsa yalnızca saat gösterilir */
  timeOnly?: boolean;
  divider?: boolean;
  onOpen: (r: Reminder) => void;
  onToggle: (r: Reminder) => void;
  onActions: (r: Reminder) => void;
  onSnooze: (r: Reminder, option: SnoozeOption) => void;
  onViewImage: (path: string) => void;
}

function Thumbnail({ path, onPress }: { path: string; onPress: () => void }) {
  const t = useTheme();
  const s = useStrings();
  const uri = useAttachmentUri(path);
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityLabel={s.row.enlargeImage}
      style={[styles.thumb, { backgroundColor: t.sunken }]}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      ) : (
        <Icon name="image" size={18} color={t.textTertiary} />
      )}
    </Pressable>
  );
}

export function ReminderRow({
  reminder,
  now,
  timeOnly,
  divider,
  onOpen,
  onToggle,
  onActions,
  onSnooze,
  onViewImage,
}: Props) {
  const t = useTheme();
  const s = useStrings();
  const snoozeMenu: SelectOption<SnoozeOption>[] = [
    { key: '10m', label: s.snooze.in10m },
    { key: '1h', label: s.snooze.in1h },
    { key: 'tomorrow', label: s.snooze.tomorrowAt('09:00') },
  ];
  const done = isCompleted(reminder);
  const overdue = isOverdue(reminder, now);
  const when = effectiveAt(reminder);
  const snoozed = reminder.snoozedUntil !== null && !done;

  // Tamamlarken önce işaret dolar, sonra satır solarak listeden ayrılır.
  const [leaving, setLeaving] = useState(false);
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setLeaving(false);
    opacity.setValue(1);
  }, [reminder.updatedAt, opacity]);

  const toggle = () => {
    if (leaving) {
      return;
    }
    if (done) {
      haptics.light();
      onToggle(reminder);
      return;
    }
    haptics.success();
    setLeaving(true);
    Animated.timing(opacity, {
      toValue: 0,
      duration: 240,
      delay: 320,
      easing: Easing.out(Easing.quad),
      useNativeDriver: NATIVE_DRIVER,
    }).start(() => onToggle(reminder));
  };

  let timeLabel: string;
  if (done) {
    timeLabel = s.row.completed(
      formatDayAndTime(reminder.completedAt as number, now),
    );
  } else if (timeOnly && (isSameDay(when, now) || !overdue)) {
    timeLabel = formatTime(when);
  } else {
    timeLabel = formatDayAndTime(when, now);
  }

  const checked = done || leaving;
  const [pressed, setPressed] = useState(false);

  // İşaret kutusu, gövde ve ertele düğmesi kardeş öğelerdir (iç içe düğme yok).
  return (
    <Animated.View style={{ opacity }}>
      <View style={[styles.row, pressed && { backgroundColor: t.hairline }]}>
        <View style={styles.check}>
          <Checkbox
            checked={checked}
            emphasized={overdue}
            onPress={toggle}
            label={done ? s.row.markUndone : s.row.markDone}
          />
        </View>

        <Pressable
          onPress={() => {
            haptics.light();
            onOpen(reminder);
          }}
          onLongPress={() => {
            haptics.medium();
            onActions(reminder);
          }}
          onPressIn={() => setPressed(true)}
          onPressOut={() => setPressed(false)}
          delayLongPress={320}
          accessibilityRole="button"
          accessibilityLabel={`${reminder.title}, ${timeLabel}`}
          style={styles.main}
        >
          <View style={styles.body}>
            <Txt
              variant="headline"
              numberOfLines={2}
              tone={checked ? 'tertiary' : 'primary'}
              style={checked && styles.struck}
            >
              {reminder.title}
            </Txt>

            <View style={styles.meta}>
              <Txt
                variant="footnote"
                tabular
                tone={overdue ? 'accent' : 'secondary'}
                style={overdue && styles.bold}
              >
                {overdue ? s.row.overdue(timeLabel) : timeLabel}
              </Txt>
              {snoozed && !overdue && (
                <>
                  <View
                    style={[styles.dot, { backgroundColor: t.textTertiary }]}
                  />
                  <Txt variant="footnote" tone="secondary">
                    {s.row.snoozed}
                  </Txt>
                </>
              )}
              {reminder.repeat !== 'none' && (
                <>
                  <View
                    style={[styles.dot, { backgroundColor: t.textTertiary }]}
                  />
                  <Icon
                    name="repeat"
                    size={13}
                    color={t.textSecondary}
                    strokeWidth={2}
                  />
                  <Txt
                    variant="footnote"
                    tone="secondary"
                    style={styles.repeat}
                  >
                    {s.repeat[reminder.repeat]}
                  </Txt>
                </>
              )}
            </View>

            {!!reminder.note && (
              <Txt
                variant="footnote"
                tone="tertiary"
                numberOfLines={1}
                style={styles.note}
              >
                {reminder.note}
              </Txt>
            )}
          </View>

          {reminder.image && (
            <Thumbnail
              path={reminder.image}
              onPress={() => {
                haptics.light();
                onViewImage(reminder.image as string);
              }}
            />
          )}
        </Pressable>

        {overdue && (
          <Select<SnoozeOption>
            title={s.snooze.title}
            label={s.snooze.title}
            options={snoozeMenu}
            onChange={option => onSnooze(reminder, option)}
            style={styles.snoozeHost}
          >
            <View style={[styles.snooze, { backgroundColor: t.accentSoft }]}>
              <Icon name="clock" size={18} color={t.accent} />
            </View>
          </Select>
        )}
      </View>
      {divider && (
        <View style={[styles.divider, { backgroundColor: t.hairline }]} />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  check: { alignSelf: 'flex-start', marginTop: 15, marginRight: 14 },
  main: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
  },
  body: { flex: 1, minWidth: 0 },
  struck: { textDecorationLine: 'line-through' },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 3,
  },
  bold: { fontWeight: '600' },
  dot: { width: 3, height: 3, borderRadius: 2, marginHorizontal: 7 },
  repeat: { marginLeft: 4 },
  note: { marginTop: 3 },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: 13,
    marginLeft: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  snoozeHost: { marginLeft: 10 },
  snooze: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 56 },
});
