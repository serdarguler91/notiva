import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { haptics } from '../services/haptics';
import { NATIVE_DRIVER, useTheme } from '../theme/theme';
import { Glass } from './Glass';
import { CalendarDayIcon, Icon, type IconName } from './Icon';
import { Txt } from './Txt';

export interface Tab<K extends string> {
  key: K;
  label: string;
  icon: IconName;
  /** Verilirse ikon yerine içinde bu gün yazan takvim çizilir */
  day?: number;
  badge?: number;
}

interface Props<K extends string> {
  tabs: Tab<K>[];
  value: K;
  onChange: (key: K) => void;
}

export const TAB_BAR_HEIGHT = 64;
const PAD = 5;

/**
 * Altta yüzen cam sekme çubuğu (iOS 26+ sekme çubuğu düzeni): içerik
 * çubuğun altından akar, seçili sekmenin arkasında kayan bir vurgu durur.
 */
export function TabBar<K extends string>({ tabs, value, onChange }: Props<K>) {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  const index = Math.max(
    0,
    tabs.findIndex(tab => tab.key === value),
  );
  const x = useRef(new Animated.Value(index)).current;
  const itemWidth = width > 0 ? width / tabs.length : 0;

  useEffect(() => {
    Animated.spring(x, {
      toValue: index,
      useNativeDriver: NATIVE_DRIVER,
      speed: 18,
      bounciness: 7,
    }).start();
  }, [index, x]);

  return (
    <Glass style={styles.bar}>
      <View
        style={styles.inner}
        onLayout={e => setWidth(e.nativeEvent.layout.width)}
        accessibilityRole="tablist"
      >
        {itemWidth > 0 && (
          <Animated.View
            style={[
              styles.thumb,
              {
                width: itemWidth,
                backgroundColor: t.dark
                  ? 'rgba(255,255,255,0.11)'
                  : 'rgba(23,21,15,0.07)',
                transform: [{ translateX: Animated.multiply(x, itemWidth) }],
              },
            ]}
          />
        )}
        {tabs.map(tab => {
          const active = tab.key === value;
          return (
            <Pressable
              key={tab.key}
              style={styles.item}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={tab.label}
              onPress={() => {
                if (!active) {
                  haptics.selection();
                  onChange(tab.key);
                }
              }}
            >
              <View>
                {tab.day ? (
                  <CalendarDayIcon
                    day={tab.day}
                    size={26}
                    color={active ? t.accent : t.textSecondary}
                    strokeWidth={active ? 2.1 : 1.8}
                  />
                ) : (
                  <Icon
                    name={tab.icon}
                    size={23}
                    color={active ? t.accent : t.textSecondary}
                    strokeWidth={active ? 2.1 : 1.8}
                  />
                )}
                {!!tab.badge && (
                  <View style={[styles.badge, { backgroundColor: t.accent }]}>
                    <Txt
                      tabular
                      style={[styles.badgeText, { color: t.onAccent }]}
                    >
                      {tab.badge > 99 ? '99+' : tab.badge}
                    </Txt>
                  </View>
                )}
              </View>
              <Txt
                style={[
                  styles.label,
                  { color: active ? t.accent : t.textSecondary },
                ]}
              >
                {tab.label}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </Glass>
  );
}

const styles = StyleSheet.create({
  bar: {
    flex: 1,
    height: TAB_BAR_HEIGHT,
    borderRadius: TAB_BAR_HEIGHT / 2,
    padding: PAD,
  },
  inner: { flex: 1, flexDirection: 'row' },
  thumb: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: (TAB_BAR_HEIGHT - PAD * 2) / 2,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  label: {
    marginTop: 3,
    fontSize: 10.5,
    lineHeight: 13,
    fontWeight: '600',
    letterSpacing: 0,
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -11,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 10.5,
    lineHeight: 13,
    fontWeight: '700',
    letterSpacing: 0,
  },
});
