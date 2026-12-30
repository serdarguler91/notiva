import React, { useEffect, useMemo, useRef } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { useStrings } from '../i18n/useStrings';
import { haptics } from '../services/haptics';
import { radius, useTheme } from '../theme/theme';
import { Txt } from './Txt';

const ITEM = 40;
const VISIBLE = 5;
const PAD = (ITEM * (VISIBLE - 1)) / 2;
const isWeb = Platform.OS === 'web';

// Web'de kaydırma, CSS scroll-snap ile satırlara oturur.
const webSnapContainer = isWeb
  ? ({ scrollSnapType: 'y mandatory' } as object)
  : null;
const webSnapItem = isWeb ? ({ scrollSnapAlign: 'center' } as object) : null;

const two = (n: number) => (n < 10 ? `0${n}` : `${n}`);

interface WheelProps {
  count: number;
  value: number;
  onChange: (value: number) => void;
  label: string;
}

function Wheel({ count, value, onChange, label }: WheelProps) {
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  /** Tekerleğin şu an gösterdiği değer; dışarıdan gelen değişikliği ayırt etmek için. */
  const shown = useRef(value);
  const items = useMemo(
    () => Array.from({ length: count }, (_, i) => i),
    [count],
  );

  useEffect(() => {
    // Web'de contentOffset uygulanmaz; ilk konumu elle ver.
    const id = setTimeout(
      () => ref.current?.scrollTo({ y: shown.current * ITEM, animated: false }),
      0,
    );
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (value !== shown.current) {
      shown.current = value;
      ref.current?.scrollTo({ y: value * ITEM, animated: true });
    }
  }, [value]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.min(
      count - 1,
      Math.max(0, Math.round(e.nativeEvent.contentOffset.y / ITEM)),
    );
    if (index !== shown.current) {
      shown.current = index;
      haptics.selection();
      onChange(index);
    }
  };

  return (
    <ScrollView
      ref={ref}
      style={[styles.wheel, webSnapContainer]}
      contentContainerStyle={styles.wheelContent}
      contentOffset={{ x: 0, y: value * ITEM }}
      showsVerticalScrollIndicator={false}
      snapToInterval={ITEM}
      decelerationRate="fast"
      scrollEventThrottle={16}
      nestedScrollEnabled
      onScroll={onScroll}
      accessibilityLabel={label}
    >
      {items.map(i => (
        <Pressable
          key={i}
          style={[styles.item, webSnapItem]}
          onPress={() => ref.current?.scrollTo({ y: i * ITEM, animated: true })}
        >
          <Txt
            tabular
            variant="title"
            tone={i === value ? 'primary' : 'tertiary'}
            style={i === value ? styles.selected : styles.idle}
          >
            {two(i)}
          </Txt>
        </Pressable>
      ))}
    </ScrollView>
  );
}

interface Props {
  hours: number;
  minutes: number;
  onChange: (hours: number, minutes: number) => void;
}

/** Saat ve dakika için iki kaydırmalı tekerlek. */
export function TimeWheel({ hours, minutes, onChange }: Props) {
  const t = useTheme();
  const s = useStrings();
  return (
    <View style={styles.root}>
      <View
        style={[styles.band, { backgroundColor: t.sunken }]}
        pointerEvents="none"
      />
      <Wheel
        count={24}
        value={hours}
        onChange={h => onChange(h, minutes)}
        label={s.picker.hour}
      />
      <Txt variant="title" tone="secondary" style={styles.colon}>
        :
      </Txt>
      <Wheel
        count={60}
        value={minutes}
        onChange={m => onChange(hours, m)}
        label={s.picker.minute}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: ITEM * VISIBLE,
    marginBottom: 12,
  },
  band: {
    position: 'absolute',
    left: 20,
    right: 20,
    top: PAD,
    height: ITEM,
    borderRadius: radius.sm,
  },
  wheel: { height: ITEM * VISIBLE, width: 84, flexGrow: 0 },
  wheelContent: { paddingVertical: PAD },
  item: { height: ITEM, alignItems: 'center', justifyContent: 'center' },
  selected: { fontSize: 23 },
  idle: { fontSize: 20, fontWeight: '500' },
  colon: { width: 16, textAlign: 'center', marginBottom: 3 },
});
