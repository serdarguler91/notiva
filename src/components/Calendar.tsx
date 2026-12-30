import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { daysInMonth, startOfDay } from '../domain/dates';
import { useStrings } from '../i18n/useStrings';
import { haptics } from '../services/haptics';
import { useTheme } from '../theme/theme';
import { Icon } from './Icon';
import { Txt } from './Txt';

interface Props {
  /** Seçili gün (epoch ms) */
  value: number;
  now: number;
  onChange: (year: number, month: number, day: number) => void;
}

const CELL = 40;

/** Pazartesi ile başlayan ay takvimi. */
export function Calendar({ value, now, onChange }: Props) {
  const t = useTheme();
  const s = useStrings();
  const selected = new Date(value);
  const [view, setView] = useState({
    year: selected.getFullYear(),
    month: selected.getMonth(),
  });
  const today = startOfDay(now);
  const selectedDay = startOfDay(value);

  const weeks = useMemo(() => {
    const offset = (new Date(view.year, view.month, 1).getDay() + 6) % 7;
    const total = daysInMonth(view.year, view.month);
    const cells: Array<number | null> = [];
    for (let i = 0; i < offset; i += 1) {
      cells.push(null);
    }
    for (let d = 1; d <= total; d += 1) {
      cells.push(d);
    }
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }
    const rows: Array<Array<number | null>> = [];
    for (let i = 0; i < cells.length; i += 7) {
      rows.push(cells.slice(i, i + 7));
    }
    return rows;
  }, [view]);

  const shift = (delta: number) => {
    haptics.selection();
    setView(v => {
      const m = v.month + delta;
      return { year: v.year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 };
    });
  };

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Txt variant="headline">
          {s.months[view.month]}{' '}
          <Txt variant="headline" tone="tertiary">
            {view.year}
          </Txt>
        </Txt>
        <View style={styles.nav}>
          <Pressable
            onPress={() => shift(-1)}
            hitSlop={10}
            style={styles.navButton}
            accessibilityRole="button"
            accessibilityLabel={s.picker.previousMonth}
          >
            <Icon
              name="chevronLeft"
              size={22}
              color={t.accent}
              strokeWidth={2.2}
            />
          </Pressable>
          <Pressable
            onPress={() => shift(1)}
            hitSlop={10}
            style={styles.navButton}
            accessibilityRole="button"
            accessibilityLabel={s.picker.nextMonth}
          >
            <Icon
              name="chevronRight"
              size={22}
              color={t.accent}
              strokeWidth={2.2}
            />
          </Pressable>
        </View>
      </View>

      <View style={styles.row}>
        {s.weekdayInitials.map(d => (
          <View key={d} style={styles.cell}>
            <Txt variant="caption" tone="tertiary">
              {d}
            </Txt>
          </View>
        ))}
      </View>

      {weeks.map((week, wi) => (
        <View key={wi} style={styles.row}>
          {week.map((day, di) => {
            if (day === null) {
              return <View key={di} style={styles.cell} />;
            }
            const ts = new Date(view.year, view.month, day).getTime();
            const isSelected = ts === selectedDay;
            const isToday = ts === today;
            const isPast = ts < today;
            return (
              <Pressable
                key={di}
                style={styles.cell}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={s.date(day, s.months[view.month], null)}
                onPress={() => {
                  haptics.selection();
                  onChange(view.year, view.month, day);
                }}
              >
                <View
                  style={[
                    styles.day,
                    isSelected && {
                      backgroundColor: isToday ? t.accent : t.accentSoft,
                    },
                  ]}
                >
                  <Txt
                    variant="body"
                    tabular
                    tone={
                      isSelected
                        ? isToday
                          ? 'onAccent'
                          : 'accent'
                        : isToday
                        ? 'accent'
                        : isPast
                        ? 'tertiary'
                        : 'primary'
                    }
                    style={(isSelected || isToday) && styles.strong}
                  >
                    {day}
                  </Txt>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { paddingHorizontal: 12, paddingBottom: 12 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  nav: { flexDirection: 'row', gap: 6 },
  navButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row' },
  cell: {
    flex: 1,
    height: CELL + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: {
    width: CELL - 2,
    height: CELL - 2,
    borderRadius: (CELL - 2) / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  strong: { fontWeight: '700' },
});
