import {
  createBottomTabNavigator,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { TabBar } from '../components/TabBar';
import { TABS } from './tabs.config';
import type { TabParams } from './types';

const Tab = createBottomTabNavigator<TabParams>();

/** Tarayıcı önizlemesi: iOS'un cam sekme çubuğunun benzeri. */
export function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={props => <GlassTabBar {...props} />}
    >
      {TABS.map(tab => (
        <Tab.Screen
          key={tab.name}
          name={tab.name}
          component={tab.component}
          options={{ title: tab.title }}
        />
      ))}
    </Tab.Navigator>
  );
}

function GlassTabBar({ state, navigation }: BottomTabBarProps) {
  const current = state.routes[state.index]
    .name as (typeof TABS)[number]['name'];
  return (
    <View style={styles.host} pointerEvents="box-none">
      <TabBar
        value={current}
        onChange={name => navigation.navigate(name)}
        tabs={TABS.map(tab => ({
          key: tab.name,
          label: tab.title,
          icon: tab.icon,
        }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
  },
});
