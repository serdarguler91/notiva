import {
  createBottomTabNavigator,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Glass } from '../components/Glass';
import { Icon } from '../components/Icon';
import { PressableScale } from '../components/PressableScale';
import { TAB_BAR_HEIGHT, TabBar } from '../components/TabBar';
import { useTheme } from '../theme/theme';
import { Empty, TABS } from './tabs.config';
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
      <Tab.Screen name="Add" component={Empty} />
    </Tab.Navigator>
  );
}

function GlassTabBar({ state, navigation }: BottomTabBarProps) {
  const t = useTheme();
  const root = useNavigation();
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
      <PressableScale
        onPress={() => root.navigate('Editor')}
        haptic="medium"
        pressedScale={0.92}
        accessibilityLabel="Ekle"
      >
        <Glass style={styles.add} tint={t.accent}>
          <Icon name="plus" size={28} color={t.onAccent} strokeWidth={2.4} />
        </Glass>
      </PressableScale>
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
    gap: 10,
  },
  add: {
    width: TAB_BAR_HEIGHT,
    height: TAB_BAR_HEIGHT,
    borderRadius: TAB_BAR_HEIGHT / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
