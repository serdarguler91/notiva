import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { useStrings } from '../i18n/useStrings';
import { radius, type, useTheme } from '../theme/theme';
import { FAB_CLEARANCE } from './Fab';
import { Glass } from './Glass';
import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import type { HeaderAction, ScreenProps } from './screenTypes';
import { ScrollLockContext } from './scrollLock';
import { Txt } from './Txt';

/** Tarayıcı önizlemesi: iOS gezinme çubuğunun (başlık, cam düğmeler, arama) JS karşılığı. */
export function Screen({
  title,
  left,
  leading,
  search,
  right,
  inTab,
  children,
}: ScreenProps) {
  const navigation = useNavigation();
  const t = useTheme();
  const s = useStrings();
  const [covered, setCovered] = useState(false);
  const [locked, setLocked] = useState(false);
  const { index } = navigation.getState() ?? { index: 0 };
  const back: HeaderAction | undefined =
    left ??
    (index > 0 && !inTab
      ? {
          label: s.common.back,
          icon: 'chevronLeft',
          symbol: 'xmark',
          onPress: () => navigation.goBack(),
        }
      : undefined);

  const button = (a: HeaderAction) => {
    const color = a.disabled
      ? t.textTertiary
      : a.prominent
      ? t.onAccent
      : t.text;
    return (
      <PressableScale
        key={a.label}
        onPress={a.onPress}
        disabled={a.disabled}
        accessibilityLabel={a.label}
        accessibilityState={{ disabled: !!a.disabled }}
      >
        {a.bare ? (
          <View style={styles.button}>
            <Icon name={a.icon} size={25} color={color} strokeWidth={1.9} />
          </View>
        ) : (
          <Glass
            style={styles.button}
            tint={a.prominent && !a.disabled ? t.accent : undefined}
          >
            <Icon name={a.icon} size={20} strokeWidth={2.2} color={color} />
          </Glass>
        )}
      </PressableScale>
    );
  };

  return (
    <View style={[styles.flex, { backgroundColor: t.bg }]}>
      <ScrollView
        style={styles.flex}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={32}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!locked}
        onScroll={e => setCovered(e.nativeEvent.contentOffset.y > 4)}
        contentContainerStyle={[styles.content, inTab && styles.inTab]}
      >
        {search ? (
          <View style={[styles.search, { backgroundColor: t.sunken }]}>
            <Icon name="search" size={19} color={t.textSecondary} />
            <TextInput
              value={search.value}
              onChangeText={search.onChange}
              placeholder={search.placeholder}
              placeholderTextColor={t.textTertiary}
              accessibilityLabel={search.label}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
              style={[type.body, styles.searchInput, { color: t.text }]}
            />
            {search.value ? (
              <Pressable
                onPress={() => search.onChange('')}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel={s.list.clearSearch}
                style={[styles.clear, { backgroundColor: t.textTertiary }]}
              >
                <Icon name="close" size={12} color={t.sunken} strokeWidth={3} />
              </Pressable>
            ) : null}
          </View>
        ) : null}
        <ScrollLockContext.Provider value={setLocked}>
          {children}
        </ScrollLockContext.Provider>
      </ScrollView>
      <View
        pointerEvents="box-none"
        style={[
          styles.bar,
          covered && { backgroundColor: t.bg, borderBottomColor: t.hairline },
        ]}
      >
        <View style={styles.side}>{back ? button(back) : leading}</View>
        <Txt
          variant="headline"
          accessibilityRole="header"
          numberOfLines={1}
          style={styles.title}
        >
          {title}
        </Txt>
        <View style={[styles.side, styles.right]}>{right?.map(button)}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingTop: 74, paddingBottom: 32 },
  // Sekme çubuğu + sağ alttaki düğme
  inTab: { paddingBottom: 124 + FAB_CLEARANCE },
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'transparent',
  },
  side: {
    width: 98,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
  },
  // iOS'taki gibi: ilk düğme en sağda.
  right: { flexDirection: 'row-reverse' },
  title: { flex: 1, textAlign: 'center' },
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    marginHorizontal: 16,
    marginBottom: 6,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    padding: 0,
    height: 44,
    lineHeight: undefined,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  clear: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
