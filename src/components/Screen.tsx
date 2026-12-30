import { isLiquidGlassSupported } from '@callstack/liquid-glass';
import { useHeaderHeight } from '@react-navigation/elements';
import { useNavigation } from '@react-navigation/native';
import type {
  NativeStackHeaderItem,
  NativeStackNavigationOptions,
} from '@react-navigation/native-stack';
import React, { useLayoutEffect, useState } from 'react';
import { Animated, StyleSheet, View, useAnimatedValue } from 'react-native';

import { useStrings } from '../i18n/useStrings';
import { haptics } from '../services/haptics';
import { useTheme } from '../theme/theme';
import { FAB_CLEARANCE } from './Fab';
import type { HeaderAction, ScreenProps } from './screenTypes';
import { ScrollLockContext } from './scrollLock';

/**
 * Ekran iskeleti. Başlık iOS'un kendi gezinme çubuğudur: cam düğmeler, arama
 * alanı (UISearchController) ve geri hareketi sistemden gelir.
 * Web karşılığı Screen.web.tsx'tedir.
 */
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
  const barHeight = useHeaderHeight();
  // İlk kaydırmaya kadar "en üstte" sayılır.
  const scrollY = useAnimatedValue(-1000);
  // Bir satır yana kaydırılırken dikey kaydırma durur.
  const [locked, setLocked] = useState(false);

  useLayoutEffect(() => {
    const item = (a: HeaderAction): NativeStackHeaderItem => ({
      type: 'button',
      label: a.label,
      accessibilityLabel: a.label,
      icon: { type: 'sfSymbol', name: a.symbol },
      variant: a.prominent ? 'prominent' : 'plain',
      tintColor: a.prominent ? t.accent : t.text,
      disabled: a.disabled,
      // iOS 26+: düğmenin cam zemini gizlenir, yalnızca ikon kalır.
      hidesSharedBackground: a.bare,
      onPress: () => {
        haptics.light();
        a.onPress();
      },
    });
    const options: NativeStackNavigationOptions = {
      title,
      unstable_headerLeftItems: left
        ? () => [item(left)]
        : leading
        ? () => [
            { type: 'custom', element: leading, hidesSharedBackground: true },
          ]
        : undefined,
      unstable_headerRightItems: right?.length
        ? () => right.map(item)
        : undefined,
      headerSearchBarOptions: search
        ? {
            placeholder: search.placeholder,
            placement: 'stacked',
            hideWhenScrolling: false,
            hideNavigationBar: false,
            obscureBackground: false,
            autoCapitalize: 'none',
            cancelButtonText: s.common.cancel,
            tintColor: t.accent,
            onChangeText: e => search.onChange(e.nativeEvent.text),
            onCancelButtonPress: () => search.onChange(''),
          }
        : undefined,
    };
    navigation.setOptions(options);
  });

  return (
    <View style={[styles.flex, { backgroundColor: t.bg }]}>
      <Animated.ScrollView
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true },
        )}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="automatic"
        // automaticallyAdjustKeyboardInsets bilerek yok: klavye açılınca RN
        // kaydırmayı [0, …] aralığına sıkıştırır; saydam çubuğun altında
        // duran içerik (konum eksi) çubuk boyu kadar yukarı zıplar.
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        scrollEnabled={!locked}
        contentContainerStyle={[styles.content, inTab && styles.inTab]}
      >
        <ScrollLockContext.Provider value={setLocked}>
          {children}
        </ScrollLockContext.Provider>
      </Animated.ScrollView>
      {isLiquidGlassSupported && barHeight > 0 ? (
        // ScrollView'dan sonra gelmeli: iOS, ekranın ana kaydırmasını ilk alt
        // görünümde arar. İçerik çubuğun altına girerken belirir.
        <Animated.View
          pointerEvents="none"
          style={[
            styles.bar,
            {
              height: barHeight,
              backgroundColor: t.bg,
              borderBottomColor: t.hairline,
              opacity: scrollY.interpolate({
                inputRange: [-barHeight, -barHeight + 10],
                outputRange: [0, 1],
                extrapolate: 'clamp',
              }),
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingTop: 8, paddingBottom: 32 },
  // Son satır sağ alttaki düğmenin altında kalmasın.
  inTab: { paddingBottom: 32 + FAB_CLEARANCE },
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
