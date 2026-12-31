import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { complete, remove, snooze } from '../app/actions';
import { Icon, type IconName } from '../components/Icon';
import { PressableScale } from '../components/PressableScale';
import { SheetPage } from '../components/SheetPage';
import { SnoozeTiles } from '../components/SnoozeTiles';
import { Txt } from '../components/Txt';
import { formatDayAndTime } from '../domain/dates';
import { effectiveAt, isCompleted, isOverdue } from '../domain/reminders';
import type { Reminder } from '../domain/types';
import { useStrings } from '../i18n/useStrings';
import { dismiss } from '../navigation/ref';
import type { RootParams } from '../navigation/types';
import { store } from '../store/store';
import { radius, useTheme } from '../theme/theme';

/**
 * Hızlı işlemler: satıra uzun basınca açılır. iOS'ta formSheet olarak sunulur;
 * cam zemin ve kapatma hareketi sistemden gelir.
 */
export function ActionsScreen() {
  const t = useTheme();
  const s = useStrings().actions;
  const navigation = useNavigation();
  const { id } = useRoute<RouteProp<RootParams, 'Actions'>>().params;
  // Açıldığı andaki hali: eylemden sonra kapanırken içerik değişmesin.
  const [r] = useState<Reminder | null>(() => store.get(id) ?? null);

  if (!r) {
    return (
      <SheetPage title={s.notFound}>
        <View />
      </SheetPage>
    );
  }

  const done = isCompleted(r);
  const row = (icon: IconName, label: string, onPress: () => void) => (
    <PressableScale onPress={onPress} pressedScale={0.98} style={styles.action}>
      <Icon name={icon} size={21} color={t.text} />
      <Txt variant="body" style={styles.actionLabel}>
        {label}
      </Txt>
    </PressableScale>
  );
  const divider = (
    <View style={[styles.divider, { backgroundColor: t.hairline }]} />
  );

  return (
    <SheetPage
      title={r.title}
      subtitle={
        done ? s.completed : formatDayAndTime(effectiveAt(r), Date.now())
      }
    >
      {/* Erteleme yalnızca vakti gelmiş hatırlatıcıda sunulur. */}
      {isOverdue(r, Date.now()) && (
        <SnoozeTiles
          onPick={option => {
            dismiss();
            snooze(r, option);
          }}
        />
      )}
      <View style={[styles.card, { backgroundColor: t.surface }]}>
        {!done && (
          <>
            {row('check', s.done, () => {
              dismiss();
              complete(r);
            })}
            {divider}
          </>
        )}
        {row('note', s.edit, () => {
          // Önce sayfa kapanır, sonra düzenleyici açılır: iOS aynı anda bir
          // pencereyi kapatıp diğerini açamaz.
          dismiss();
          setTimeout(() => navigation.navigate('Editor', { id: r.id }), 420);
        })}
        {divider}
        {row('trash', s.delete, () => {
          dismiss();
          remove(r);
        })}
      </View>
    </SheetPage>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, overflow: 'hidden' },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 54,
  },
  actionLabel: { marginLeft: 14 },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 51 },
});
