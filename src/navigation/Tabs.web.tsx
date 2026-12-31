import {
  createBottomTabNavigator,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useNow } from '../app/useNow';
import { FAB_GAP, Fab } from '../components/Fab';
import { TAB_BAR_HEIGHT, TabBar } from '../components/TabBar';
import { useStrings } from '../i18n/useStrings';
import { TABS } from './tabs.config';
import type { TabParams } from './types';

const Tab = createBottomTabNavigator<TabParams>();

/** Sekme çubuğunun ekranın altından uzaklığı */
const BAR_BOTTOM = 18;

const renderTabBar = (props: BottomTabBarProps) => <GlassTabBar {...props} />;

/** Tarayıcı önizlemesi: iOS'un cam sekme çubuğunun benzeri. */
export function Tabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={renderTabBar}>
      {TABS.map(tab => (
        <Tab.Screen key={tab.name} name={tab.name} component={tab.component} />
      ))}
    </Tab.Navigator>
  );
}

function GlassTabBar({ state, navigation }: BottomTabBarProps) {
  const s = useStrings();
  const root = useNavigation();
  const day = new Date(useNow(60_000)).getDate();
  const current = state.routes[state.index]
    .name as (typeof TABS)[number]['name'];
  return (
    <>
      <Fab
        label={s.list.add}
        bottom={BAR_BOTTOM + TAB_BAR_HEIGHT + FAB_GAP}
        onPress={() => root.navigate('Editor')}
      />
      <View style={styles.host} pointerEvents="box-none">
        <TabBar
          value={current}
          onChange={name => navigation.navigate(name)}
          tabs={TABS.map(tab => ({
            key: tab.name,
            label: s.tabs[tab.section],
            icon: tab.icon,
            day: tab.section === 'today' ? day : undefined,
          }))}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: BAR_BOTTOM,
    flexDirection: 'row',
    alignItems: 'center',
  },
});
