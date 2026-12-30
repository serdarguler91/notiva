import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Reminder } from '../domain/types';
import { useStrings } from '../i18n/useStrings';
import { haptics } from '../services/haptics';
import { subscribeDue } from '../services/notifications';
import { store } from '../store/store';
import { NATIVE_DRIVER, radius, useTheme } from '../theme/theme';
import { Glass } from './Glass';
import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { Txt } from './Txt';

interface Props {
  onComplete: (r: Reminder) => void;
  onSnooze: (r: Reminder) => void;
}

/**
 * Uygulama açıkken vakti gelen hatırlatıcı için üstten inen uyarı.
 * iOS'ta bu işi sistem bildirimi yapar; bu bileşen yalnızca web'de tetiklenir.
 */
export function DueBanner({ onComplete, onSnooze }: Props) {
  const t = useTheme();
  const s = useStrings().notification;
  const insets = useSafeAreaInsets();
  const [reminder, setReminder] = useState<Reminder | null>(null);
  const anim = useRef(new Animated.Value(0)).current;

  const hide = () =>
    Animated.timing(anim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: NATIVE_DRIVER,
    }).start(({ finished }) => finished && setReminder(null));

  useEffect(
    () =>
      subscribeDue(id => {
        const r = store.get(id);
        if (r) {
          haptics.success();
          setReminder(r);
        }
      }),
    [],
  );

  useEffect(() => {
    if (!reminder) {
      return;
    }
    Animated.spring(anim, {
      toValue: 1,
      useNativeDriver: NATIVE_DRIVER,
      speed: 16,
      bounciness: 7,
    }).start();
    const id = setTimeout(hide, 15000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reminder]);

  if (!reminder) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.root,
        {
          top: insets.top + 10,
          // Saydamlık değil konum canlandırılır (cam malzeme için).
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [-(insets.top + 260), 0],
              }),
            },
          ],
        },
      ]}
    >
      <Glass style={styles.card}>
        <View style={styles.head}>
          <View style={[styles.badge, { backgroundColor: t.accentSoft }]}>
            <Icon name="bell" size={18} color={t.accent} />
          </View>
          <View style={styles.text}>
            <Txt variant="caption" tone="accent">
              {s.now}
            </Txt>
            <Txt variant="headline" numberOfLines={2}>
              {reminder.title}
            </Txt>
          </View>
        </View>
        <View style={styles.buttons}>
          <PressableScale
            style={[styles.button, { backgroundColor: t.hairline }]}
            onPress={() => {
              onSnooze(reminder);
              hide();
            }}
          >
            <Txt variant="callout" style={styles.strong}>
              {s.snooze10m}
            </Txt>
          </PressableScale>
          <PressableScale
            style={[styles.button, { backgroundColor: t.accent }]}
            onPress={() => {
              onComplete(reminder);
              hide();
            }}
          >
            <Txt variant="callout" tone="onAccent" style={styles.strong}>
              {s.done}
            </Txt>
          </PressableScale>
        </View>
      </Glass>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', left: 10, right: 10 },
  card: { borderRadius: radius.xl, padding: 16 },
  head: { flexDirection: 'row', alignItems: 'center' },
  badge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, marginLeft: 12 },
  buttons: { flexDirection: 'row', gap: 8, marginTop: 14 },
  button: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  strong: { fontWeight: '600' },
});
