import { createNativeBottomTabNavigator } from '@react-navigation/bottom-tabs/unstable';
import { useNavigation } from '@react-navigation/native';
import React from 'react';

import { haptics } from '../services/haptics';
import { useTheme } from '../theme/theme';
import addIcon from './add-tab.png';
import { ADD_POSITION, Empty, TABS } from './tabs.config';
import type { TabParams } from './types';

const Tab = createNativeBottomTabNavigator<TabParams>();

/**
 * iOS'un kendi sekme çubuğu (UITabBarController): iOS 26'dan itibaren Liquid
 * Glass. "Ekle" sekme değil düğmedir: seçilmez, düzenleyiciyi açar. Çubuk
 * kaydırınca küçülmez; küçülünce yalnızca seçili sekme kalır ve "Ekle"
 * kaybolurdu. Web karşılığı Tabs.web.tsx'tedir.
 */
export function Tabs() {
  const t = useTheme();
  const root = useNavigation();
  const screens = TABS.map(tab => (
    <Tab.Screen
      key={tab.name}
      name={tab.name}
      component={tab.component}
      options={{
        title: tab.title,
        tabBarIcon: { type: 'sfSymbol', name: tab.symbol },
      }}
    />
  ));
  screens.splice(
    ADD_POSITION,
    0,
    <Tab.Screen
      key="Add"
      name="Add"
      component={Empty}
      options={{
        title: 'Ekle',
        // Yazısız simgeyi iOS 26+ çubukta kendisi ortalar.
        tabBarLabel: '',
        // Renkli resim: sistem sekme simgelerini tek renge boyar; "Ekle"
        // diğer sekmelerden böyle ayrılır.
        tabBarIcon: { type: 'image', source: addIcon, tinted: false },
        tabBarSelectionEnabled: false,
      }}
      listeners={{
        tabPress: () => {
          haptics.medium();
          root.navigate('Editor');
        },
      }}
    />,
  );
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.accent,
        tabBarMinimizeBehavior: 'none',
      }}
    >
      {screens}
    </Tab.Navigator>
  );
}
