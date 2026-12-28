import { createNativeBottomTabNavigator } from '@react-navigation/bottom-tabs/unstable';
import React from 'react';

import { useTheme } from '../theme/theme';
import { TABS } from './tabs.config';
import type { TabParams } from './types';

const Tab = createNativeBottomTabNavigator<TabParams>();

/**
 * iOS'un kendi sekme çubuğu (UITabBarController): iOS 26'dan itibaren Liquid
 * Glass. Çubukta yalnızca gidilecek yerler durur; "Ekle" her sekmenin gezinme
 * çubuğunda, sağ üsttedir. Web karşılığı Tabs.web.tsx'tedir.
 */
export function Tabs() {
  const t = useTheme();
  return (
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
            title: tab.title,
            tabBarIcon: { type: 'sfSymbol', name: tab.symbol },
          }}
        />
      ))}
    </Tab.Navigator>
  );
}
