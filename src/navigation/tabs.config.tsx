import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import type { IconName } from '../components/Icon';
import { ListScreen, type Section } from '../screens/ListScreen';
import { useTheme } from '../theme/theme';
import { stackOptions } from './options';
import type { TabParams } from './types';

/** Her sekmenin kendi yığını vardır; gezinme çubuğu ve arama yığından gelir. */
const Stack = createNativeStackNavigator<{ List: undefined }>();

function listStack(section: Section) {
  const Body = () => <ListScreen section={section} />;
  return function TabStack() {
    const t = useTheme();
    return (
      <Stack.Navigator screenOptions={stackOptions(t)}>
        <Stack.Screen name="List" component={Body} />
      </Stack.Navigator>
    );
  };
}

export const TABS = [
  {
    name: 'Today',
    title: 'Bugün',
    icon: 'sun',
    symbol: 'sun.max.fill',
    component: listStack('today'),
  },
  {
    name: 'Upcoming',
    title: 'Yaklaşan',
    icon: 'calendar',
    symbol: 'calendar',
    component: listStack('upcoming'),
  },
  {
    name: 'Completed',
    title: 'Tamamlanan',
    icon: 'checkCircle',
    symbol: 'checkmark.circle.fill',
    component: listStack('completed'),
  },
] as const satisfies ReadonlyArray<{
  name: Exclude<keyof TabParams, 'Add'>;
  title: string;
  /** Web önizlemesindeki ikon */
  icon: IconName;
  /** iOS'taki SF Symbol */
  symbol: string;
  component: () => React.JSX.Element;
}>;

/** "Ekle" düğmesinin çubuktaki yeri: iki sekmeden sonra. */
export const ADD_POSITION = 2;

/** "Ekle" düğmesinin içeriği yoktur; dokununca düzenleyici açılır. */
export const Empty = () => null;
