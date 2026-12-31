import { createNativeBottomTabNavigator } from '@react-navigation/bottom-tabs/unstable';
import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNow } from '../app/useNow';
import { FAB_GAP, Fab } from '../components/Fab';
import { useStrings } from '../i18n/useStrings';
import { useTheme } from '../theme/theme';
import { TABS } from './tabs.config';
import { TODAY_ICONS } from './todayIcons';
import type { TabParams } from './types';

const Tab = createNativeBottomTabNavigator<TabParams>();

/** iOS sekme çubuğunun, alt güvenli alanın üstünde kalan yüksekliği */
const TAB_BAR_HEIGHT = 49;

/**
 * iOS'un kendi sekme çubuğu (UITabBarController): iOS 26'dan itibaren Liquid
 * Glass. Çubukta yalnızca gidilecek yerler durur; "yeni hatırlatıcı" düğmesi
 * sekmelerin üstünde, sağ altta sabittir. Web karşılığı Tabs.web.tsx'tedir.
 */
export function Tabs() {
  const t = useTheme();
  const s = useStrings();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  // "Bugün" ikonunda ayın günü yazar; gece yarısında kendiliğinden değişir.
  const day = new Date(useNow(60_000)).getDate();
  return (
    <View style={styles.flex}>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: t.accent,
          tabBarMinimizeBehavior: 'none',
        }}
      >
        {TABS.map(tab => (
          <Tab.Screen
            key={tab.name}
            name={tab.name}
            component={tab.component}
            options={{
              title: s.tabs[tab.section],
              tabBarIcon: tab.symbol
                ? { type: 'sfSymbol', name: tab.symbol }
                : { type: 'image', source: TODAY_ICONS[day - 1], tinted: true },
            }}
          />
        ))}
      </Tab.Navigator>
      <Fab
        label={s.list.add}
        bottom={insets.bottom + TAB_BAR_HEIGHT + FAB_GAP}
        onPress={() => navigation.navigate('Editor')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
