import DateTimePicker from '@react-native-community/datetimepicker';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../theme/theme';
import type { DatePickerProps, TimePickerProps } from './pickerTypes';

/**
 * iOS'un kendi tarih ve saat seçicileri (UIDatePicker). Görünüm ve dil
 * sistemden gelir; yeni iOS sürümlerinin tasarımını kendiliğinden alır.
 * Web karşılıkları pickers.web.tsx'tedir.
 */
export function DatePicker({ value, onChange }: DatePickerProps) {
  const t = useTheme();
  return (
    <View style={styles.date}>
      <DateTimePicker
        value={new Date(value)}
        mode="date"
        display="inline"
        accentColor={t.accent}
        themeVariant={t.dark ? 'dark' : 'light'}
        onValueChange={(_event, d) =>
          onChange(d.getFullYear(), d.getMonth(), d.getDate())
        }
      />
    </View>
  );
}

export function TimePicker({ value, onChange }: TimePickerProps) {
  const t = useTheme();
  return (
    <View style={styles.time}>
      <DateTimePicker
        value={new Date(value)}
        mode="time"
        display="spinner"
        textColor={t.text}
        themeVariant={t.dark ? 'dark' : 'light'}
        onValueChange={(_event, d) => onChange(d.getHours(), d.getMinutes())}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  date: { paddingHorizontal: 8, paddingBottom: 8 },
  time: { alignItems: 'center', paddingBottom: 8 },
});
